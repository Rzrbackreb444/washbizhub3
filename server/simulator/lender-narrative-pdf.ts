/**
 * Lender Narrative PDF — turns a SimulationResult into a 3-page
 * loan-ready packet that an SBA underwriter or BDO can drop straight
 * into a credit memo.
 *
 * Structure:
 *   Page 1 — Cover + Executive Lender Narrative + DSCR / NOI / CoC gauges
 *   Page 2 — Operating snapshot (year totals + property profile)
 *   Page 3 — Equipment Schedule & CapEx Reserve (Vault-backed)
 *   Page 4 — 10-year DCF + automatic stress test
 *
 * Watermark gating:
 *   - watermark: true  → "PREVIEW — Sign in for clean PDF" diagonal stamp
 *   - watermark: false → clean, lender-ready
 *
 * Pattern follows server/acquisition-memo/pdf-builder.ts (jsPDF, navy/gold).
 */
import { jsPDF } from "jspdf";
import type { SimulationInput, SimulationResult } from "./types";
import {
  NAVY, NAVY_DARK, GOLD, SLATE, SLATE_LIGHT, TEXT_DARK, RED, AMBER, GREEN,
  fmtMoneyFull, fmtMoneyShort,
  loadLogo,
  createPdfContext,
  pageChrome, stampWatermark as sharedStampWatermark,
  type RGB,
} from "../lib/pdf-design";

const REGION_LABEL: Record<string, string> = {
  northeast: "Northeast",
  southeast: "Southeast",
  midwest: "Midwest",
  southwest: "Southwest",
  west: "West",
  pacific: "Pacific",
};
const MODE_LABEL: Record<string, string> = {
  "self-serve": "Self-serve coin-op",
  hybrid: "Hybrid (self-serve + WDF)",
  "full-service": "Full-service WDF",
  opl: "OPL / commercial route",
};

function verdictFromMetrics(dscr: number, debtService: number): {
  label: "READY FOR REVIEW" | "BORDERLINE" | "BELOW THRESHOLD";
  color: [number, number, number];
} {
  if (debtService === 0) return { label: "READY FOR REVIEW", color: GREEN };
  if (dscr >= 1.25) return { label: "READY FOR REVIEW", color: GREEN };
  if (dscr >= 1.0) return { label: "BORDERLINE", color: AMBER };
  return { label: "BELOW THRESHOLD", color: RED };
}

/**
 * Build the lender narrative paragraph. Uses real numbers from the
 * simulation — no marketing fluff, no claims that can't be defended.
 */
