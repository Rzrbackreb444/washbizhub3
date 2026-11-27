import { jsPDF } from "jspdf";
import {
  createPdfContext,
  createLayoutHelpers,
  coverBackground,
  coverDisclaimerShield,
  pageChrome,
  addContentPage,
  fmtMoney,
  fmtMoneyFull,
  fmtNum,
  GOLD,
  NAVY,
  TEXT_DARK,
  SLATE,
  GREEN,
  AMBER,
  RED,
  BG_LIGHT,
  BORDER_LIGHT,
  WHITE,
} from "../lib/pdf-design";

export interface BankerReportInput {
  property: {
    name?: string | null;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    zipCode?: string | null;
    squareFootage?: number | null;
  };
  valuation: any;
  preparedFor?: string;
}

export function buildBankerReportPDF(input: BankerReportInput): Buffer {
  const { property, valuation } = input;
  const v = valuation?.valuation;
  const f = valuation?.financials;
  const equipment = valuation?.equipment || { count: 0, items: [], totalValue: 0, appraisedCount: 0 };
  const trends = valuation?.trends?.monthly || [];
  const alerts = valuation?.alerts || [];

  const addressLine = [property.address, property.city, property.state, property.zipCode]
    .filter(Boolean)
    .join(", ");
  const propertyLabel = property.name || addressLine || "Laundromat Property";

  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const ctx = createPdfContext(doc);
  const chrome = {
    editionTag: "BANKER REPORT",
    rightLabel: addressLine,
  };

  // ── Cover ────────────────────────────────────────────────────────
  coverBackground(ctx, {
    editionTag: "BANKER REPORT — LENDER PACKAGE",
    title: propertyLabel,
    subtitle: addressLine || undefined,
  });

  // Headline value panel on cover
  if (v) {
    const panelY = 320;
    doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
    doc.rect(ctx.MARGIN, panelY, ctx.CONTENT_W, 80, "F");
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("ESTIMATED ENTERPRISE VALUE", ctx.MARGIN + 16, panelY + 22);
    doc.setFontSize(28);
    doc.text(`${fmtMoney(v.low)}  —  ${fmtMoney(v.high)}`, ctx.MARGIN + 16, panelY + 54);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Midpoint: ${fmtMoney(v.mid)}`, ctx.MARGIN + 16, panelY + 70);
  }

  doc.setTextColor(WHITE[0], WHITE[1], WHITE[2]);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const stamp = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  doc.text(`Generated ${stamp}`, ctx.MARGIN, ctx.PAGE_H - 120);
  if (input.preparedFor) {
    doc.text(`Prepared for: ${input.preparedFor}`, ctx.MARGIN, ctx.PAGE_H - 134);
  }

  coverDisclaimerShield(ctx);

  // ── Page 2: Executive Summary ───────────────────────────────────
  addContentPage(ctx, chrome);
  const layout = createLayoutHelpers(ctx, chrome);

  layout.sectionHeader("01", "Executive Summary");
  layout.para(
    `${propertyLabel} is a ${property.squareFootage ? fmtNum(property.squareFootage) + " sq ft " : ""}laundromat reviewed for lender underwriting. ` +
    `Financial coverage: ${valuation?.monthsCovered || 0} month${valuation?.monthsCovered === 1 ? "" : "s"} of operator-supplied snapshots. ` +
    `Equipment fleet: ${equipment.count} unit${equipment.count === 1 ? "" : "s"} catalogued${equipment.appraisedCount > 0 ? `, ${equipment.appraisedCount} with current appraised values` : ""}.`,
  );

  if (f) {
    layout.statGrid(
      [
        { label: "Annual Revenue", value: fmtMoney(f.annualRevenue || 0) },
        { label: "Net Operating Income", value: fmtMoney(f.noi || 0), tint: f.noi > 0 ? GREEN : RED },
        { label: "SDE", value: fmtMoney(f.sde || 0) },
        { label: "Profit Margin", value: `${f.profitMargin || 0}%`, tint: f.profitMargin >= 25 ? GREEN : f.profitMargin >= 15 ? AMBER : RED },
      ],
      { cols: 4 },
    );
  }

  // ── Section 2: Valuation Methods ────────────────────────────────
  if (v) {
    layout.sectionHeader("02", "Valuation Methods");
    layout.para(
      "Four standard methods, presented as a range. Lenders typically anchor to the lower bound of revenue / SDE multiples and verify against the asset-based floor.",
    );

    const m = v.methods;
    const rows: Array<[string, string, string]> = [
      ["Revenue Multiple (2.0–3.5×)", fmtMoneyFull(m.revenueMultiple.low), fmtMoneyFull(m.revenueMultiple.high)],
      ["SDE Multiple (2.0–3.5×)", fmtMoneyFull(m.sdeMultiple.low), fmtMoneyFull(m.sdeMultiple.high)],
      ["Cap Rate (15–25%)", fmtMoneyFull(m.capRate.low), fmtMoneyFull(m.capRate.high)],
      ["Asset-Based (Equipment + 1.5× NOI)", fmtMoneyFull(m.assetBased), fmtMoneyFull(m.assetBased)],
    ];
    drawTable(ctx, ["METHOD", "LOW", "HIGH"], rows, [240, 130, 130]);
  }

  // ── Section 3: 12-Month Trend ───────────────────────────────────
  if (trends.length > 0) {
    layout.sectionHeader("03", "Monthly Performance Trend");
    const recent = trends.slice(-12);
    const tRows = recent.map((t: any) => [
      t.month,
      fmtMoneyFull(t.revenue || 0),
      fmtMoneyFull(t.expenses || 0),
      fmtMoneyFull((t.revenue || 0) - (t.expenses || 0)),
    ]);
    drawTable(ctx, ["MONTH", "REVENUE", "EXPENSES", "NOI"], tRows, [120, 130, 130, 130]);
  }

  // ── Section 4: Equipment Schedule ───────────────────────────────
  layout.sectionHeader("04", "Equipment Schedule");
  if (equipment.items.length === 0) {
    layout.para("No equipment catalogued. Lenders will request a full equipment schedule before underwriting.");
  } else {
    const eRows = equipment.items.slice(0, 50).map((e: any) => {
      const valStr = e.currentValue
        ? fmtMoneyFull(Number(e.currentValue))
        : e.purchasePrice
        ? `${fmtMoneyFull(Number(e.purchasePrice))} (cost)`
        : "—";
      return [
        `${e.brand || "—"}${e.model ? ` ${e.model}` : ""}`,
        e.type || "—",
        e.purchaseDate ? new Date(e.purchaseDate).getFullYear().toString() : "—",
        valStr,
      ];
    });
    drawTable(ctx, ["MACHINE", "TYPE", "YEAR", "VALUE"], eRows, [200, 110, 60, 130]);
    layout.para(
      `Total fleet value: ${fmtMoneyFull(equipment.totalValue || 0)}${equipment.appraisedCount > 0 ? ` (${equipment.appraisedCount} of ${equipment.count} use current appraised values; remainder uses depreciated cost)` : " (depreciated cost basis)"}.`,
      { color: SLATE, size: 9 },
    );
  }

  // ── Section 5: Risk Notes ───────────────────────────────────────
  if (alerts.length > 0) {
    layout.sectionHeader("05", "Underwriting Risk Notes");
    layout.para(
      "Issues flagged by automated monitoring. Borrower should be prepared to address each in lender Q&A.",
      { color: SLATE, size: 9 },
    );
    alerts.slice(0, 12).forEach((a: any) => {
      layout.bullet(`[${a.severity.toUpperCase()}] ${a.title} — ${a.detail}`);
    });
  }

  return Buffer.from(doc.output("arraybuffer"));
}

function drawTable(ctx: any, headers: string[], rows: string[][], colWidths: number[]) {
  const { doc, MARGIN, PAGE_H } = ctx;
  const rowH = 22;
  const headerH = 22;

  const ensure = (need: number) => {
    if (ctx.y + need > PAGE_H - 80) {
      doc.addPage();
      pageChrome(ctx, { editionTag: "BANKER REPORT" });
    }
  };

  ensure(headerH + rowH);
  doc.setFillColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.rect(MARGIN, ctx.y, colWidths.reduce((a, b) => a + b, 0), headerH, "F");
  doc.setTextColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  let x = MARGIN;
  headers.forEach((h, i) => {
    doc.text(h, x + 8, ctx.y + 14);
    x += colWidths[i];
  });
  ctx.y += headerH;

  rows.forEach((r, idx) => {
    ensure(rowH);
    if (idx % 2 === 0) {
      doc.setFillColor(BG_LIGHT[0], BG_LIGHT[1], BG_LIGHT[2]);
      doc.rect(MARGIN, ctx.y, colWidths.reduce((a, b) => a + b, 0), rowH, "F");
    }
    doc.setDrawColor(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, ctx.y + rowH, MARGIN + colWidths.reduce((a, b) => a + b, 0), ctx.y + rowH);
    doc.setTextColor(TEXT_DARK[0], TEXT_DARK[1], TEXT_DARK[2]);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    let cx = MARGIN;
    r.forEach((cell, i) => {
      const text = doc.splitTextToSize(String(cell), colWidths[i] - 12)[0] || "";
      doc.text(text, cx + 8, ctx.y + 14);
      cx += colWidths[i];
    });
    ctx.y += rowH;
  });
  ctx.y += 12;
}
