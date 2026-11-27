/**
 * OPL Valuation PDF builder. Mirrors acquisition-memo/pdf-builder.ts navy/gold
 * style for brand consistency. ~25 pages depending on equipment list size.
 */
import { jsPDF } from "jspdf";
import type { OplReportSections } from "./types";
import {
  NAVY, NAVY_DARK, GOLD, SLATE, SLATE_LIGHT, TEXT_DARK, RED, AMBER, GREEN,
  fmtMoney,
  createPdfContext, createLayoutHelpers,
  coverBackground, coverDisclaimerShield, pageChrome,
  type RGB,
} from "../lib/pdf-design";

const TIER_LABEL: Record<string, string> = {
  scoping: "OPL SCOPING MEMO",
  valuation: "OPL PLANT VALUATION",
  lender_pack: "OPL SBA LENDER PACK",
};

export function buildOplValuationPDF(sections: OplReportSections): Buffer {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const ctx = createPdfContext(doc, 48);
  const { PAGE_W, PAGE_H, MARGIN, CONTENT_W, setFill, setText, setStroke } = ctx;
  let y = MARGIN;
  let pageNumber = 0;
  const tierLabel = TIER_LABEL[sections.cover.tier] || "OPL VALUATION";

  // ─── COVER ───
  coverBackground(ctx, {
    editionTag: tierLabel,
    brand: "WASHBIZHUB OPL BI",
    title: sections.cover.plantName || "OPL Plant Valuation",
    subtitle: sections.cover.plantAddress || "",
  });
  pageNumber = ctx.pageNumber;

  // Score / grade / value panel
  const panelY = 320;
  setFill(NAVY_DARK); doc.rect(MARGIN, panelY, CONTENT_W, 140, "F");
  setStroke(GOLD); doc.setLineWidth(0.8); doc.rect(MARGIN, panelY, CONTENT_W, 140);

  setText(SLATE_LIGHT); doc.setFontSize(9);
  doc.text("OPL SCORE", MARGIN + 24, panelY + 22);
  setText([255,255,255]); doc.setFont("helvetica", "bold"); doc.setFontSize(48);
  doc.text(`${sections.cover.score}`, MARGIN + 24, panelY + 78);
  setText(GOLD); doc.setFontSize(18); doc.text(`/100`, MARGIN + 24 + doc.getTextWidth(`${sections.cover.score}`) + 6, panelY + 78);

  setText(SLATE_LIGHT); doc.setFont("helvetica", "normal"); doc.setFontSize(9);
  doc.text("GRADE", MARGIN + 180, panelY + 22);
  setText(GOLD); doc.setFont("helvetica", "bold"); doc.setFontSize(48);
  doc.text(sections.cover.grade, MARGIN + 180, panelY + 78);

  setText(SLATE_LIGHT); doc.setFont("helvetica", "normal"); doc.setFontSize(9);
  doc.text("RECOMMENDED VALUE RANGE", MARGIN + 290, panelY + 22);
  setText([255,255,255]); doc.setFont("helvetica", "bold"); doc.setFontSize(20);
  doc.text(`${fmtMoney(sections.cover.valueLow)} – ${fmtMoney(sections.cover.valueHigh)}`, MARGIN + 290, panelY + 60);
  setText(GOLD); doc.setFontSize(12); doc.text(`Mid: ${fmtMoney(sections.cover.valueMid)}`, MARGIN + 290, panelY + 80);
  setText(SLATE_LIGHT); doc.setFontSize(8);
  doc.text(`Segment: ${sections.cover.segment.toUpperCase()}`, MARGIN + 290, panelY + 100);
  doc.text(`Prepared for: ${sections.cover.preparedFor}`, MARGIN + 290, panelY + 114);
  doc.text(`Generated: ${new Date(sections.cover.generatedAt).toLocaleDateString("en-US", {year:"numeric",month:"long",day:"numeric"})}`, MARGIN + 290, panelY + 128);

  // Disclaimer shield + footer (shared)
  coverDisclaimerShield(ctx, {
    disclaimer:
      "This OPL Valuation is a research document prepared by WashBizHub OPL BI. It combines the proprietary OPL_PACK 12-factor scoring engine, public benchmarks (TRSA, HLAC, EnergyStar, CDC), and buyer-supplied intake data. It is for informational and educational purposes only and is NOT financial, legal, or investment advice. Verify every number against operator-supplied documentation, perform on-site inspection, and consult licensed professionals before signing or wiring funds.",
  });

  // ─── Bridge wrappers ───
  const chromeOpts = {
    editionTag: tierLabel,
    brand: "WASHBIZHUB OPL BI",
    rightLabel: sections.cover.plantName || "",
    footerLeft: "washbizhub.com/oplbi",
  };
  const sync = () => { ctx.y = y; ctx.pageNumber = pageNumber; };
  const pull = () => { y = ctx.y; pageNumber = ctx.pageNumber; };
  const helpers = createLayoutHelpers(ctx, chromeOpts);
  const drawChrome = () => { sync(); pageChrome(ctx, chromeOpts); pull(); };
  const ensureSpace = (n: number) => { sync(); helpers.ensureSpace(n); pull(); };
  const sectionHeader = (num: string, title: string) => { sync(); helpers.sectionHeader(num, title); pull(); };
  const para = (txt: string, opts?: { color?: RGB; size?: number }) => { sync(); helpers.para(txt, opts); pull(); };
  const bullet = (txt: string) => { sync(); helpers.bullet(txt); pull(); };
  const kv = (label: string, value: string) => { sync(); helpers.kv(label, value); pull(); };
  const statGrid = (cells: Array<{ label: string; value: string; tint?: RGB }>) => {
    sync(); helpers.statGrid(cells, { cols: Math.min(3, cells.length) }); pull();
  };
  const scoreBar = (label: string, score: number, weight: number, commentary: string) => {
    sync(); helpers.scoreBar(label, score, weight, commentary); pull();
  };
  const severityColor = (s: "H"|"M"|"L"|"PASS"|"GAP"|"UNKNOWN"): RGB =>
    (s === "H" || s === "GAP") ? RED : (s === "M" || s === "UNKNOWN") ? AMBER : GREEN;

  // ─── Section 1: Executive Summary ───
  doc.addPage(); drawChrome();
  sectionHeader("1", "Executive Summary");
  setText(NAVY); doc.setFont("helvetica","bold"); doc.setFontSize(13);
  doc.text(doc.splitTextToSize(sections.executiveSummary.headline, CONTENT_W), MARGIN, y);
  y += 28;
  sections.executiveSummary.bullets.forEach(b => bullet(b));
  para(sections.executiveSummary.bottomLine, { color: NAVY });

  // ─── Section 2: OPL_PACK Scorecard ───
  sectionHeader("2", "OPL Scorecard — 12 Factors");
  para("Each factor is sourced from a real industry standard (TRSA, HLAC, EnergyStar, CDC, BLS, ASHE). Weights sum to the OPL plant-economics 55% slice of the OPL_PACK; balance is horizontal SiteScore.");
  sections.scoreBreakdown.forEach(f => scoreBar(f.label, f.score, f.weight, f.commentary));

  // ─── Section 3: Benchmarks ───
  sectionHeader("3", "Operating Benchmarks vs Industry");
  const b = sections.benchmarks;
  statGrid([
    { label: "Labor $/lb", value: `$${b.laborCostPerLb.yours.toFixed(2)}`, tint: b.laborCostPerLb.verdict.includes("RED") ? RED : b.laborCostPerLb.verdict.includes("ABOVE") ? AMBER : GREEN },
    { label: "PPOH", value: `${b.ppoh.yours}`, tint: b.ppoh.verdict.includes("RED") ? RED : b.ppoh.verdict.includes("BELOW") ? AMBER : GREEN },
    { label: "Water gal/lb", value: `${b.waterGalPerLb.yours}`, tint: b.waterGalPerLb.verdict.includes("RED") ? RED : b.waterGalPerLb.verdict.includes("ABOVE") ? AMBER : GREEN },
    { label: "Energy % rev", value: `${b.energyPctRevenue.yours}%`, tint: b.energyPctRevenue.verdict.includes("RED") ? RED : b.energyPctRevenue.verdict.includes("ABOVE") ? AMBER : GREEN },
    { label: "Reject/Rewash", value: `${b.rejectRewashPct.yours}%`, tint: b.rejectRewashPct.verdict.includes("RED") ? RED : b.rejectRewashPct.verdict.includes("ABOVE") ? AMBER : GREEN },
  ]);
  bullet(`Labor: ${b.laborCostPerLb.bestInClass} → ${b.laborCostPerLb.verdict}`);
  bullet(`PPOH: ${b.ppoh.bestInClass} → ${b.ppoh.verdict}`);
  bullet(`Water: ${b.waterGalPerLb.bestInClass} → ${b.waterGalPerLb.verdict}`);
  bullet(`Energy: ${b.energyPctRevenue.bestInClass} → ${b.energyPctRevenue.verdict}`);
  bullet(`Reject/Rewash: ${b.rejectRewashPct.bestInClass} → ${b.rejectRewashPct.verdict}`);

  // ─── Section 4: Customer Concentration ───
  sectionHeader("4", "Customer Concentration Risk");
  const cc = sections.customerConcentration;
  statGrid([
    { label: "Top Customer %", value: `${cc.topCustomerPct}%`, tint: severityColor(cc.riskLevel === "CRITICAL" || cc.riskLevel === "HIGH" ? "H" : cc.riskLevel === "MEDIUM" ? "M" : "L") },
    { label: "Risk Level", value: cc.riskLevel, tint: severityColor(cc.riskLevel === "CRITICAL" || cc.riskLevel === "HIGH" ? "H" : cc.riskLevel === "MEDIUM" ? "M" : "L") },
    { label: "Multiple Drag", value: `-${cc.valuationDrag.toFixed(1)}× EBITDA`, tint: cc.valuationDrag > 1 ? RED : cc.valuationDrag > 0 ? AMBER : GREEN },
  ]);
  para(cc.commentary);

  // ─── Section 5: HLAC ───
  sectionHeader("5", "HLAC / TRSA Hygienically Clean Healthcare Gap Analysis");
  para(sections.hlac.summary);
  statGrid([
    { label: "HLAC Ready", value: sections.hlac.hlacReady ? "YES" : "NO", tint: sections.hlac.hlacReady ? GREEN : RED },
    { label: "TRSA HC Ready", value: sections.hlac.trsaHcReady ? "YES" : "NO", tint: sections.hlac.trsaHcReady ? GREEN : RED },
    { label: "Total Gap Cost", value: fmtMoney(sections.hlac.totalGapCost), tint: sections.hlac.totalGapCost > 0 ? AMBER : GREEN },
  ]);
  sections.hlac.gaps.forEach(g => {
    ensureSpace(40);
    setText(severityColor(g.status)); doc.setFont("helvetica","bold"); doc.setFontSize(10);
    doc.text(`${g.status} — ${g.area}`, MARGIN, y); y += 13;
    setText(SLATE); doc.setFont("helvetica","normal"); doc.setFontSize(9);
    doc.text(doc.splitTextToSize(`Required: ${g.required}`, CONTENT_W), MARGIN, y);
    y += 11 * Math.ceil(doc.splitTextToSize(`Required: ${g.required}`, CONTENT_W).length);
    setText(TEXT_DARK);
    doc.text(doc.splitTextToSize(g.guidance, CONTENT_W), MARGIN, y);
    y += 11 * Math.ceil(doc.splitTextToSize(g.guidance, CONTENT_W).length) + 8;
  });

  // ─── Section 6: Equipment In-Place Value ───
  sectionHeader("6", "Equipment In-Place Value (ITV)");
  statGrid([
    { label: "Replacement-New", value: fmtMoney(sections.equipmentValue.totalNew) },
    { label: "Depreciated ITV", value: fmtMoney(sections.equipmentValue.totalDepreciated), tint: GOLD },
    { label: "Wt. Avg Age", value: `${sections.equipmentValue.weightedAvgAgeYears} yrs`, tint: sections.equipmentValue.weightedAvgAgeYears > 12 ? RED : sections.equipmentValue.weightedAvgAgeYears > 8 ? AMBER : GREEN },
  ]);
  sections.equipmentValue.lineItems.forEach(li => {
    ensureSpace(34);
    setText(TEXT_DARK); doc.setFont("helvetica","bold"); doc.setFontSize(10);
    doc.text(`${li.qty}× ${li.brand} ${li.model}`, MARGIN, y);
    setText(GOLD); doc.text(fmtMoney(li.estimatedDepreciated), PAGE_W - MARGIN, y, { align: "right" });
    y += 12;
    setText(SLATE); doc.setFont("helvetica","normal"); doc.setFontSize(9);
    doc.text(`Installed ${li.yearInstalled} (age ${li.ageYears} yrs) · ${li.capacityLb || "—"} lb · new ${fmtMoney(li.estimatedNew)} · ${li.methodology}`, MARGIN, y);
    y += 16;
  });
  sections.equipmentValue.notes.forEach(n => bullet(n));

  // ─── Section 7: 5-Year DCF ───
  sectionHeader("7", "5-Year Discounted Cash Flow");
  para(`WACC ${(sections.dcf.discountRate*100).toFixed(0)}% · Growth ${(sections.dcf.growthRate*100).toFixed(1)}% · Exit ${sections.dcf.exitMultiple.toFixed(1)}× EBITDA. Enterprise Value: ${fmtMoney(sections.dcf.enterpriseValue)}.`);
  // Year-by-year table
  ensureSpace(80);
  setText(SLATE); doc.setFont("helvetica","bold"); doc.setFontSize(8);
  ["YEAR","REVENUE","EBITDA","MARGIN","FCF","DISC FCF"].forEach((h, i) => {
    doc.text(h, MARGIN + i * (CONTENT_W/6) + 4, y);
  });
  y += 12; setStroke([226,232,240]); doc.setLineWidth(0.5); doc.line(MARGIN, y - 4, MARGIN + CONTENT_W, y - 4);
  setText(TEXT_DARK); doc.setFont("helvetica","normal"); doc.setFontSize(9);
  sections.dcf.years.forEach(yr => {
    ensureSpace(14);
    [`Year ${yr.year}`, fmtMoney(yr.revenue), fmtMoney(yr.ebitda), `${yr.ebitdaMargin}%`, fmtMoney(yr.freeCashFlow), fmtMoney(yr.discountedFcf)].forEach((v, i) => {
      doc.text(v, MARGIN + i * (CONTENT_W/6) + 4, y);
    });
    y += 13;
  });
  y += 6;
  para(`Terminal value ${fmtMoney(sections.dcf.terminalValue)} (discounted: ${fmtMoney(sections.dcf.discountedTerminal)}).`);
  // Sensitivities
  bullet("Sensitivity grid (EV change vs. base case):");
  sections.dcf.sensitivities.slice(0, 8).forEach(s => {
    ensureSpace(12);
    setText(SLATE); doc.setFontSize(9);
    doc.text(`${s.scenario} → ${fmtMoney(s.ev)} (${s.delta >= 0 ? "+" : ""}${fmtMoney(s.delta)})`, MARGIN + 12, y);
    y += 12;
  });
  y += 6;

  // ─── Section 8: Comparable Multiples ───
  sectionHeader("8", "Comparable Transaction Multiples");
  statGrid([
    { label: "EV from EBITDA (mid)", value: fmtMoney(sections.comps.evFromEbitdaMid), tint: GOLD },
    { label: "EV from Revenue (mid)", value: fmtMoney(sections.comps.evFromRevenueMid), tint: GOLD },
    { label: "Blended (mid)", value: fmtMoney(sections.comps.blendedMid), tint: NAVY },
  ]);
  bullet(`EBITDA-multiple range applied: ${sections.comps.ebitdaMultipleLow}× – ${sections.comps.ebitdaMultipleHigh}× → EV $${sections.comps.evFromEbitdaLow.toLocaleString()} – $${sections.comps.evFromEbitdaHigh.toLocaleString()}.`);
  bullet(`Revenue-multiple range applied: ${sections.comps.revenueMultipleLow}× – ${sections.comps.revenueMultipleHigh}× → EV $${sections.comps.evFromRevenueLow.toLocaleString()} – $${sections.comps.evFromRevenueHigh.toLocaleString()}.`);
  sections.comps.notes.forEach(n => bullet(n));

  // ─── Section 9: Risk Register ───
  sectionHeader("9", "Risk Register");
  sections.riskRegister.forEach(r => {
    ensureSpace(40);
    setText(severityColor(r.severity)); doc.setFont("helvetica","bold"); doc.setFontSize(10);
    doc.text(`[${r.severity}] ${r.category}`, MARGIN, y); y += 13;
    setText(TEXT_DARK); doc.setFont("helvetica","normal"); doc.setFontSize(9);
    doc.text(doc.splitTextToSize(r.description, CONTENT_W), MARGIN, y);
    y += 11 * doc.splitTextToSize(r.description, CONTENT_W).length;
    setText(SLATE);
    doc.text(doc.splitTextToSize(`Mitigation: ${r.mitigation}`, CONTENT_W), MARGIN, y);
    y += 11 * doc.splitTextToSize(`Mitigation: ${r.mitigation}`, CONTENT_W).length + 8;
  });

  // ─── Section 10: Recommendation ───
  sectionHeader("10", "Recommended Valuation & Next Steps");
  statGrid([
    { label: "Value Low", value: fmtMoney(sections.recommendation.valueLow) },
    { label: "Value Mid", value: fmtMoney(sections.recommendation.valueMid), tint: GOLD },
    { label: "Value High", value: fmtMoney(sections.recommendation.valueHigh) },
    { label: "Walk-Away Floor", value: fmtMoney(sections.recommendation.walkAwayPrice), tint: AMBER },
  ]);
  para(sections.recommendation.rationale, { color: NAVY });
  ensureSpace(20);
  setText(GOLD); doc.setFont("helvetica","bold"); doc.setFontSize(11);
  doc.text("NEXT STEPS", MARGIN, y); y += 16;
  sections.recommendation.nextSteps.forEach(s => bullet(s));

  // ─── Section 11: Sources & Methodology ───
  sectionHeader("11", "Sources & Methodology");
  para(sections.sourcesAppendix.methodology);
  ensureSpace(20);
  setText(GOLD); doc.setFont("helvetica","bold"); doc.setFontSize(10);
  doc.text("SOURCES", MARGIN, y); y += 14;
  sections.sourcesAppendix.sources.forEach(s => bullet(s));

  return Buffer.from(doc.output("arraybuffer"));
}