function buildNarrative(
  input: SimulationInput,
  result: SimulationResult,
): string {
  const yt = result.yearTotals;
  const dscr = yt.dscr;
  const noi = yt.noi;
  const debtSvc = input.annualDebtService;
  const monthlyBuffer =
    debtSvc > 0 ? (noi - debtSvc) / 12 : 0;
  const stressDscr =
    debtSvc > 0 ? (noi * 0.85) / debtSvc : 0; // -15% revenue stress

  const sentences: string[] = [];

  sentences.push(
    `This facility — ${result.meta.washerCount} washers and ${result.meta.dryerCount} dryers across ${result.meta.sqFt.toLocaleString()} square feet at ${result.meta.addressLabel} — projects ${fmtMoneyShort(yt.revenue)} of annual revenue and ${fmtMoneyShort(noi)} in net operating income on a 52-week bottom-up simulation.`,
  );

  if (debtSvc > 0) {
    sentences.push(
      `Annual debt service of ${fmtMoneyShort(debtSvc)} is covered ${dscr.toFixed(2)}× by NOI, providing a ${fmtMoneyShort(monthlyBuffer)} monthly cash buffer over and above the loan obligation.`,
    );
    if (stressDscr >= 1.0) {
      sentences.push(
        `Under a 15% revenue-decline stress test, DSCR holds at ${stressDscr.toFixed(2)}, remaining above the 1.00 break-even threshold and demonstrating the facility's resilience to a moderate trade-area downturn.`,
      );
    } else {
      sentences.push(
        `Under a 15% revenue-decline stress test, DSCR compresses to ${stressDscr.toFixed(2)}, indicating the borrower would need to draw on operating reserves to maintain debt service in a moderate downturn — a working-capital line of credit is recommended alongside term debt.`,
      );
    }
  } else {
    sentences.push(
      `This is structured as a cash purchase with no debt service, providing maximum operating flexibility and an unconstrained ${fmtMoneyShort(noi)} of NOI available for owner take, reinvestment, or debt-financing of expansion.`,
    );
  }

  sentences.push(
    `Cash-on-cash return projects at ${yt.cashOnCashPct.toFixed(1)}% on ${fmtMoneyShort(input.totalInvestment)} of total invested capital, with payback in ${yt.paybackYears > 0 ? `${yt.paybackYears} years` : "n/a (cash-flow positive immediately on a recurring basis)"}. The 10-year DCF IRR is modeled at ${yt.dcfIrrPct.toFixed(1)}% inclusive of a terminal value of ${fmtMoneyShort(result.terminalValue)} at year-10 exit.`,
  );

  sentences.push(
    `The operating model is ${MODE_LABEL[input.operatingMode ?? "self-serve"] ?? input.operatingMode}, located in the ${REGION_LABEL[input.region ?? "midwest"] ?? input.region} utility-cost region. CLEANBI location-quality score is ${result.meta.cleanbiScore}/100. Underwriting assumes the equipment basis, capital stack, and labor model provided by the borrower and modeled to industry standards over the full 52-week operating year, including cycle-physics, seasonality, and breakdown probability.`,
  );

  // Equipment schedule narrative — Vault-backed claim about CapEx
  const eq = result.equipmentSchedule;
  if (eq && eq.machines.length > 0) {
    const totalReplacements = eq.yearly.reduce((s, y) => s + y.replacementCapEx, 0);
    if (eq.coverage.pastLifePctNow >= 25) {
      sentences.push(
        `Equipment analysis (Vault-matched against ${eq.coverage.matchedExact + eq.coverage.matchedFallback} of ${eq.machines.length} machines) shows ${eq.coverage.pastLifePctNow}% of the fleet is already past manufacturer-spec useful life, with current book value of ${fmtMoneyShort(eq.totalBookValueNow)} against a ${fmtMoneyShort(eq.totalBasisNew)} replacement basis. A 10-year CapEx reserve of ${fmtMoneyShort(eq.recommendedAnnualReserve)}/year (${fmtMoneyShort(totalReplacements)} aggregate) is recommended to maintain operational continuity through the loan term.`,
      );
    } else if (totalReplacements > 0) {
      sentences.push(
        `Equipment analysis (Vault-matched against ${eq.coverage.matchedExact + eq.coverage.matchedFallback} of ${eq.machines.length} machines) shows current book value of ${fmtMoneyShort(eq.totalBookValueNow)} against a ${fmtMoneyShort(eq.totalBasisNew)} replacement basis. Modeled 10-year replacement CapEx is ${fmtMoneyShort(totalReplacements)}, equivalent to ${fmtMoneyShort(eq.recommendedAnnualReserve)}/year of recommended reserve.`,
      );
    } else {
      sentences.push(
        `Equipment analysis (Vault-matched against ${eq.coverage.matchedExact + eq.coverage.matchedFallback} of ${eq.machines.length} machines) shows current book value of ${fmtMoneyShort(eq.totalBookValueNow)} against a ${fmtMoneyShort(eq.totalBasisNew)} replacement basis, with no fleet replacements required during the 10-year projection horizon.`,
      );
    }
  }

  return sentences.join(" ");
}

export interface LenderPdfOptions {
  watermark?: boolean;
  preparedFor?: string;
  preparedBy?: string;
}

