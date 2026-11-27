/**
 * Blue Whale USA — full manufacturer specifications.
 *
 * Transcribed verbatim from the Blue Whale USA factory brochure (the four
 * product-family spec pages). Imperial value first, metric in parentheses,
 * exactly as the manufacturer publishes them.
 *
 * Deliberately contains NO pricing: equipment is sold at WashBizHub's own
 * prices, which live with the SKU list in the page itself.
 */

export type SpecRow = { label: string; values: string[] };

export type SpecTable = {
  /** Stable id used for tab state and deep links */
  id: string;
  family: string;
  /** Short line shown under the family heading */
  blurb: string;
  /** Column headings — these are the SKU models, in order */
  models: string[];
  /** Optional sub-heading row (used by the stack combo, which has 2 sub-columns per model) */
  subHeadings?: string[];
  rows: SpecRow[];
};

export const SPEC_TABLES: SpecTable[] = [
  {
    id: "washers",
    family: "Hard-Mount Washer-Extractor — BCT",
    blurb: "200g extraction, hard-mount (no bolt-down slab required beyond a level floor).",
    models: ["BCT030", "BCT040", "BCT060"],
    rows: [
      { label: "Control option", values: ["Touch / Key", "Touch / Key", "Touch / Key"] },
      { label: "Capacity — lb (kg)", values: ["30 (14)", "40 (18)", "60 (27)"] },
      { label: "Overall width — in (mm)", values: ["29 (737)", "30.6 (778)", "34.1 (867)"] },
      { label: "Overall depth — in (mm)", values: ["34 (864)", "38.9 (988)", "41.6 (1057)"] },
      { label: "Overall height — in (mm)", values: ["44.8 (1138)", "47.3 (1202)", "49.9 (1268)"] },
      { label: "Cylinder diameter — in (mm)", values: ["24 (610)", "26.3 (668)", "30 (762)"] },
      { label: "Cylinder depth — in (mm)", values: ["16 (406)", "20.3 (516)", "22 (559)"] },
      { label: "Cylinder volume — cu ft (L)", values: ["4.2 (119)", "6.3 (178)", "9.0 (255)"] },
      { label: "Door opening — in (mm)", values: ["14.3 (363)", "16.3 (414)", "16.3 (414)"] },
      { label: "Door bottom to floor — in (mm)", values: ["14 (356)", "14.6 (371)", "14.9 (378)"] },
      { label: "Water inlet connection — in (mm)", values: ["2 × 0.75 (19)", "2 × 0.75 (19)", "2 × 0.75 (19)"] },
      { label: "Drain diameter — in (mm)", values: ["1 × 3 (76)", "1 × 3 (76)", "1 × 3 (76)"] },
      { label: "Drain height to floor — in (mm)", values: ["4.3 (109)", "4.5 (114)", "4.9 (124)"] },
      { label: "Motor power — HP (kW)", values: ["2 (1.5)", "2 (1.5)", "3 (2.2)"] },
      { label: "Wash speed — RPM (G-force)", values: ["48 (0.8)", "46 (0.8)", "43 (0.8)"] },
      { label: "Medium extract — RPM (G-force)", values: ["542 (100)", "518 (100)", "485 (100)"] },
      { label: "Ultra-high extract — RPM (G-force)", values: ["766 (200)", "733 (200)", "686 (200)"] },
      { label: "Shipping width — in (mm)", values: ["31.5 (800)", "32.5 (826)", "37.5 (953)"] },
      { label: "Shipping depth — in (mm)", values: ["38.3 (937)", "43.5 (1105)", "46.9 (1191)"] },
      { label: "Shipping height — in (mm)", values: ["51.3 (1303)", "53.6 (1361)", "56.3 (1430)"] },
      { label: "Net weight — lb (kg)", values: ["440 (200)", "540 (245)", "680 (308)"] },
      { label: "Shipping weight — lb (kg)", values: ["480 (218)", "580 (263)", "720 (327)"] },
      { label: "Slat-crate shipping weight — lb (kg)", values: ["580 (263)", "680 (308)", "840 (381)"] },
    ],
  },
  {
    id: "single-dryers",
    family: "Single Tumble Dryer — BT",
    blurb: "Stainless-steel front, reversing cylinder standard, large-area lint filter.",
    models: ["BT035", "BT055"],
    rows: [
      { label: "Control option", values: ["Touch / Key", "Touch / Key"] },
      { label: "Capacity — lb (kg)", values: ["35 (16)", "55 (24)"] },
      { label: "Overall width — in (mm)", values: ["31.5 (800)", "34.5 (875)"] },
      { label: "Overall depth — in (mm)", values: ["45.5 (1157)", "53.0 (1346)"] },
      { label: "Overall height — in (mm)", values: ["64.0 (1625)", "66.9 (1700)"] },
      { label: "Cylinder diameter — in (mm)", values: ["30 (762)", "33 (838)"] },
      { label: "Cylinder depth — in (mm)", values: ["30 (762)", "35.0 (889)"] },
      { label: "Cylinder volume — cu ft (L)", values: ["12.3 (350)", "17.3 (490)"] },
      { label: "Reversing cylinder", values: ["Standard", "Standard"] },
      { label: "Door opening — in (mm)", values: ["22.7 (576)", "26.9 (683)"] },
      { label: "Heat input", values: ["90,000 BTU/hr", "112,000 BTU/hr"] },
      { label: "Gas connection — in (NPT)", values: ["0.5", "0.5"] },
      { label: "Air outlet — in (mm)", values: ["8 (200)", "8 (200)"] },
      { label: "Fan motor — HP (kW)", values: ["0.5 (0.4)", "0.5 (0.4)"] },
      { label: "Cylinder motor — HP (kW)", values: ["0.3 (0.2)", "0.5 (0.4)"] },
      { label: "Airflow — CFM (L/s)", values: ["600 (280)", "700 (330)"] },
      { label: "Shipping width — in (mm)", values: ["33 (840)", "35.5 (900)"] },
      { label: "Shipping depth — in (mm)", values: ["49 (1240)", "57 (1450)"] },
      { label: "Shipping height — in (mm)", values: ["67.6 (1720)", "70.5 (1790)"] },
      { label: "Net weight — lb (kg)", values: ["340 (155)", "438 (199)"] },
      { label: "Shipping weight — lb (kg)", values: ["360 (165)", "478 (212)"] },
    ],
  },
  {
    id: "stack-dryers",
    family: "Stack Tumble Dryer — BTT",
    blurb: "Two independent pockets in one footprint — the highest dry capacity per linear foot.",
    models: ["BTT30", "BTT50"],
    rows: [
      { label: "Control option", values: ["Touch / Key", "Touch / Key"] },
      { label: "Capacity — lb (kg)", values: ["30 (13) × 2", "50 (23) × 2"] },
      { label: "Overall width — in (mm)", values: ["31.5 (800)", "34.4 (875)"] },
      { label: "Overall depth — in (mm)", values: ["43.9 (1116)", "49.8 (1266)"] },
      { label: "Overall height — in (mm)", values: ["76.0 (1932)", "81.1 (2061)"] },
      { label: "Cylinder diameter — in (mm)", values: ["30.0 (762)", "33.0 (838)"] },
      { label: "Cylinder depth — in (mm)", values: ["26.0 (660)", "30.0 (762)"] },
      { label: "Cylinder volume — cu ft (L)", values: ["10.6 (300)", "14.8 (420)"] },
      { label: "Reversing cylinder", values: ["Standard", "Standard"] },
      { label: "Door opening — in (mm)", values: ["22.6 (574)", "26.9 (683)"] },
      { label: "Heat input", values: ["73,000 BTU/hr × 2", "95,000 BTU/hr × 2"] },
      { label: "Gas connection — in (NPT)", values: ["0.5", "0.5"] },
      { label: "Air outlet — in (mm)", values: ["1 × 8 (200) oval", "1 × 10 (250) oval"] },
      { label: "Fan motor — HP (kW)", values: ["2 × 0.5 (0.4)", "2 × 0.5 (0.4)"] },
      { label: "Cylinder motor — HP (kW)", values: ["2 × 0.5 (0.4)", "2 × 0.5 (0.4)"] },
      { label: "Airflow — CFM (L/s)", values: ["2 × 400 (380)", "2 × 600 (285)"] },
      { label: "Shipping width — in (mm)", values: ["32.5 (830)", "35.5 (900)"] },
      { label: "Shipping depth — in (mm)", values: ["47.0 (1190)", "54.0 (1370)"] },
      { label: "Shipping height — in (mm)", values: ["79.9 (2030)", "84.9 (2160)"] },
      { label: "Net weight — lb (kg)", values: ["580 (265)", "690 (315)"] },
      { label: "Shipping weight — lb (kg)", values: ["615 (280)", "735 (335)"] },
    ],
  },
  {
    id: "combos",
    family: "Stacked Washer-Extractor / Tumble Dryer — BST",
    blurb: "A full wash-and-dry bay in one 31–35 inch footprint. Washer below, dryer above.",
    models: ["BST30", "BST50"],
    subHeadings: ["Washer-extractor", "Tumble dryer", "Washer-extractor", "Tumble dryer"],
    rows: [
      { label: "Control option", values: ["Touch / Key", "Touch / Key", "Touch / Key", "Touch / Key"] },
      { label: "Capacity — lb (kg)", values: ["30 (14) × 2", "—", "50 (23) × 2", "—"] },
      { label: "Overall width — in (mm)", values: ["31.4 (797)", "—", "34.4 (875)", "—"] },
      { label: "Overall depth — in (mm)", values: ["45.5 (1157)", "—", "51.1 (1299)", "—"] },
      { label: "Overall height — in (mm)", values: ["79.8 (2027)", "—", "84.3 (2141)", "—"] },
      { label: "Cylinder diameter — in (mm)", values: ["24.0 (610)", "30.0 (762)", "26.3 (668)", "33.0 (838)"] },
      { label: "Cylinder depth — in (mm)", values: ["16.0 (406)", "26.0 (660)", "20.3 (515)", "30.0 (762)"] },
      { label: "Cylinder volume — cu ft (L)", values: ["4.2 (119)", "10.6 (300)", "6.3 (178)", "14.8 (419)"] },
      { label: "Reversing cylinder", values: ["—", "Standard", "—", "Standard"] },
      { label: "Door opening — in (mm)", values: ["14.3 (363)", "22.6 (574)", "16.3 (414)", "26.9 (683)"] },
      { label: "Door bottom to floor — in (mm)", values: ["14.0 (356)", "51.3 (1303)", "14.6 (370)", "52.3 (1328)"] },
      { label: "Water inlet connection — in (mm)", values: ["2 × 0.75 (19)", "—", "2 × 0.75 (19)", "—"] },
      { label: "Drain diameter — in (mm)", values: ["1 × 3 (76)", "—", "1 × 3 (76)", "—"] },
      { label: "Drain height to floor — in (mm)", values: ["4.3 (108)", "—", "4.5 (115)", "—"] },
      { label: "Heat input", values: ["—", "73,000 BTU/hr", "—", "95,000 BTU/hr"] },
      { label: "Gas connection", values: ["—", "1/2 NPT", "—", "1/2 NPT"] },
      { label: "Air outlet — in (mm)", values: ["—", "8.0 (200) elliptical", "—", "10.0 (250) elliptical"] },
      { label: "Airflow — CFM (L/s)", values: ["—", "400 (190)", "—", "600 (285)"] },
      { label: "Fan motor — HP (kW)", values: ["—", "0.5 (0.4)", "—", "0.5 (0.4)"] },
      { label: "Drive motor — HP (kW)", values: ["2 (1.5)", "0.3 (0.2)", "2 (1.5)", "0.5 (0.4)"] },
      { label: "Wash speed — RPM (G-force)", values: ["48 (0.8)", "—", "46 (0.8)", "—"] },
      { label: "Medium extract — RPM (G-force)", values: ["542 (100)", "—", "518 (100)", "—"] },
      { label: "Ultra-high extract — RPM (G-force)", values: ["766 (200)", "—", "733 (200)", "—"] },
      { label: "Shipping width — in (mm)", values: ["34.5 (876)", "—", "35.5 (902)", "—"] },
      { label: "Shipping depth — in (mm)", values: ["47.0 (1194)", "—", "54.0 (1372)", "—"] },
      { label: "Shipping height — in (mm)", values: ["83.0 (2108)", "—", "89.0 (2261)", "—"] },
      { label: "Net weight — lb (kg)", values: ["770 (349)", "—", "910 (413)", "—"] },
      { label: "Shipping weight — lb (kg)", values: ["787 (357)", "—", "930 (422)", "—"] },
    ],
  },
];

/**
 * Flatten the published spec table for one model into label/value pairs.
 * Used to emit schema.org `additionalProperty` so answer engines can quote
 * exact dimensions, weights, gas connections and airflow.
 */
export function specsForModel(model: string): { label: string; value: string }[] {
  const table = SPEC_TABLES.find((t) => t.models.includes(model));
  if (!table) return [];
  const idx = table.models.indexOf(model);
  const out: { label: string; value: string }[] = [];

  for (const row of table.rows) {
    if (table.subHeadings) {
      // Two sub-columns per model: washer column then dryer column.
      const washer = row.values[idx * 2];
      const dryer = row.values[idx * 2 + 1];
      const parts: string[] = [];
      if (washer && washer !== "—") parts.push(table.subHeadings[0] === "Washer-extractor" && dryer && dryer !== "—" ? `washer ${washer}` : washer);
      if (dryer && dryer !== "—") parts.push(`dryer ${dryer}`);
      if (parts.length) out.push({ label: row.label, value: parts.join(", ") });
    } else {
      const v = row.values[idx];
      if (v && v !== "—") out.push({ label: row.label, value: v });
    }
  }
  return out;
}
