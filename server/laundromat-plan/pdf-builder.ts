/**
 * Banker-grade PDF builder for the New Build Plan ($499 deliverable).
 *
 * Mirrors the visual system of acquisition-memo/pdf-builder.ts (navy + gold,
 * jsPDF, letter-size) but the page sequence is plan-specific:
 *
 *   1. Cover                       — address + headline numbers
 *   2. Executive Summary           — 3-4 sentence verdict for the banker
 *   3. Utility Load Letter         — the page a city plan-reviewer reads first
 *   4. MEP Narrative               — 4 paragraphs interpreting the numbers
 *   5. Build Cost Roll-up          — line-by-line investment table
 *   6. 3-Year Revenue Projection   — Y1/Y2/Y3 P&L
 *   7. State Permit Checklist      — what to file, where, cost, timeline
 *   8. Risk Register               — H/M/L color-coded
 *   9. Methodology + Sources       — auditable trail
 */

import { jsPDF } from "jspdf";
import type {
  PlanInput,
  PlanComputed,
  PlanSections,
} from "./types";
import {
  NAVY, GOLD, SLATE, SLATE_LIGHT, TEXT_DARK, RED, AMBER, GREEN, BG_LIGHT,
  fmtMoney, fmtMoneyFull, fmtNum,
  createPdfContext,
  coverBackground, pageChrome,
  type RGB,
} from "../lib/pdf-design";