export function buildLenderNarrativePDF(
  input: SimulationInput,
  result: SimulationResult,
  opts: LenderPdfOptions = {},
): Buffer {
  const { watermark = false, preparedFor = "Lender / Underwriter", preparedBy = "Borrower" } = opts;
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const ctx = createPdfContext(doc, 48);
  const { PAGE_W, PAGE_H, MARGIN, CONTENT_W, setFill, setText, setStroke } = ctx;
  const logo = loadLogo();
  let pageNumber = 0;

  const stampWatermark = () => sharedStampWatermark(ctx, {
    enabled: watermark,
    primary: "PREVIEW",
    secondary: "Sign in for the clean lender PDF",
  });

  // Lender narrative paints its own custom centered footer per page
  // ("washbizhub.com · Lender Narrative · Page X of 4"), so the shared
  // pageChrome footer is suppressed by passing empty strings.
  const chromeOpts = {
    editionTag: "LENDER NARRATIVE",
    rightLabel: result.meta.addressLabel,
    showPageNumber: false,
    footerLeft: "",
    footerCenter: "",
  };
  const drawChromeP = () => {
    ctx.pageNumber = pageNumber;
    pageChrome(ctx, chromeOpts);
    pageNumber = ctx.pageNumber;
  };

  // ───────────────────────── PAGE 1: COVER + NARRATIVE ─────────────────────────
  pageNumber++;
  ctx.pageNumber = pageNumber;
  setFill(NAVY);
  doc.rect(0, 0, PAGE_W, 220, "F");
  setFill(GOLD);
  doc.rect(0, 0, PAGE_W, 4, "F");

  if (logo) doc.addImage(logo, "PNG", MARGIN, 32, 28, 28);
  setText([255, 255, 255]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("WASHBIZHUB INTELLIGENCE", MARGIN + (logo ? 38 : 0), 46);
  setText(GOLD);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("LENDER NARRATIVE  ·  DEAL SIMULATOR OUTPUT", MARGIN + (logo ? 38 : 0), 60);

  setText([255, 255, 255]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(26);
  doc.text("Lender Narrative", MARGIN, 110);

  setText(GOLD);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  const addrLines = doc.splitTextToSize(result.meta.addressLabel, CONTENT_W);
  doc.text(addrLines, MARGIN, 134);

  setText(SLATE_LIGHT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(
    `Prepared for: ${preparedFor}   ·   Prepared by: ${preparedBy}   ·   ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`,
    MARGIN,
    180,
  );

  // GAUGE STRIP — DSCR / NOI / Cash-on-Cash
  const yt = result.yearTotals;
  const verdict = verdictFromMetrics(yt.dscr, input.annualDebtService);
  const stripY = 240;
  setFill(NAVY_DARK);
  doc.rect(MARGIN, stripY, CONTENT_W, 110, "F");
  setStroke(GOLD);
  doc.setLineWidth(0.8);
  doc.rect(MARGIN, stripY, CONTENT_W, 110);

  // DSCR
  const colW = CONTENT_W / 4;
  setText(SLATE_LIGHT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("DSCR", MARGIN + 18, stripY + 22);
  setText([255, 255, 255]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(36);
  doc.text(
    yt.dscr === 0 ? "n/a" : yt.dscr.toFixed(2),
    MARGIN + 18,
    stripY + 70,
  );
  setText(SLATE_LIGHT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(
    input.annualDebtService > 0
      ? `vs. ${fmtMoneyShort(input.annualDebtService)} debt svc`
      : "Cash purchase",
    MARGIN + 18,
    stripY + 90,
  );

  // NOI
  setText(SLATE_LIGHT);
  doc.setFontSize(8);
  doc.text("ANNUAL NOI", MARGIN + colW + 18, stripY + 22);
  setText([255, 255, 255]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.text(fmtMoneyShort(yt.noi), MARGIN + colW + 18, stripY + 70);
  setText(SLATE_LIGHT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(`on ${fmtMoneyShort(yt.revenue)} revenue`, MARGIN + colW + 18, stripY + 90);

  // Cash-on-Cash
  setText(SLATE_LIGHT);
  doc.setFontSize(8);
  doc.text("CASH-ON-CASH", MARGIN + colW * 2 + 18, stripY + 22);
  setText([255, 255, 255]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.text(`${yt.cashOnCashPct.toFixed(1)}%`, MARGIN + colW * 2 + 18, stripY + 70);
  setText(SLATE_LIGHT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(
    `on ${fmtMoneyShort(input.totalInvestment)} invested`,
    MARGIN + colW * 2 + 18,
    stripY + 90,
  );

  // Verdict
  setText(SLATE_LIGHT);
  doc.setFontSize(8);
  doc.text("UNDERWRITING", MARGIN + colW * 3 + 18, stripY + 22);
  setText(verdict.color);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(verdict.label, MARGIN + colW * 3 + 18, stripY + 60);
  setText(SLATE_LIGHT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(
    yt.dscr >= 1.25 ? "Above SBA 1.25 threshold" : yt.dscr >= 1.0 ? "Below SBA 1.25 — review reserves" : "Insufficient coverage",
    MARGIN + colW * 3 + 18,
    stripY + 78,
  );

  // SBA VERDICT REASONS — surfaces the underwriting failures the engine
  // computed. When the verdict is "ready" we skip this block entirely
  // (and the narrative starts at its original y=380). When it's marginal
  // or rejected, we draw a colored callout box and push the narrative
  // down to y=480 so it doesn't collide.
  const sbaV = result.sbaVerdict;
  let narrativeY = 380;
  if (sbaV && sbaV.status !== "ready" && sbaV.reasons.length > 0) {
    const reasonBoxY = 365;
    const reasonBoxH = 100;
    const accent: RGB = sbaV.status === "marginal" ? AMBER : RED;
    const tint: RGB = sbaV.status === "marginal"
      ? [255, 248, 230]
      : [254, 240, 240];
    setFill(tint);
    doc.rect(MARGIN, reasonBoxY, CONTENT_W, reasonBoxH, "F");
    setStroke(accent);
    doc.setLineWidth(0.8);
    doc.rect(MARGIN, reasonBoxY, CONTENT_W, reasonBoxH);
    // Left accent bar
    setFill(accent);
    doc.rect(MARGIN, reasonBoxY, 4, reasonBoxH, "F");

    setText(accent);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(
      sbaV.status === "marginal" ? "SBA UNDERWRITING — MARGINAL" : "SBA UNDERWRITING — REJECTED",
      MARGIN + 14,
      reasonBoxY + 18,
    );
    setText(TEXT_DARK);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("Specific reasons a lender will flag this file", MARGIN + 14, reasonBoxY + 34);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    setText(SLATE);
    let ry = reasonBoxY + 50;
    for (const r of sbaV.reasons.slice(0, 4)) {
      const lines = doc.splitTextToSize(`•  ${r}`, CONTENT_W - 28);
      doc.text(lines, MARGIN + 14, ry);
      ry += lines.length * 11;
    }
    narrativeY = reasonBoxY + reasonBoxH + 25;
  }

  // EXECUTIVE NARRATIVE
  let y = narrativeY;
  setText(GOLD);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("EXECUTIVE NARRATIVE", MARGIN, y);
  y += 14;
  setText(TEXT_DARK);
  doc.setFontSize(15);
  doc.setFont("helvetica", "bold");
  doc.text("Underwriting summary for credit committee", MARGIN, y);
  y += 8;
  setStroke(GOLD);
  doc.setLineWidth(1.2);
  doc.line(MARGIN, y, MARGIN + 60, y);
  y += 18;

  setText(TEXT_DARK);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  const narrative = buildNarrative(input, result);
  const narrLines = doc.splitTextToSize(narrative, CONTENT_W);
  doc.text(narrLines, MARGIN, y, { lineHeightFactor: 1.45 });

  // PAGE 1 FOOTER
  setText(SLATE_LIGHT);
  doc.setFontSize(8);
  doc.text("washbizhub.com  ·  Lender Narrative  ·  Page 1 of 4", PAGE_W / 2, PAGE_H - 24, { align: "center" });

  stampWatermark();

  // ───────────────────────── PAGE 2: OPERATING SNAPSHOT ─────────────────────────
  doc.addPage();
  drawChromeP();
  y = 64;
  setText(GOLD);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("SECTION 2", MARGIN, y);
  y += 14;
  setText(TEXT_DARK);
  doc.setFontSize(20);
  doc.text("Operating Snapshot", MARGIN, y);
  y += 8;
  setStroke(GOLD);
  doc.setLineWidth(1.5);
  doc.line(MARGIN, y, MARGIN + 60, y);
  y += 26;

  // Two-column table: P&L on left, Property Profile on right
  const colWidth = (CONTENT_W - 24) / 2;
  const leftX = MARGIN;
  const rightX = MARGIN + colWidth + 24;

  // P&L
  setText(SLATE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("ANNUAL P&L (52-WEEK SIMULATION)", leftX, y);

  // Property Profile
  doc.text("PROPERTY PROFILE", rightX, y);
  y += 14;

  const plRows: Array<[string, string, "header" | "row" | "subtotal"]> = [
    ["Vend revenue", fmtMoneyFull(yt.vendRevenue), "row"],
    ["WDF revenue", fmtMoneyFull(yt.wdfRevenue), "row"],
    ["Contract revenue", fmtMoneyFull(yt.contractRevenue), "row"],
    ["Total revenue", fmtMoneyFull(yt.revenue), "subtotal"],
    ["Utilities (water/gas/elec)", `(${fmtMoneyFull(yt.utilitiesCost)})`, "row"],
    ["Supplies", `(${fmtMoneyFull(yt.suppliesCost)})`, "row"],
    ["Total COGS", `(${fmtMoneyFull(yt.cogs)})`, "subtotal"],
    ["Rent", `(${fmtMoneyFull(yt.rentCost)})`, "row"],
    ["Labor", `(${fmtMoneyFull(yt.laborCost)})`, "row"],
    ["Insurance", `(${fmtMoneyFull(yt.insuranceCost)})`, "row"],
    ["Card processing", `(${fmtMoneyFull(yt.cardProcessingCost)})`, "row"],
    ["Other OPEX", `(${fmtMoneyFull(yt.otherOpexCost)})`, "row"],
    ["Total OPEX", `(${fmtMoneyFull(yt.opex)})`, "subtotal"],
    ["EBITDA", fmtMoneyFull(yt.ebitda), "subtotal"],
    ["Net Operating Income (NOI)", fmtMoneyFull(yt.noi), "header"],
  ];

  const propRows: Array<[string, string]> = [
    ["Address", result.meta.addressLabel],
    ["Square footage", `${result.meta.sqFt.toLocaleString()} sqft`],
    ["Washers", `${result.meta.washerCount}`],
    ["Dryers", `${result.meta.dryerCount}`],
    ["Operating mode", MODE_LABEL[result.meta.operatingMode] ?? result.meta.operatingMode],
    ["Region", REGION_LABEL[result.meta.region] ?? result.meta.region],
    ["CLEANBI location score", `${result.meta.cleanbiScore}/100`],
    ["Total invested capital", fmtMoneyFull(input.totalInvestment)],
    ["Annual debt service", input.annualDebtService > 0 ? fmtMoneyFull(input.annualDebtService) : "Cash purchase"],
    ["Customers served (yr 1)", yt.customers.toLocaleString()],
    ["Cycles run (yr 1)", yt.cycles.toLocaleString()],
    ["Modeled breakdowns", `${yt.breakdowns} (${yt.downtimeMinutes.toLocaleString()} min downtime)`],
    ["Equipment repair cost", fmtMoneyFull(yt.repairCost)],
  ];

  // Render P&L
  let yPL = y;
  doc.setFontSize(9.5);
  for (const [label, value, kind] of plRows) {
    if (kind === "header") {
      setFill(NAVY);
      doc.rect(leftX - 4, yPL - 10, colWidth + 8, 18, "F");
      setText([255, 255, 255]);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text(label, leftX, yPL + 2);
      doc.text(value, leftX + colWidth, yPL + 2, { align: "right" });
      yPL += 22;
      doc.setFontSize(9.5);
    } else if (kind === "subtotal") {
      setText(TEXT_DARK);
      doc.setFont("helvetica", "bold");
      doc.text(label, leftX, yPL);
      doc.text(value, leftX + colWidth, yPL, { align: "right" });
      setStroke(SLATE_LIGHT);
      doc.setLineWidth(0.4);
      doc.line(leftX, yPL + 4, leftX + colWidth, yPL + 4);
      yPL += 16;
    } else {
      setText(SLATE);
      doc.setFont("helvetica", "normal");
      doc.text(label, leftX + 8, yPL);
      doc.text(value, leftX + colWidth, yPL, { align: "right" });
      yPL += 14;
    }
  }

  // Render Property Profile
  let yPP = y;
  doc.setFontSize(9.5);
  for (const [label, value] of propRows) {
    setText(SLATE);
    doc.setFont("helvetica", "normal");
    doc.text(label, rightX, yPP);
    setText(TEXT_DARK);
    doc.setFont("helvetica", "bold");
    const valLines = doc.splitTextToSize(value, colWidth - 100);
    doc.text(valLines, rightX + colWidth, yPP, { align: "right" });
    yPP += 14 + (valLines.length > 1 ? (valLines.length - 1) * 11 : 0);
  }

  // PAGE 2 FOOTER
  setText(SLATE_LIGHT);
  doc.setFontSize(8);
  doc.text("washbizhub.com  ·  Lender Narrative  ·  Page 2 of 4", PAGE_W / 2, PAGE_H - 24, { align: "center" });
  stampWatermark();

  // ───────────────────────── PAGE 3: EQUIPMENT SCHEDULE & CAPEX RESERVE ─────────────────────────
  doc.addPage();
  drawChromeP();
  y = 64;
  setText(GOLD);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("SECTION 3", MARGIN, y);
  y += 14;
  setText(TEXT_DARK);
  doc.setFontSize(20);
  doc.text("Equipment Schedule & CapEx Reserve", MARGIN, y);
  y += 8;
  setStroke(GOLD);
  doc.setLineWidth(1.5);
  doc.line(MARGIN, y, MARGIN + 60, y);
  y += 22;

  const eq = result.equipmentSchedule;

  // ─── HEADLINE METRICS STRIP ──────────────────────
  setFill([245, 245, 245]);
  doc.rect(MARGIN, y, CONTENT_W, 70, "F");
  setStroke(GOLD);
  doc.setLineWidth(0.5);
  doc.rect(MARGIN, y, CONTENT_W, 70);

  const eqColW = CONTENT_W / 4;
  const labels: Array<[string, string, string]> = [
    ["REPLACEMENT BASIS", fmtMoneyShort(eq.totalBasisNew), `${eq.machines.length} machines`],
    ["BOOK VALUE TODAY", fmtMoneyShort(eq.totalBookValueNow), "MACRS 7-yr basis"],
    ["PAST USEFUL LIFE", `${eq.coverage.pastLifePctNow}%`, "of fleet, today"],
    ["ANNUAL CAPEX RESERVE", fmtMoneyShort(eq.recommendedAnnualReserve), "10-yr modeled"],
  ];
  for (let i = 0; i < labels.length; i++) {
    const [hdr, val, sub] = labels[i];
    const colX = MARGIN + i * eqColW + 14;
    setText(SLATE);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text(hdr, colX, y + 16);
    setText(TEXT_DARK);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text(val, colX, y + 42);
    setText(SLATE);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(sub, colX, y + 58);
  }
  y += 86;

  // ─── 10-YEAR FLEET ROLL-UP TABLE ──────────────────────
  setText(SLATE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("10-YEAR FLEET ROLL-UP", MARGIN, y);
  y += 14;

  setFill(NAVY);
  doc.rect(MARGIN, y - 12, CONTENT_W, 18, "F");
  setText([255, 255, 255]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  const eqYrX = MARGIN + 8;
  const eqBookX = MARGIN + CONTENT_W * 0.40;
  const eqCapExX = MARGIN + CONTENT_W * 0.70;
  const eqPastX = MARGIN + CONTENT_W - 8;
  doc.text("YEAR", eqYrX, y);
  doc.text("FLEET BOOK VALUE", eqBookX, y, { align: "right" });
  doc.text("REPLACEMENT CAPEX", eqCapExX, y, { align: "right" });
  doc.text("MACHINES PAST LIFE", eqPastX, y, { align: "right" });
  y += 14;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  setText(TEXT_DARK);
  for (const yr of eq.yearly) {
    doc.text(`Year ${yr.year}`, eqYrX, y);
    doc.text(fmtMoneyFull(yr.totalBookValue), eqBookX, y, { align: "right" });
    if (yr.replacementCapEx > 0) {
      setText(AMBER);
      doc.setFont("helvetica", "bold");
      doc.text(fmtMoneyFull(yr.replacementCapEx), eqCapExX, y, { align: "right" });
      setText(TEXT_DARK);
      doc.setFont("helvetica", "normal");
    } else {
      setText(SLATE);
      doc.text("—", eqCapExX, y, { align: "right" });
      setText(TEXT_DARK);
    }
    doc.text(`${yr.machinesPastLife}`, eqPastX, y, { align: "right" });
    y += 13;
  }
  y += 10;

  // ─── PER-MACHINE DETAIL (top 12 by book value, or all if ≤12) ──────
  setText(SLATE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("FLEET DETAIL (HIGHEST BOOK VALUE)", MARGIN, y);
  y += 14;

  setFill(NAVY);
  doc.rect(MARGIN, y - 12, CONTENT_W, 18, "F");
  setText([255, 255, 255]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  const dBrandX = MARGIN + 8;
  const dCapX = MARGIN + CONTENT_W * 0.42;
  const dAgeX = MARGIN + CONTENT_W * 0.55;
  const dBasisX = MARGIN + CONTENT_W * 0.75;
  const dBookX = MARGIN + CONTENT_W - 8;
  doc.text("BRAND / MODEL", dBrandX, y);
  doc.text("CAP", dCapX, y, { align: "right" });
  doc.text("AGE / LIFE", dAgeX, y, { align: "right" });
  doc.text("BASIS NEW", dBasisX, y, { align: "right" });
  doc.text("BOOK VALUE", dBookX, y, { align: "right" });
  y += 13;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  const sortedMachines = [...eq.machines].sort((a, b) => b.bookValueNow - a.bookValueNow);
  const showMachines = sortedMachines.slice(0, 12);
  for (const r of showMachines) {
    if (y > PAGE_H - 110) break; // leave room for methodology + footer
    setText(r.pastUsefulLife ? AMBER : TEXT_DARK);
    doc.setFont("helvetica", r.pastUsefulLife ? "bold" : "normal");
    const label = `${r.kind === "washer" ? "W" : "D"}  ${r.brand} ${r.model}`;
    doc.text(label.length > 48 ? label.slice(0, 47) + "…" : label, dBrandX, y);
    setText(SLATE);
    doc.setFont("helvetica", "normal");
    doc.text(`${r.capacityLb}lb`, dCapX, y, { align: "right" });
    doc.text(`${r.ageYears} / ${r.avgLifespanYears}yr`, dAgeX, y, { align: "right" });
    setText(TEXT_DARK);
    doc.text(fmtMoneyFull(r.basisNew), dBasisX, y, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.text(fmtMoneyFull(r.bookValueNow), dBookX, y, { align: "right" });
    doc.setFont("helvetica", "normal");
    y += 12;
  }
  if (sortedMachines.length > showMachines.length) {
    setText(SLATE);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.text(
      `… and ${sortedMachines.length - showMachines.length} more machines (full per-machine detail available in CSV export)`,
      MARGIN,
      y + 6,
    );
    y += 14;
  }

  // ─── METHODOLOGY FOOTNOTE ──────────────
  setText(SLATE);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(7.5);
  const eqMethod = `Methodology: Equipment data sourced from the WashBizHub Equipment Vault (183-model catalog covering 14 brands). Replacement basis = manufacturer MSRP. Book value = MACRS 7-yr depreciation (IRS Pub. 946 half-year convention) with 10% salvage floor. Useful life = manufacturer spec or industry consensus (avgLifespanYears). Catalog match: ${eq.coverage.matchedExact} exact brand+model, ${eq.coverage.matchedFallback} capacity-fallback, ${eq.coverage.notMatched} unmatched. Replacement CapEx triggers when a machine crosses its useful-life threshold.`;
  const eqMethodLines = doc.splitTextToSize(eqMethod, CONTENT_W);
  doc.text(eqMethodLines, MARGIN, PAGE_H - 60);

  // PAGE 3 FOOTER
  setText(SLATE_LIGHT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("washbizhub.com  ·  Lender Narrative  ·  Page 3 of 4", PAGE_W / 2, PAGE_H - 24, { align: "center" });
  stampWatermark();

  // ───────────────────────── PAGE 4: 10-YR DCF + STRESS TEST ─────────────────────────
  doc.addPage();
  drawChromeP();
  y = 64;
  setText(GOLD);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("SECTION 4", MARGIN, y);
  y += 14;
  setText(TEXT_DARK);
  doc.setFontSize(20);
  doc.text("10-Year DCF & Stress Test", MARGIN, y);
  y += 8;
  setStroke(GOLD);
  doc.setLineWidth(1.5);
  doc.line(MARGIN, y, MARGIN + 60, y);
  y += 22;

  // DCF table
  setText(SLATE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("PROJECTED CASH FLOWS (10-YEAR)", MARGIN, y);
  y += 16;

  // Column header
  setFill(NAVY);
  doc.rect(MARGIN, y - 12, CONTENT_W, 18, "F");
  setText([255, 255, 255]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  // Right-aligned columns inside CONTENT_W. YEAR is left-aligned at MARGIN+8.
  const colRevX = MARGIN + CONTENT_W * 0.45;
  const colNoiX = MARGIN + CONTENT_W * 0.72;
  const colFcfX = MARGIN + CONTENT_W - 8;
  doc.text("YEAR", MARGIN + 8, y);
  doc.text("REVENUE", colRevX, y, { align: "right" });
  doc.text("NOI", colNoiX, y, { align: "right" });
  doc.text("FREE CASH FLOW", colFcfX, y, { align: "right" });
  y += 14;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  setText(TEXT_DARK);
  const cashFlows = result.cashFlows.length > 0 ? result.cashFlows : [];
  for (const cf of cashFlows) {
    doc.text(`Year ${cf.year}`, MARGIN + 8, y);
    doc.text(fmtMoneyFull(cf.revenue), colRevX, y, { align: "right" });
    doc.text(fmtMoneyFull(cf.noi), colNoiX, y, { align: "right" });
    doc.text(fmtMoneyFull(cf.freeCashFlow), colFcfX, y, { align: "right" });
    y += 13;
  }

  // Terminal value + IRR
  if (cashFlows.length > 0) {
    y += 6;
    setStroke(GOLD);
    doc.setLineWidth(0.6);
    doc.line(MARGIN, y, MARGIN + CONTENT_W, y);
    y += 14;
    setText(TEXT_DARK);
    doc.setFont("helvetica", "bold");
    doc.text("Terminal value (Year 10 exit)", MARGIN + 8, y);
    doc.text(fmtMoneyFull(result.terminalValue), MARGIN + CONTENT_W, y, { align: "right" });
    y += 14;
    doc.text("DCF IRR (10-year)", MARGIN + 8, y);
    doc.text(`${yt.dcfIrrPct.toFixed(1)}%`, MARGIN + CONTENT_W, y, { align: "right" });
    y += 22;
  } else {
    setText(SLATE);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9.5);
    doc.text(
      "10-year DCF unavailable for this scenario — provide equipment basis and/or real-estate basis to enable.",
      MARGIN,
      y,
    );
    y += 22;
  }

  // STRESS TEST PANEL
  y += 8;
  setFill([245, 245, 245]);
  doc.rect(MARGIN, y, CONTENT_W, 130, "F");
  setStroke(GOLD);
  doc.setLineWidth(0.5);
  doc.rect(MARGIN, y, CONTENT_W, 130);

  const debtSvc = input.annualDebtService;
  const stressM15 = debtSvc > 0 ? (yt.noi * 0.85) / debtSvc : 0;
  const stressUtil30 = debtSvc > 0 ? (yt.noi - yt.utilitiesCost * 0.30) / debtSvc : 0;
  // SBA combined stress: revenue -20% AND debt service +10% (proxy for refi at higher rate).
  const stressSba = debtSvc > 0 ? (yt.noi * 0.80) / (debtSvc * 1.10) : 0;

  setText(GOLD);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("STRESS TEST", MARGIN + 16, y + 18);
  setText(TEXT_DARK);
  doc.setFontSize(13);
  doc.text("DSCR sensitivity to common downside scenarios", MARGIN + 16, y + 36);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  setText(SLATE);
  const stressLines = [
    ["Revenue declines 15% (mild recession)", debtSvc > 0 ? stressM15.toFixed(2) : "n/a (cash deal)"],
    ["Utilities spike 30% (energy shock)", debtSvc > 0 ? stressUtil30.toFixed(2) : "n/a (cash deal)"],
    ["Combined SBA stress: -20% revenue, +10% debt service", debtSvc > 0 ? stressSba.toFixed(2) : "n/a (cash deal)"],
  ];
  let sy = y + 58;
  for (const [label, dscr] of stressLines) {
    setText(SLATE);
    doc.setFont("helvetica", "normal");
    doc.text(label, MARGIN + 16, sy);
    const dscrNum = parseFloat(dscr);
    const dscrColor = isNaN(dscrNum) ? SLATE : dscrNum >= 1.25 ? GREEN : dscrNum >= 1.0 ? AMBER : RED;
    setText(dscrColor);
    doc.setFont("helvetica", "bold");
    doc.text(`DSCR ${dscr}`, MARGIN + CONTENT_W - 16, sy, { align: "right" });
    sy += 18;
  }

  y += 150;

  // PATH TO SBA-READY — if the engine flagged the file as marginal or
  // rejected, show three illustrative deal-structure adjustments that
  // would push the DSCR / debt-yield back to lender thresholds. Uses
  // the SAME math as the SensitivityPanel chips on the web UI, so the
  // numbers line up with what the user just clicked through.
  if (sbaV && sbaV.status !== "ready" && debtSvc > 0) {
    const targetDscr = 1.25;
    const noiNeeded = targetDscr * debtSvc;
    const noiGap = Math.max(0, noiNeeded - yt.noi); // additional NOI required to hit 1.25
    // Approximations (closed-form, no engine re-run — kept conservative).
    // Price -X%: cuts annual debt service ~linearly. DSCR_new ≈ NOI / (debtSvc * (1 - X/100)).
    const priceCutPctForDscr = debtSvc > 0
      ? Math.max(0, Math.min(40, 100 * (1 - yt.noi / (targetDscr * debtSvc))))
      : 0;
    // Rent -Y%: NOI increases by rentCost * Y/100. Solve for Y to close noiGap.
    const rentCutPctForDscr = yt.rentCost > 0
      ? Math.max(0, Math.min(40, 100 * noiGap / yt.rentCost))
      : 0;
    // Vend +$Z: NOI increases by ~customers * Z * 0.6 margin. Solve for Z.
    const vendUpForDscr = yt.customers > 0
      ? Math.max(0, Math.min(1.5, noiGap / (yt.customers * 0.6)))
      : 0;

    if (y > PAGE_H - 180) {
      doc.addPage();
      drawChromeP();
      y = 64;
    }
    setFill([240, 247, 240]);
    doc.rect(MARGIN, y, CONTENT_W, 130, "F");
    setStroke(GREEN);
    doc.setLineWidth(0.5);
    doc.rect(MARGIN, y, CONTENT_W, 130);
    setFill(GREEN);
    doc.rect(MARGIN, y, 4, 130, "F");

    setText(GREEN);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("PATH TO SBA-READY", MARGIN + 16, y + 18);
    setText(TEXT_DARK);
    doc.setFontSize(13);
    doc.text(`Each lever — independent of the others — closes the DSCR ≥ ${targetDscr.toFixed(2)} gap`, MARGIN + 16, y + 36);

    const recs: Array<[string, string]> = [
      [
        `Negotiate price down by ${priceCutPctForDscr.toFixed(1)}%`,
        `New debt svc ≈ ${fmtMoneyShort(debtSvc * (1 - priceCutPctForDscr / 100))}`,
      ],
      yt.rentCost > 0 ? [
        `Renegotiate rent down by ${rentCutPctForDscr.toFixed(1)}%`,
        `Annual rent savings ≈ ${fmtMoneyShort(yt.rentCost * rentCutPctForDscr / 100)}`,
      ] : ["", ""],
      [
        `Raise vend prices by $${vendUpForDscr.toFixed(2)} per cycle`,
        `Annual revenue lift ≈ ${fmtMoneyShort(yt.customers * vendUpForDscr * 0.6)}`,
      ],
    ];
    let ry = y + 58;
    doc.setFontSize(10);
    for (const [label, detail] of recs) {
      if (!label) continue;
      setText(TEXT_DARK);
      doc.setFont("helvetica", "bold");
      doc.text(label, MARGIN + 16, ry);
      setText(SLATE);
      doc.setFont("helvetica", "normal");
      doc.text(detail, MARGIN + CONTENT_W - 16, ry, { align: "right" });
      ry += 18;
    }
    y += 150;
  }

  // METHODOLOGY
  setText(SLATE);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  const method = "Methodology: 52-week bottom-up simulation using per-machine cycle physics (capacity, age, breakdown probability), regional utility cost adjusters, seasonal demand modeling (sine-wave + Gaussian noise), and operator-supplied capital structure. 10-year DCF includes equipment depreciation, building depreciation/appreciation when applicable, and 5× trailing EBITDA terminal value. Stress tests apply linear adjustments to top-line and cost lines while holding operating model constant. This document is a research output, not a guarantee of future performance. Verify all inputs against borrower documentation before credit decision.";
  const methodLines = doc.splitTextToSize(method, CONTENT_W);
  doc.text(methodLines, MARGIN, y);

  // PAGE 4 FOOTER
  setText(SLATE_LIGHT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("washbizhub.com  ·  Lender Narrative  ·  Page 4 of 4", PAGE_W / 2, PAGE_H - 24, { align: "center" });
  stampWatermark();

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer);
}