export function buildLaundromatPlanPDF(args: {
  input: PlanInput;
  computed: PlanComputed;
  sections: PlanSections;
  generatedAtIso: string;
}): Buffer {
  const { input, computed, sections, generatedAtIso } = args;
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const ctx = createPdfContext(doc, 48);
  const { PAGE_W, PAGE_H, MARGIN, CONTENT_W, setFill, setText, setStroke } = ctx;

  let pageNumber = 0;

  const chromeOpts = {
    editionTag: "NEW BUILD PLAN",
    brand: "WASHBIZHUB ENGINEERING",
    rightLabel: input.address,
    footerLeft: `WashBizHub.com — Generated ${new Date(generatedAtIso).toLocaleDateString()}`,
  };

  function newPage() {
    doc.addPage();
    ctx.pageNumber = pageNumber;
    pageChrome(ctx, chromeOpts);
    pageNumber = ctx.pageNumber;
  }

  function sectionTitle(text: string, y: number): number {
    setText(NAVY);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(text, MARGIN, y);
    setStroke(GOLD);
    doc.setLineWidth(2);
    doc.line(MARGIN, y + 6, MARGIN + 36, y + 6);
    return y + 22;
  }

  function paragraph(text: string, y: number, opts?: { bold?: boolean; size?: number; color?: RGB }): number {
    setText(opts?.color ?? TEXT_DARK);
    doc.setFont("helvetica", opts?.bold ? "bold" : "normal");
    doc.setFontSize(opts?.size ?? 10);
    const lines = doc.splitTextToSize(text, CONTENT_W);
    doc.text(lines, MARGIN, y);
    return y + lines.length * (opts?.size ? opts.size + 2 : 12) + 4;
  }

  // ============================================================
  // PAGE 1 — COVER
  // ============================================================
  coverBackground(ctx, {
    editionTag: "NEW BUILD PLAN",
    brand: "WASHBIZHUB ENGINEERING",
    title: "New Build Plan",
    subtitle: input.address,
  });
  pageNumber = ctx.pageNumber;

  // headline number cards on cover
  const cardY = 360;
  const cardH = 70;
  const cardW = (CONTENT_W - 24) / 2;
  const cards: Array<[string, string]> = [
    ["TOTAL INVESTMENT", fmtMoney(computed.buildCost.totalInvestment)],
    ["PEAK GAS LOAD", `${fmtNum(computed.utilityLoad.peakGasBtuPerHour)} BTU/hr`],
    ["PEAK ELECTRIC", `${computed.utilityLoad.peakElectricalAmps} A @ 240V`],
    ["PEAK WATER FLOW", `${computed.utilityLoad.peakWaterGpm} GPM`],
  ];
  cards.forEach((c, i) => {
    const cx = MARGIN + (i % 2) * (cardW + 24);
    const cy = cardY + Math.floor(i / 2) * (cardH + 16);
    setFill([15, 30, 50]);
    doc.roundedRect(cx, cy, cardW, cardH, 6, 6, "F");
    setText(SLATE_LIGHT);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(c[0], cx + 14, cy + 22);
    setText(GOLD);
    doc.setFontSize(20);
    doc.text(c[1], cx + 14, cy + 50);
  });

  setText(SLATE_LIGHT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Generated ${new Date(generatedAtIso).toLocaleString()}`, MARGIN, PAGE_H - 36);

  // ============================================================
  // PAGE 2 — EXECUTIVE SUMMARY
  // ============================================================
  newPage();
  let y = 70;
  y = sectionTitle("Executive Summary", y);
  y = paragraph(sections.executiveSummary, y, { size: 11 });
  y += 12;
  y = paragraph("BANKER SUMMARY", y, { bold: true, size: 9, color: GOLD });
  y = paragraph(sections.bankerSummary, y, { size: 11 });

  // ============================================================
  // PAGE 3 — UTILITY LOAD LETTER (the killer page)
  // ============================================================
  newPage();
  y = 70;
  y = sectionTitle("Utility Load Letter", y);
  y = paragraph(
    "Engineering load totals for service sizing. Submit this page to your local gas, electric, and water/sewer utilities, and to your city plan-review office.",
    y,
    { size: 10, color: SLATE },
  );
  y += 8;

  const loadCards: Array<[string, string, string]> = [
    ["Peak Natural Gas Demand", `${fmtNum(computed.utilityLoad.peakGasBtuPerHour)}`, "BTU/hr"],
    ["Peak Electrical Demand", `${computed.utilityLoad.peakElectricalAmps}`, "A @ 240V"],
    ["Peak Water Flow Rate", `${computed.utilityLoad.peakWaterGpm}`, "GPM"],
    ["Drainage Fixture Units", `${computed.utilityLoad.sewerDfu}`, "DFU (IPC 709.2)"],
    ["Daily Hot Water", `${fmtNum(computed.utilityLoad.dailyHotWaterGallons)}`, "gal/day"],
    ["Daily Total Water", `${fmtNum(computed.utilityLoad.dailyWaterGallons)}`, "gal/day"],
  ];
  const loadCardW = (CONTENT_W - 16) / 2;
  loadCards.forEach((c, i) => {
    const cx = MARGIN + (i % 2) * (loadCardW + 16);
    const cy = y + Math.floor(i / 2) * 60;
    setFill(BG_LIGHT);
    doc.roundedRect(cx, cy, loadCardW, 52, 4, 4, "F");
    setStroke(GOLD);
    doc.setLineWidth(0.5);
    doc.roundedRect(cx, cy, loadCardW, 52, 4, 4, "S");
    setText(SLATE);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(c[0], cx + 12, cy + 16);
    setText(NAVY);
    doc.setFontSize(20);
    doc.text(c[1], cx + 12, cy + 38);
    setText(SLATE_LIGHT);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(c[2], cx + 12 + doc.getTextWidth(c[1]) + 6, cy + 38);
  });
  y += Math.ceil(loadCards.length / 2) * 60 + 16;

  y = paragraph("ANNUAL UTILITY COST ESTIMATE", y, { bold: true, size: 9, color: GOLD });
  const costRows: Array<[string, string]> = [
    [`Natural gas (${fmtNum(computed.utilityLoad.breakdown.annualGasTherms)} therms @ $${computed.utilityLoad.assumptions.gasRatePerTherm.toFixed(2)}/therm)`, fmtMoneyFull(computed.utilityLoad.breakdown.annualGasCost)],
    [`Electric (${fmtNum(computed.utilityLoad.breakdown.annualKwh)} kWh @ $${computed.utilityLoad.assumptions.electricRatePerKwh.toFixed(2)}/kWh)`, fmtMoneyFull(computed.utilityLoad.breakdown.annualElectricCost)],
    [`Water + sewer (${fmtNum(computed.utilityLoad.breakdown.annualWaterGallons)} gal @ $${computed.utilityLoad.assumptions.waterSewerRatePerGallon.toFixed(3)}/gal)`, fmtMoneyFull(computed.utilityLoad.breakdown.annualWaterSewerCost)],
  ];
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  costRows.forEach((r) => {
    setText(TEXT_DARK);
    doc.text(r[0], MARGIN, y);
    doc.text(r[1], PAGE_W - MARGIN, y, { align: "right" });
    y += 14;
  });
  setStroke(SLATE_LIGHT);
  doc.setLineWidth(0.5);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 12;
  setText(NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Total annual utility OPEX", MARGIN, y);
  doc.text(fmtMoneyFull(computed.utilityLoad.estAnnualUtilityCost), PAGE_W - MARGIN, y, { align: "right" });

  // ============================================================
  // PAGE 4 — MEP NARRATIVE
  // ============================================================
  newPage();
  y = 70;
  y = sectionTitle("MEP Narrative", y);
  y = paragraph(
    "Mechanical / Electrical / Plumbing interpretation of the load totals. Hand to your architect or licensed engineer.",
    y,
    { size: 10, color: SLATE },
  );
  y += 8;
  for (const block of sections.mepNarrative) {
    if (y > PAGE_H - 120) { newPage(); y = 70; }
    setText(GOLD);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(block.heading, MARGIN, y);
    y += 14;
    y = paragraph(block.body, y, { size: 10 });
    y += 6;
  }

  // ============================================================
  // PAGE 5 — BUILD COST ROLL-UP
  // ============================================================
  newPage();
  y = 70;
  y = sectionTitle("Build Cost Roll-up", y);
  const bc = computed.buildCost;
  const costLines: Array<[string, number]> = [
    ["Equipment (washers + dryers + ancillary)", bc.equipmentTotal],
    [`Build-out (${fmtNum(input.sqFt)} sqft × $${input.buildOutPerSqFt}/sqft)`, bc.buildOut],
    ["Plumbing + electrical rough-in", bc.plumbingElectrical],
    ["Permits + plan review", bc.permits],
    ["Signage + branding", bc.signage],
    ["Security deposit (lease)", bc.securityDeposit],
    [`Working capital (${input.workingCapitalMonths} mo × ${fmtMoneyFull(input.monthlyOpex)})`, bc.workingCapital],
    ["Contingency (15% of hard + soft costs)", bc.contingency],
  ];
  if (bc.realEstate > 0) costLines.unshift(["Real estate purchase", bc.realEstate]);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  costLines.forEach((r) => {
    setText(TEXT_DARK);
    doc.text(r[0], MARGIN, y);
    doc.text(fmtMoneyFull(r[1]), PAGE_W - MARGIN, y, { align: "right" });
    y += 16;
  });
  setStroke(NAVY);
  doc.setLineWidth(1);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 14;
  setText(NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("TOTAL INVESTMENT", MARGIN, y);
  setText(GOLD);
  doc.text(fmtMoneyFull(bc.totalInvestment), PAGE_W - MARGIN, y, { align: "right" });

  // ============================================================
  // PAGE 6 — 3-YEAR PROJECTION
  // ============================================================
  newPage();
  y = 70;
  y = sectionTitle("3-Year Revenue Projection", y);
  y = paragraph(
    "Conservative ramp: Year 1 at 65% of stabilized, Year 2 at 90%, Year 3 at full stabilized capacity. OPEX scales 70/30 fixed/variable with revenue.",
    y,
    { size: 10, color: SLATE },
  );
  y += 12;
  // table header
  setFill(NAVY);
  doc.rect(MARGIN, y, CONTENT_W, 22, "F");
  setText([255, 255, 255]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  const colW = CONTENT_W / 5;
  ["Year", "Revenue", "OPEX", "NOI", "Cumulative CF"].forEach((h, i) => {
    doc.text(h, MARGIN + 12 + i * colW, y + 15);
  });
  y += 22;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  computed.projection.forEach((row, idx) => {
    if (idx % 2 === 0) { setFill(BG_LIGHT); doc.rect(MARGIN, y, CONTENT_W, 20, "F"); }
    setText(TEXT_DARK);
    doc.text(`Year ${row.year}`, MARGIN + 12, y + 14);
    doc.text(fmtMoneyFull(row.revenue), MARGIN + 12 + colW, y + 14);
    doc.text(fmtMoneyFull(row.opex), MARGIN + 12 + colW * 2, y + 14);
    setText(row.noi >= 0 ? GREEN : RED);
    doc.text(fmtMoneyFull(row.noi), MARGIN + 12 + colW * 3, y + 14);
    setText(row.cumulativeCashFlow >= 0 ? GREEN : RED);
    doc.text(fmtMoneyFull(row.cumulativeCashFlow), MARGIN + 12 + colW * 4, y + 14);
    y += 20;
  });

  // ============================================================
  // PAGE 7 — STATE PERMIT CHECKLIST
  // ============================================================
  newPage();
  y = 70;
  y = sectionTitle(`Permit Checklist${input.state ? ` — ${input.state}` : ""}`, y);
  y = paragraph(
    "Universal baseline + state-specific items. Verify with your local Small Business Development Center for any city-level overlays.",
    y,
    { size: 10, color: SLATE },
  );
  y += 8;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  for (const item of sections.permitChecklist) {
    const blockH = 64;
    if (y + blockH > PAGE_H - 60) { newPage(); y = 70; }
    setFill(BG_LIGHT);
    doc.roundedRect(MARGIN, y, CONTENT_W, blockH, 4, 4, "F");
    setText(NAVY);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(item.permit, MARGIN + 12, y + 16);
    setText(GOLD);
    doc.setFontSize(8);
    doc.text(item.authority.toUpperCase(), MARGIN + 12, y + 28);
    setText(SLATE);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const whyLines = doc.splitTextToSize(item.why, CONTENT_W - 24);
    doc.text(whyLines.slice(0, 2), MARGIN + 12, y + 42);
    setText(TEXT_DARK);
    doc.setFontSize(8);
    doc.text(`Timeline: ${item.timeline}`, MARGIN + 12, y + blockH - 6);
    doc.text(`Est. cost: ${item.estCost}`, MARGIN + 12 + 200, y + blockH - 6);
    y += blockH + 8;
  }

  // ============================================================
  // PAGE 8 — RISK REGISTER
  // ============================================================
  newPage();
  y = 70;
  y = sectionTitle("Risk Register", y);
  for (const risk of sections.riskRegister) {
    const blockH = 56;
    if (y + blockH > PAGE_H - 60) { newPage(); y = 70; }
    const sevColor = risk.level === "high" ? RED : risk.level === "medium" ? AMBER : GREEN;
    setFill(sevColor);
    doc.roundedRect(MARGIN, y, 6, blockH, 2, 2, "F");
    setFill(BG_LIGHT);
    doc.roundedRect(MARGIN + 10, y, CONTENT_W - 10, blockH, 4, 4, "F");
    setText(sevColor);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(risk.level.toUpperCase(), MARGIN + 22, y + 14);
    setText(SLATE);
    doc.setFontSize(8);
    doc.text(risk.category.toUpperCase(), MARGIN + 60, y + 14);
    setText(NAVY);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    const riskLines = doc.splitTextToSize(risk.risk, CONTENT_W - 36);
    doc.text(riskLines.slice(0, 1), MARGIN + 22, y + 28);
    setText(TEXT_DARK);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const mitLines = doc.splitTextToSize(`Mitigation: ${risk.mitigation}`, CONTENT_W - 36);
    doc.text(mitLines.slice(0, 2), MARGIN + 22, y + 44);
    y += blockH + 8;
  }

  // ============================================================
  // PAGE 9 — METHODOLOGY + SOURCES
  // ============================================================
  newPage();
  y = 70;
  y = sectionTitle("Methodology + Sources", y);
  y = paragraph("Engineering coefficients used in this plan are sourced from:", y, { size: 10, color: SLATE });
  y += 6;
  setText(TEXT_DARK);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  for (const src of computed.utilityLoad.sources) {
    const lines = doc.splitTextToSize(`• ${src}`, CONTENT_W);
    doc.text(lines, MARGIN, y);
    y += lines.length * 12 + 4;
  }
  y += 12;
  y = paragraph("Operating assumptions:", y, { size: 10, color: SLATE });
  y += 4;
  const a = computed.utilityLoad.assumptions;
  const assumptionRows = [
    `Operating days/year: ${a.operatingDaysPerYear}`,
    `Washer cycles/day per machine: ${a.washerCyclesPerDayPerMachine}`,
    `Dryer hours/day per pocket: ${a.dryerHoursPerDay}`,
    `Diversity factor (electric peak): ${a.diversityFactor}`,
    `Gas rate: $${a.gasRatePerTherm.toFixed(2)}/therm`,
    `Electric rate: $${a.electricRatePerKwh.toFixed(2)}/kWh`,
    `Water+sewer rate: $${a.waterSewerRatePerGallon.toFixed(3)}/gal`,
  ];
  doc.setFontSize(9);
  setText(TEXT_DARK);
  for (const row of assumptionRows) {
    doc.text(`• ${row}`, MARGIN, y);
    y += 14;
  }
  y += 12;
  y = paragraph(
    "DISCLAIMER: This plan provides engineering estimates based on equipment manufacturer spec sheets and industry-standard coefficients. It is not a substitute for stamped engineering drawings from a licensed architect or MEP engineer. Permit fees, utility connection charges, and construction costs vary materially by jurisdiction and time of year. Use this document as a directional baseline for budgeting, lender conversations, and contractor scoping — not as final design or as-built documentation.",
    y,
    { size: 8, color: SLATE },
  );

  return Buffer.from(doc.output("arraybuffer"));
}
