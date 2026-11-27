import { jsPDF } from "jspdf";
import * as fs from "fs";
import * as path from "path";

const NAVY = [9, 21, 43] as const;
const GOLD = [200, 166, 97] as const;
const TEAL = [43, 181, 178] as const;
const WHITE = [255, 255, 255] as const;
const DARK_TEXT = [30, 30, 30] as const;
const BODY_TEXT = [55, 55, 55] as const;
const LIGHT_GRAY = [245, 247, 250] as const;
const MED_GRAY = [180, 180, 180] as const;
const RED_RISK = [220, 53, 69] as const;
const ORANGE_RISK = [255, 152, 0] as const;
const YELLOW_RISK = [255, 193, 7] as const;

let washerIconBase64: string | null = null;
try {
  const iconPath = path.resolve("public", "wbh-washer-icon.png");
  if (fs.existsSync(iconPath)) {
    const iconBuffer = fs.readFileSync(iconPath);
    washerIconBase64 = `data:image/png;base64,${iconBuffer.toString("base64")}`;
  }
} catch (e) {}

interface PDFContext {
  doc: jsPDF;
  yPos: number;
  pageWidth: number;
  margin: number;
  pageNum: number;
  isPreview: boolean;
  maxPreviewPages: number;
}

function createContext(isPreview: boolean): PDFContext {
  const doc = new jsPDF();
  return {
    doc,
    yPos: 30,
    pageWidth: doc.internal.pageSize.getWidth(),
    margin: 20,
    pageNum: 1,
    isPreview,
    maxPreviewPages: 2,
  };
}

function shouldContinue(ctx: PDFContext): boolean {
  if (ctx.isPreview && ctx.pageNum > ctx.maxPreviewPages) return false;
  return true;
}

function addPageNumber(ctx: PDFContext) {
  const { doc, pageWidth } = ctx;
  doc.setFontSize(8);
  doc.setTextColor(...MED_GRAY);
  doc.text(`Page ${ctx.pageNum}`, pageWidth / 2, 290, { align: "center" });
  doc.setTextColor(...BODY_TEXT);
}

function addFooter(ctx: PDFContext) {
  const { doc, pageWidth } = ctx;
  doc.setFontSize(7);
  doc.setTextColor(...MED_GRAY);
  doc.text("From The Laundromat Doctrine by Nick Kremers & Larry Larsen — WashBizHub.com", pageWidth / 2, 285, { align: "center" });
  addPageNumber(ctx);
  doc.setTextColor(...BODY_TEXT);
}

function addPreviewWatermark(ctx: PDFContext) {
  if (!ctx.isPreview) return;
  const { doc, pageWidth } = ctx;
  doc.setFontSize(50);
  doc.setTextColor(200, 200, 200);
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.text("PREVIEW", pageWidth / 2, pageHeight / 2, { align: "center", angle: 45 });
  doc.setFontSize(12);
  doc.text("Full version available at WashBizHub.com", pageWidth / 2, pageHeight / 2 + 30, { align: "center" });
  doc.setTextColor(...BODY_TEXT);
}

function newPage(ctx: PDFContext): boolean {
  addFooter(ctx);
  if (ctx.isPreview) addPreviewWatermark(ctx);
  ctx.pageNum++;
  if (!shouldContinue(ctx)) return false;
  ctx.doc.addPage();
  ctx.yPos = 25;
  return true;
}

function checkPage(ctx: PDFContext, needed: number = 20): boolean {
  if (ctx.yPos > 270 - needed) {
    return newPage(ctx);
  }
  return shouldContinue(ctx);
}

function addCoverPage(ctx: PDFContext, title: string, subtitle: string, pageCount: string) {
  const { doc, pageWidth } = ctx;
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, pageHeight, "F");

  doc.setFillColor(...GOLD);
  doc.rect(0, 80, pageWidth, 2, "F");
  doc.rect(0, 180, pageWidth, 2, "F");

  if (washerIconBase64) {
    doc.addImage(washerIconBase64, "PNG", pageWidth / 2 - 15, 30, 30, 30);
  }

  doc.setTextColor(...WHITE);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("WASHBIZHUB", pageWidth / 2, 70, { align: "center" });

  doc.setFontSize(28);
  doc.setFont("helvetica", "bold");
  const titleLines = doc.splitTextToSize(title, pageWidth - 60);
  let ty = 110;
  titleLines.forEach((line: string) => {
    doc.text(line, pageWidth / 2, ty, { align: "center" });
    ty += 12;
  });

  doc.setTextColor(...GOLD);
  doc.setFontSize(13);
  doc.setFont("helvetica", "normal");
  const subLines = doc.splitTextToSize(subtitle, pageWidth - 60);
  let sy = ty + 10;
  subLines.forEach((line: string) => {
    doc.text(line, pageWidth / 2, sy, { align: "center" });
    sy += 7;
  });

  doc.setTextColor(...WHITE);
  doc.setFontSize(10);
  doc.text("From The Laundromat Doctrine", pageWidth / 2, 195, { align: "center" });
  doc.setFontSize(9);
  doc.text("By Nick Kremers & Larry Larsen", pageWidth / 2, 203, { align: "center" });

  doc.setTextColor(...MED_GRAY);
  doc.setFontSize(8);
  doc.text(`${pageCount} — WashBizHub.com`, pageWidth / 2, 270, { align: "center" });
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth / 2, 276, { align: "center" });

  if (ctx.isPreview) addPreviewWatermark(ctx);
  ctx.pageNum++;
  doc.addPage();
  ctx.yPos = 25;
}

function addTOCPage(ctx: PDFContext, items: string[]) {
  if (!shouldContinue(ctx)) return;
  const { doc, pageWidth, margin } = ctx;

  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 18, "F");
  doc.setTextColor(...WHITE);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("TABLE OF CONTENTS", pageWidth / 2, 12, { align: "center" });

  ctx.yPos = 30;
  doc.setTextColor(...DARK_TEXT);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");

  items.forEach((item, i) => {
    if (ctx.yPos > 265) return;
    doc.setFillColor(i % 2 === 0 ? 250 : 245, i % 2 === 0 ? 250 : 247, i % 2 === 0 ? 252 : 250);
    doc.rect(margin, ctx.yPos - 4, pageWidth - 2 * margin, 8, "F");
    doc.text(`${i + 1}.  ${item}`, margin + 3, ctx.yPos);
    ctx.yPos += 9;
  });

  addFooter(ctx);
  if (ctx.isPreview) addPreviewWatermark(ctx);
  ctx.pageNum++;
  doc.addPage();
  ctx.yPos = 25;
}

function sectionHeader(ctx: PDFContext, title: string) {
  if (!checkPage(ctx, 20)) return;
  const { doc, pageWidth, margin } = ctx;
  doc.setFillColor(...NAVY);
  doc.rect(margin, ctx.yPos - 5, pageWidth - 2 * margin, 10, "F");
  doc.setTextColor(...WHITE);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(title, margin + 5, ctx.yPos + 2);
  doc.setTextColor(...BODY_TEXT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  ctx.yPos += 14;
}

function subHeader(ctx: PDFContext, title: string) {
  if (!checkPage(ctx, 15)) return;
  const { doc, margin } = ctx;
  doc.setFillColor(...GOLD);
  doc.rect(margin, ctx.yPos - 1, 3, 7, "F");
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...DARK_TEXT);
  doc.text(title, margin + 7, ctx.yPos + 4);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...BODY_TEXT);
  ctx.yPos += 12;
}

function addText(ctx: PDFContext, text: string) {
  if (!shouldContinue(ctx)) return;
  const { doc, pageWidth, margin } = ctx;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  const lines = doc.splitTextToSize(text, pageWidth - 2 * margin);
  lines.forEach((line: string) => {
    if (!checkPage(ctx, 6)) return;
    doc.text(line, margin, ctx.yPos);
    ctx.yPos += 5;
  });
  ctx.yPos += 3;
}

function addBullet(ctx: PDFContext, text: string) {
  if (!checkPage(ctx, 6)) return;
  const { doc, pageWidth, margin } = ctx;
  doc.setFontSize(9);
  doc.text("\u2022", margin + 3, ctx.yPos);
  const lines = doc.splitTextToSize(text, pageWidth - 2 * margin - 12);
  lines.forEach((line: string, i: number) => {
    if (!checkPage(ctx, 5)) return;
    doc.text(line, margin + 9, ctx.yPos + i * 5);
  });
  ctx.yPos += lines.length * 5 + 1;
}

function addCheckbox(ctx: PDFContext, text: string, num?: number) {
  if (!checkPage(ctx, 7)) return;
  const { doc, pageWidth, margin } = ctx;
  doc.setFontSize(9);
  doc.rect(margin + 3, ctx.yPos - 3.5, 4, 4);
  const prefix = num !== undefined ? `${num}. ` : "";
  const lines = doc.splitTextToSize(`${prefix}${text}`, pageWidth - 2 * margin - 14);
  lines.forEach((line: string, i: number) => {
    if (!checkPage(ctx, 5)) return;
    doc.text(line, margin + 10, ctx.yPos + i * 5);
  });
  ctx.yPos += lines.length * 5 + 2;
}

function addTableRow(ctx: PDFContext, cols: string[], widths: number[], isHeader: boolean = false) {
  if (!checkPage(ctx, 8)) return;
  const { doc, margin } = ctx;
  let x = margin;
  if (isHeader) {
    doc.setFillColor(...NAVY);
    doc.rect(margin, ctx.yPos - 4, widths.reduce((a, b) => a + b, 0), 7, "F");
    doc.setTextColor(...WHITE);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
  } else {
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...BODY_TEXT);
  }
  cols.forEach((col, i) => {
    const truncated = doc.splitTextToSize(col, widths[i] - 3)[0] || "";
    doc.text(truncated, x + 2, ctx.yPos);
    x += widths[i];
  });
  doc.setTextColor(...BODY_TEXT);
  ctx.yPos += 6;
}

function addQuote(ctx: PDFContext, text: string, author: string) {
  if (!checkPage(ctx, 20)) return;
  const { doc, pageWidth, margin } = ctx;
  const boxW = pageWidth - 2 * margin;
  doc.setFillColor(255, 250, 240);
  doc.setDrawColor(...GOLD);
  doc.rect(margin, ctx.yPos - 3, boxW, 20, "FD");
  doc.setFillColor(...GOLD);
  doc.rect(margin, ctx.yPos - 3, 3, 20, "F");
  doc.setFontSize(9);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(...DARK_TEXT);
  const lines = doc.splitTextToSize(`"${text}"`, boxW - 14);
  let ly = ctx.yPos + 2;
  lines.forEach((line: string) => {
    doc.text(line, margin + 8, ly);
    ly += 5;
  });
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...MED_GRAY);
  doc.text(`- ${author}`, margin + 8, ly + 1);
  doc.setTextColor(...BODY_TEXT);
  doc.setDrawColor(0, 0, 0);
  ctx.yPos += Math.max(22, (lines.length + 1) * 5 + 8);
}

function addInputField(ctx: PDFContext, label: string, width?: number) {
  if (!checkPage(ctx, 10)) return;
  const { doc, margin } = ctx;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(label, margin + 3, ctx.yPos);
  const fw = width || 80;
  doc.setDrawColor(...MED_GRAY);
  doc.line(margin + 3, ctx.yPos + 2, margin + 3 + fw, ctx.yPos + 2);
  doc.setDrawColor(0, 0, 0);
  ctx.yPos += 8;
}

function generateLeaseRedFlagChecklist(isPreview: boolean): Buffer {
  const ctx = createContext(isPreview);

  addCoverPage(ctx, "Lease Red Flag Checklist", "Larry Larsen's 50 Traps to Avoid\nFrom Appendix I of The Laundromat Doctrine", "14 Pages");

  addTOCPage(ctx, [
    "Critical Red Flags (Walk Away)",
    "Serious Red Flags (Negotiate Hard)",
    "Moderate Red Flags (Get in Writing)",
    "Financial Red Flags (Calculate True Cost)",
    "Operational Red Flags (Limit Your Risk)",
    "Lease Essentials: Non-Negotiable Terms",
    "Occupancy Cost Calculator",
    "Assignment & Exit Provisions",
    "Negotiation Scripts & Tactics",
    "Larry's Lease Evaluation Scorecard",
    "Red Flag Response Action Plan",
    "Professional Resources",
  ]);

  if (!shouldContinue(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "CRITICAL RED FLAGS - Walk Away");
  addText(ctx, "These 10 issues are deal-breakers. If any of these exist and the landlord won't negotiate, walk away immediately.");

  const criticalFlags = [
    "No assignment clause or landlord sole discretion",
    "Initial term under 5 years with no options",
    "No exclusivity clause",
    "Demolition clause without compensation",
    "Relocation clause at landlord's discretion",
    "Percentage rent based on gross sales",
    "Uncapped CAM charges",
    "Tenant responsible for roof and structure",
    "No right to sublease",
    "Continuous operation requirement with penalty",
  ];
  criticalFlags.forEach((f, i) => addCheckbox(ctx, f, i + 1));
  ctx.yPos += 3;

  addQuote(ctx, "If the landlord won't give you assignment rights, you're building a business you can never sell. Walk away.", "Larry Larsen");

  if (!shouldContinue(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));
  if (!checkPage(ctx, 30)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "SERIOUS RED FLAGS - Negotiate Hard");
  const seriousFlags = [
    "Personal guarantee without burn-off",
    "Tenant responsible for HVAC replacement",
    "Restricted operating hours",
    "Required use of landlord's contractors",
    "No signage rights or restricted signage",
    "Immediate termination for minor defaults",
    "No grace period for rent payment",
    "Landlord can change common area configuration",
    "Radius restriction on other locations",
    "Gross sales reporting requirements",
  ];
  seriousFlags.forEach((f, i) => addCheckbox(ctx, f, i + 11));

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "MODERATE RED FLAGS - Get in Writing");
  const moderateFlags = [
    "Ambiguous definitions of 'premises'",
    "Unclear responsibility for parking lot maintenance",
    "Vague CAM expense definitions",
    "No cap on property tax pass-throughs",
    "Insurance requirements beyond standard",
    "Environmental liability without baseline report",
    "Tenant responsible for all repairs without threshold",
    "No option to cure violations",
    "Landlord can restrict customer traffic",
    "No early termination provision for serious issues",
  ];
  moderateFlags.forEach((f, i) => addCheckbox(ctx, f, i + 21));

  if (!checkPage(ctx, 30)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "FINANCIAL RED FLAGS - Calculate True Cost");
  const financialFlags = [
    "High annual rent escalations (>5%)",
    "Triple-net without clear expense caps",
    "Hidden administrative fees in CAM",
    "Tenant pays landlord's legal fees for lease matters",
    "Security deposit exceeds 2 months rent",
    "First month rent due at signing (not at opening)",
    "Rent during build-out period",
    "No free rent for tenant improvements",
    "No TI allowance",
    "Late fees exceed 5% of rent",
  ];
  financialFlags.forEach((f, i) => addCheckbox(ctx, f, i + 31));

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "OPERATIONAL RED FLAGS - Limit Your Risk");
  const operationalFlags = [
    "Landlord approval for all vendors",
    "Required operating hours that don't match market",
    "Noise restrictions that affect dryers",
    "Water usage restrictions",
    "Venting restrictions for dryers",
    "Limitation on machine quantity",
    "No exterior access for venting",
    "Prohibition on chemical storage",
    "Required liability limits beyond reasonable",
    "Mandatory participation in center promotions",
  ];
  operationalFlags.forEach((f, i) => addCheckbox(ctx, f, i + 41));

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "LEASE ESSENTIALS: Non-Negotiable Terms");
  const tw = [50, 35, 85];
  addTableRow(ctx, ["Term", "Minimum", "Why It Matters"], tw, true);
  addTableRow(ctx, ["Initial term", "10 years", "Gives you time to recoup investment"], tw);
  addTableRow(ctx, ["Renewal options", "2 x 5-year", "Protects future value"], tw);
  addTableRow(ctx, ["Exclusivity clause", "Yes", "No competing laundromat in center"], tw);
  addTableRow(ctx, ["Assignment rights", "Yes", "Ability to sell the business"], tw);
  addTableRow(ctx, ["Sublease rights", "Yes", "Flexibility and protection"], tw);
  addTableRow(ctx, ["Rent escalation cap", "3% annual", "Predictable costs"], tw);
  addTableRow(ctx, ["TI allowance", "Negotiate", "Offset buildout costs"], tw);

  ctx.yPos += 5;
  sectionHeader(ctx, "OCCUPANCY COST CALCULATOR");
  addText(ctx, "Calculate True Occupancy Cost: Base Rent + CAM + Taxes + Insurance + Required Maintenance = True Cost");
  addInputField(ctx, "Base Monthly Rent: $");
  addInputField(ctx, "CAM Charges: $");
  addInputField(ctx, "Property Tax Pass-Through: $");
  addInputField(ctx, "Insurance Requirements: $");
  addInputField(ctx, "Required Maintenance: $");
  addInputField(ctx, "TOTAL Monthly Occupancy: $");
  addInputField(ctx, "Annual Projected Revenue: $");
  addText(ctx, "Occupancy Ratio = Total Annual Occupancy / Annual Revenue (Target: Under 25%)");
  addInputField(ctx, "Your Occupancy Ratio: ____%");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "NEGOTIATION SCRIPTS");
  subHeader(ctx, "Script 1: Requesting Assignment Rights");
  addText(ctx, "\"I'm investing significant capital into this location. For me to justify that investment, I need to know I can sell the business in the future. Assignment rights with reasonable landlord approval are standard in commercial laundry leases. I'm happy to agree that any assignee must meet reasonable financial qualifications.\"");
  ctx.yPos += 3;
  subHeader(ctx, "Script 2: Negotiating Exclusivity");
  addText(ctx, "\"An exclusivity clause is essential for my business model. I'll be investing $X in equipment that can't be moved. Having a competing laundromat in the same center would undermine both of our interests - it would reduce my revenue and your rental income stability.\"");
  ctx.yPos += 3;
  subHeader(ctx, "Script 3: Addressing CAM Caps");
  addText(ctx, "\"I understand CAM charges cover common area maintenance, but I need predictability in my expenses. I'd like to cap annual CAM increases at 5% over the prior year to ensure I can plan my business finances accurately.\"");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "LARRY'S LEASE EVALUATION SCORECARD");
  const sw = [70, 25, 25, 50];
  addTableRow(ctx, ["Factor", "Score (1-10)", "Weight", "Notes"], sw, true);
  addTableRow(ctx, ["Term length", "___", "3x", ""], sw);
  addTableRow(ctx, ["Renewal options", "___", "3x", ""], sw);
  addTableRow(ctx, ["Rent rate vs. market", "___", "2x", ""], sw);
  addTableRow(ctx, ["Escalation terms", "___", "2x", ""], sw);
  addTableRow(ctx, ["Assignment rights", "___", "3x", ""], sw);
  addTableRow(ctx, ["Exclusivity clause", "___", "3x", ""], sw);
  addTableRow(ctx, ["CAM structure", "___", "2x", ""], sw);
  addTableRow(ctx, ["TI allowance", "___", "1x", ""], sw);
  addTableRow(ctx, ["Landlord flexibility", "___", "1x", ""], sw);
  addTableRow(ctx, ["Overall lease quality", "___", "2x", ""], sw);
  ctx.yPos += 3;
  addText(ctx, "Scoring: 180+ = Excellent lease | 140-179 = Acceptable | 100-139 = Negotiate hard | Below 100 = Walk away");

  addFooter(ctx);
  if (ctx.isPreview) addPreviewWatermark(ctx);
  return Buffer.from(ctx.doc.output("arraybuffer"));
}

function generateOperationsChecklist(isPreview: boolean): Buffer {
  const ctx = createContext(isPreview);

  addCoverPage(ctx, "Operations Checklist Bundle", "Daily, Weekly & Monthly Checklists with KPI Tracking\nFrom Chapters 10 & 13 of The Laundromat Doctrine", "18 Pages");

  addTOCPage(ctx, [
    "Daily Opening Checklist (8 Items)",
    "Daily Closing Checklist (8 Items)",
    "Weekly Maintenance Tasks",
    "Monthly Review & Deep Clean",
    "Quarterly Equipment Inspection",
    "Efficiency Metrics Dashboard",
    "Utility Cost Control Strategies",
    "Staff Assignment & Accountability",
    "Machine Maintenance Log",
    "Operations Dashboard Workbook",
    "KPI Tracking Formulas",
    "Emergency Procedures",
    "Vendor Contact Sheet",
    "Monthly P&L Tracker",
  ]);

  if (!shouldContinue(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "DAILY OPENING CHECKLIST (30 Minutes)");
  const openingTasks = [
    ["Unlock and lights on", "2 min"],
    ["Test all changers/payment systems", "3 min"],
    ["Verify all machines operational", "5 min"],
    ["Restock soap/vend items", "5 min"],
    ["Restroom check and clean", "5 min"],
    ["Sweep main aisles", "5 min"],
    ["Turn on music/TV/Wi-Fi", "1 min"],
    ["Log opening time and notes", "4 min"],
  ];
  const otw = [25, 95, 20, 30];
  addTableRow(ctx, ["#", "Task", "Time", "Initial"], otw, true);
  openingTasks.forEach(([task, time], i) => {
    addTableRow(ctx, [`${i + 1}`, task, time, "____"], otw);
  });
  addInputField(ctx, "Opening Notes:");
  addInputField(ctx, "Date: ________  Staff: ________");

  ctx.yPos += 5;
  sectionHeader(ctx, "DAILY CLOSING CHECKLIST (45 Minutes)");
  const closingTasks = [
    ["Final walk-through (check for items left)", "5 min"],
    ["Empty trash and clean restrooms", "10 min"],
    ["Wipe down all folding tables", "5 min"],
    ["Sweep and mop floors", "10 min"],
    ["Check all machines off/locked", "5 min"],
    ["Count cash and complete deposit", "5 min"],
    ["Lock up and arm security", "3 min"],
    ["Log closing time and notes", "2 min"],
  ];
  addTableRow(ctx, ["#", "Task", "Time", "Initial"], otw, true);
  closingTasks.forEach(([task, time], i) => {
    addTableRow(ctx, [`${i + 1}`, task, time, "____"], otw);
  });

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "WEEKLY MAINTENANCE TASKS");
  const weeklyTasks = [
    "Check drain screens on all washers",
    "Inspect hoses and connections",
    "Clean lint traps thoroughly",
    "Check outlet/plug condition",
    "Test emergency lighting",
    "Inspect soap dispensers",
    "Clean change machine coin paths",
    "Check security camera functionality",
  ];
  weeklyTasks.forEach((t, i) => addCheckbox(ctx, t, i + 1));

  ctx.yPos += 5;
  sectionHeader(ctx, "MONTHLY REVIEW & DEEP CLEAN");
  const monthlyTasks = [
    "Professional dryer vent cleaning",
    "Deep clean all machines (interior/exterior)",
    "Inspect belts on all machines",
    "Clean behind and under all machines",
    "Full electrical cord inspection",
    "HVAC filter replacement",
    "Review maintenance expense vs. budget",
    "Update machine maintenance logs",
  ];
  monthlyTasks.forEach((t, i) => addCheckbox(ctx, t, i + 1));

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "EFFICIENCY METRICS DASHBOARD");
  addText(ctx, "Track these metrics weekly to maintain optimal operations:");
  const mw = [50, 30, 90];
  addTableRow(ctx, ["Metric", "Target", "How to Calculate"], mw, true);
  addTableRow(ctx, ["Turns Per Day (TPD)", "4-6 min", "Total cycles / machines / days"], mw);
  addTableRow(ctx, ["Revenue Per Machine", "$200-400/mo", "Total revenue / machine count"], mw);
  addTableRow(ctx, ["Utility Cost Ratio", "Under 20%", "Utility cost / revenue"], mw);
  addTableRow(ctx, ["Downtime Hours", "Under 2%", "Hours down / hours open"], mw);
  addTableRow(ctx, ["Collection Efficiency", "98%+", "Actual collected / expected"], mw);

  ctx.yPos += 5;
  sectionHeader(ctx, "OPERATIONS DASHBOARD - Weekly Tracking");
  const dw = [35, 27, 27, 27, 27, 27];
  addTableRow(ctx, ["Metric", "Week 1", "Week 2", "Week 3", "Week 4", "Monthly"], dw, true);
  addTableRow(ctx, ["Total Revenue", "$____", "$____", "$____", "$____", "$____"], dw);
  addTableRow(ctx, ["Washer TPD", "____", "____", "____", "____", "____"], dw);
  addTableRow(ctx, ["Dryer TPD", "____", "____", "____", "____", "____"], dw);
  addTableRow(ctx, ["Machines Down", "____", "____", "____", "____", "____"], dw);
  addTableRow(ctx, ["Repair Costs", "$____", "$____", "$____", "$____", "$____"], dw);
  addTableRow(ctx, ["Utility Costs", "$____", "$____", "$____", "$____", "$____"], dw);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "UTILITY COST CONTROL STRATEGIES");
  subHeader(ctx, "Water & Sewer (Biggest Cost)");
  const uw = [80, 90];
  addTableRow(ctx, ["Strategy", "Savings Potential"], uw, true);
  addTableRow(ctx, ["Install water softener", "40% machine life extension"], uw);
  addTableRow(ctx, ["Monthly leak checks", "10% loss prevention"], uw);
  addTableRow(ctx, ["Water reclaim system", "30-50% water reduction"], uw);
  addTableRow(ctx, ["High-efficiency machines", "20-30% per cycle"], uw);

  ctx.yPos += 3;
  subHeader(ctx, "Gas (Second Largest)");
  addTableRow(ctx, ["Strategy", "Savings Potential"], uw, true);
  addTableRow(ctx, ["Clean dryer vents monthly", "30% efficiency gain"], uw);
  addTableRow(ctx, ["Monitor pilot lights", "Eliminate continuous burn"], uw);
  addTableRow(ctx, ["High-efficiency dryers", "15-25% per cycle"], uw);
  addTableRow(ctx, ["Proper BTU sizing", "Avoid over/under heating"], uw);

  ctx.yPos += 3;
  subHeader(ctx, "Electric");
  addTableRow(ctx, ["Strategy", "Savings Potential"], uw, true);
  addTableRow(ctx, ["LED lighting", "60% reduction"], uw);
  addTableRow(ctx, ["Timer controls on HVAC", "20-30% reduction"], uw);
  addTableRow(ctx, ["Power factor correction", "Lower commercial rates"], uw);
  addTableRow(ctx, ["Smart power strips", "Eliminate phantom loads"], uw);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "PER-MACHINE MAINTENANCE LOG");
  addText(ctx, "Create one of these for EVERY machine in your store:");
  addInputField(ctx, "Machine Type: ________  Brand/Model: ________");
  addInputField(ctx, "Serial Number: ________  Install Date: ________");
  addInputField(ctx, "Location in Store: ________");
  ctx.yPos += 3;
  const mlw = [30, 40, 50, 25, 25];
  addTableRow(ctx, ["Date", "Issue", "Action Taken", "Cost", "By"], mlw, true);
  for (let i = 0; i < 8; i++) {
    addTableRow(ctx, ["______", "__________", "____________", "$____", "____"], mlw);
  }

  ctx.yPos += 5;
  addText(ctx, "Essential Metrics to Track Per Machine:");
  const pmw = [60, 110];
  addTableRow(ctx, ["Metric", "Why It Matters"], pmw, true);
  addTableRow(ctx, ["Downtime hours/month", "Identifies problem machines"], pmw);
  addTableRow(ctx, ["Repair cost/year", "Replacement decision trigger"], pmw);
  addTableRow(ctx, ["Turns per day", "Revenue contribution"], pmw);
  addTableRow(ctx, ["Revenue per month", "ROI calculation"], pmw);
  addTableRow(ctx, ["Age and serial number", "Warranty and depreciation"], pmw);

  addQuote(ctx, "Every hour of downtime is lost revenue. Every leaky drain valve is money literally going down the drain.", "Nick Kremers");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "MONTHLY P&L TRACKER");
  const pw = [85, 85];
  addTableRow(ctx, ["Revenue Source", "Amount"], pw, true);
  addTableRow(ctx, ["Self-service washers", "$________"], pw);
  addTableRow(ctx, ["Self-service dryers", "$________"], pw);
  addTableRow(ctx, ["Wash-dry-fold", "$________"], pw);
  addTableRow(ctx, ["Vending/other", "$________"], pw);
  addTableRow(ctx, ["TOTAL REVENUE", "$________"], pw);
  ctx.yPos += 3;
  addTableRow(ctx, ["Expense Category", "Amount"], pw, true);
  addTableRow(ctx, ["Rent", "$________"], pw);
  addTableRow(ctx, ["Utilities", "$________"], pw);
  addTableRow(ctx, ["Labor", "$________"], pw);
  addTableRow(ctx, ["Maintenance/Repairs", "$________"], pw);
  addTableRow(ctx, ["Insurance", "$________"], pw);
  addTableRow(ctx, ["Supplies", "$________"], pw);
  addTableRow(ctx, ["Marketing", "$________"], pw);
  addTableRow(ctx, ["Other", "$________"], pw);
  addTableRow(ctx, ["TOTAL EXPENSES", "$________"], pw);
  ctx.yPos += 2;
  addTableRow(ctx, ["NET PROFIT", "$________"], pw, true);

  ctx.yPos += 5;
  addText(ctx, "Monthly Review Questions:");
  addInputField(ctx, "Which machines had the most downtime?");
  addInputField(ctx, "What was the biggest repair expense?");
  addInputField(ctx, "Is utility cost ratio under 20%? [ ] Yes [ ] No");
  addInputField(ctx, "What needs attention next month?");

  addFooter(ctx);
  if (ctx.isPreview) addPreviewWatermark(ctx);
  return Buffer.from(ctx.doc.output("arraybuffer"));
}

function generateDueDiligenceVerifier(isPreview: boolean): Buffer {
  const ctx = createContext(isPreview);

  addCoverPage(ctx, "Due Diligence Master Checklist", "The Larry Larsen Method: 37+ Items Across 4 Categories\nFrom Appendix C of The Laundromat Doctrine", "12 Pages");

  addTOCPage(ctx, [
    "Physical Inspection (10 Items)",
    "Financial Verification (10 Items)",
    "Lease Review (10 Items)",
    "Competition Analysis (7 Items)",
    "GO / NO-GO Decision Framework",
    "Water Bill Analysis Tutorial",
    "Due Diligence Timeline (4-6 Weeks)",
    "Red Flag Summary Sheet",
    "Deal Evaluation Scorecard",
    "Professional Contacts Worksheet",
  ]);

  if (!shouldContinue(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  addQuote(ctx, "The difference between operators who thrive and ones who barely survive isn't luck. It's preparation.", "Larry Larsen");

  sectionHeader(ctx, "PHYSICAL INSPECTION (Visit #1)");
  const piItems = [
    "Count all machines (washers/dryers)",
    "Test 5 random machines",
    "Check all payment systems work",
    "Inspect flooring condition",
    "Test all lighting",
    "Check restroom condition",
    "Verify HVAC operation",
    "Photograph exterior signage",
    "Count parking spaces",
    "Note hours of nearby businesses",
  ];
  const cw = [15, 105, 20, 30];
  addTableRow(ctx, ["#", "Item", "Status", "Notes"], cw, true);
  piItems.forEach((item, i) => {
    addTableRow(ctx, [`${i + 1}`, item, "[ ]", "________"], cw);
  });

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "FINANCIAL VERIFICATION");
  const fvItems = [
    "Request 3 years tax returns",
    "Request 24 months P&L",
    "Request 12 months bank statements",
    "Request 12 months utility bills",
    "Verify water usage against revenue",
    "Cross-check collections vs. deposits",
    "Verify all equipment ownership",
    "Check for equipment liens",
    "Review maintenance expense history",
    "Calculate true EBITDA",
  ];
  addTableRow(ctx, ["#", "Item", "Status", "Notes"], cw, true);
  fvItems.forEach((item, i) => {
    addTableRow(ctx, [`${i + 1}`, item, "[ ]", "________"], cw);
  });

  ctx.yPos += 5;
  sectionHeader(ctx, "LEASE REVIEW");
  const lrItems = [
    "Confirm lease term remaining",
    "Identify all renewal options",
    "Calculate true occupancy cost",
    "Verify exclusivity clause exists",
    "Confirm assignment rights",
    "Identify any restrictions",
    "Review CAM charges",
    "Check rent escalation terms",
    "Review personal guarantee requirements",
    "Verify landlord contact info",
  ];
  addTableRow(ctx, ["#", "Item", "Status", "Notes"], cw, true);
  lrItems.forEach((item, i) => {
    addTableRow(ctx, [`${i + 1}`, item, "[ ]", "________"], cw);
  });

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "COMPETITION ANALYSIS");
  const caItems = [
    "Visit all competitors within 2 miles",
    "Note their pricing",
    "Assess their equipment age/quality",
    "Check their hours vs. yours",
    "Read their Google reviews",
    "Identify their unique features",
    "Assess their customer volume",
  ];
  addTableRow(ctx, ["#", "Item", "Status", "Notes"], cw, true);
  caItems.forEach((item, i) => {
    addTableRow(ctx, [`${i + 1}`, item, "[ ]", "________"], cw);
  });

  ctx.yPos += 8;
  sectionHeader(ctx, "GO / NO-GO DECISION FRAMEWORK");
  addText(ctx, "Walk away if ANY of these are true:");
  addBullet(ctx, "Water bills don't match claimed revenue (variance > 20%)");
  addBullet(ctx, "Rent exceeds 25% of projected revenue");
  addBullet(ctx, "Lease has less than 5 years remaining with no options");
  addBullet(ctx, "Seller refuses to provide tax returns or bank statements");
  addBullet(ctx, "3+ direct competitors within 1 mile");
  addBullet(ctx, "Declining revenue trend over 12+ months");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "WATER BILL ANALYSIS (Larry Larsen Method)");
  addText(ctx, "Water bills are the closest thing to an impartial witness of actual usage.");
  subHeader(ctx, "The Basic Calculation");
  addText(ctx, "Step 1: Get 12 months of water bills");
  addText(ctx, "Step 2: Calculate average gallons per month");
  addText(ctx, "Step 3: Estimate cycles (average washer uses 15-25 gallons; use 20 as conservative)");
  addText(ctx, "Step 4: (Monthly gallons / 20) x average vend price = estimated washer revenue");
  addText(ctx, "Step 5: Add 30-40% for dryer revenue");
  addText(ctx, "Step 6: Compare to seller's claimed revenue");
  ctx.yPos += 3;
  const ww = [30, 35, 40, 40, 25];
  addTableRow(ctx, ["Month", "Gallons", "Est. Cycles", "Est. Revenue", "Match?"], ww, true);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  months.forEach(m => {
    addTableRow(ctx, [m, "______", "______", "$______", "[ ]"], ww);
  });

  addText(ctx, "If seller claims revenue significantly higher than water analysis suggests - you have a problem. Trust the water.");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "DEAL EVALUATION SCORECARD");
  const sw2 = [60, 25, 30, 55];
  addTableRow(ctx, ["Factor", "Score (1-10)", "Weight", "Notes"], sw2, true);
  addTableRow(ctx, ["Location quality", "___", "3x", ""], sw2);
  addTableRow(ctx, ["Lease terms", "___", "3x", ""], sw2);
  addTableRow(ctx, ["Equipment condition", "___", "2x", ""], sw2);
  addTableRow(ctx, ["Financial verification", "___", "3x", ""], sw2);
  addTableRow(ctx, ["Competition level", "___", "2x", ""], sw2);
  addTableRow(ctx, ["Growth potential", "___", "2x", ""], sw2);
  addTableRow(ctx, ["Asking price fairness", "___", "3x", ""], sw2);
  addTableRow(ctx, ["Seller motivation", "___", "1x", ""], sw2);
  addTableRow(ctx, ["Your gut feeling", "___", "1x", ""], sw2);

  ctx.yPos += 5;
  addText(ctx, "Total Score: ___/200  |  170+: Strong buy  |  130-169: Negotiate  |  Below 130: Walk away");

  addQuote(ctx, "Trust the numbers, not the seller's story. If the seller resists verification, walk away.", "Larry Larsen");

  addFooter(ctx);
  if (ctx.isPreview) addPreviewWatermark(ctx);
  return Buffer.from(ctx.doc.output("arraybuffer"));
}

function generateEmployeeHandbook(isPreview: boolean): Buffer {
  const ctx = createContext(isPreview);

  addCoverPage(ctx, "Employee Handbook Template", "Staffing Systems, Policies & Training Checklists\nFrom Chapter 13 of The Laundromat Doctrine", "22 Pages");

  addTOCPage(ctx, [
    "Welcome & Company Overview",
    "Staffing Ratios & Structure",
    "Attendant Responsibilities",
    "Opening Procedures",
    "Closing Procedures",
    "Cash Handling Policies",
    "Theft Prevention Strategies",
    "Customer Service Standards",
    "Safety Protocols",
    "Emergency Procedures",
    "Compensation & Benefits",
    "Performance Reviews",
    "Disciplinary Process",
    "Training Checklists",
    "Employee Acknowledgment Form",
  ]);

  if (!shouldContinue(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "WELCOME & COMPANY OVERVIEW");
  addInputField(ctx, "Company Name:");
  addInputField(ctx, "Store Location(s):");
  addInputField(ctx, "Owner/Manager:");
  addInputField(ctx, "Emergency Contact:");
  addText(ctx, "Our mission is to provide a clean, safe, and reliable laundry experience for our community. Every team member plays a critical role in delivering on this promise.");

  addQuote(ctx, "You can't automate people - but you can build systems that keep them accountable.", "Nick Kremers");

  ctx.yPos += 3;
  sectionHeader(ctx, "STAFFING RATIOS & STRUCTURE");
  const srw = [50, 35, 35, 50];
  addTableRow(ctx, ["Store Size", "Peak Hours", "Off-Peak", "Recommendation"], srw, true);
  addTableRow(ctx, ["Under 1,500 sq ft", "1 attendant", "0 (cameras)", "Part-time cleaner"], srw);
  addTableRow(ctx, ["1,500-2,500 sq ft", "1 attendant", "1 attendant", "Full coverage"], srw);
  addTableRow(ctx, ["2,500+ sq ft", "2 attendants", "1 attendant", "Manager + staff"], srw);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "ATTENDANT RESPONSIBILITIES");
  const arw = [40, 130];
  addTableRow(ctx, ["Category", "Tasks"], arw, true);
  addTableRow(ctx, ["Cleaning", "Floors, tables, restrooms, machines"], arw);
  addTableRow(ctx, ["Restocking", "Soap, vending, supplies, change"], arw);
  addTableRow(ctx, ["Customer Service", "Greeting, machine help, complaints"], arw);
  addTableRow(ctx, ["Security", "Monitoring cameras, incident response"], arw);
  addTableRow(ctx, ["Reporting", "Cash counts, machine issues, daily log"], arw);

  ctx.yPos += 5;
  sectionHeader(ctx, "OPENING PROCEDURES (30 Minutes)");
  const openTasks = [
    "Unlock doors and turn on all lights",
    "Test all change machines and payment systems",
    "Walk the floor - verify all machines operational",
    "Restock soap dispensers and vending items",
    "Clean and inspect restrooms",
    "Sweep main aisles and entrance",
    "Turn on music/TV/entertainment",
    "Log opening time, weather, and any issues",
  ];
  openTasks.forEach((t, i) => addCheckbox(ctx, t, i + 1));

  ctx.yPos += 3;
  sectionHeader(ctx, "CLOSING PROCEDURES (45 Minutes)");
  const closeTasks = [
    "Final walk-through for left items",
    "Empty all trash cans and clean restrooms",
    "Wipe down all folding tables and surfaces",
    "Sweep and mop all floors",
    "Verify all machines are off/locked",
    "Count cash and prepare deposit slip",
    "Lock doors and arm security system",
    "Log closing time and any notes/issues",
  ];
  closeTasks.forEach((t, i) => addCheckbox(ctx, t, i + 1));

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "CASH HANDLING POLICIES");
  addText(ctx, "All cash handling must follow dual-control procedures:");
  addBullet(ctx, "Two people present for all cash counting whenever possible");
  addBullet(ctx, "Camera coverage of all cash handling areas at all times");
  addBullet(ctx, "Daily reconciliation of all collections vs. expected revenue");
  addBullet(ctx, "Deposits made within 24 hours - never keep excess cash on site");
  addBullet(ctx, "All discrepancies documented and reported immediately");
  addBullet(ctx, "Safe access limited to authorized personnel only");

  ctx.yPos += 5;
  sectionHeader(ctx, "THEFT PREVENTION STRATEGIES");
  const tpw = [55, 65, 50];
  addTableRow(ctx, ["Strategy", "Implementation", "Effectiveness"], tpw, true);
  addTableRow(ctx, ["Dual control", "Two people for cash counting", "High"], tpw);
  addTableRow(ctx, ["Random audits", "Unannounced cash counts", "High"], tpw);
  addTableRow(ctx, ["Camera coverage", "All cash handling areas", "High"], tpw);
  addTableRow(ctx, ["Clear policies", "Written, signed, enforced", "Medium-High"], tpw);
  addTableRow(ctx, ["Background checks", "All employees", "Medium"], tpw);
  addTableRow(ctx, ["Incentive alignment", "Bonuses tied to revenue", "Medium"], tpw);

  ctx.yPos += 3;
  subHeader(ctx, "Red Flags to Watch");
  addBullet(ctx, "Cash discrepancies between collections");
  addBullet(ctx, "Missing maintenance records");
  addBullet(ctx, "Unusual patterns in machine down reports");
  addBullet(ctx, "Employees arriving early or staying late unnecessarily");
  addBullet(ctx, "Resistance to schedule changes");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "COMPENSATION STRUCTURES");
  const cpw = [40, 45, 85];
  addTableRow(ctx, ["Role", "Hourly Range", "Bonus Opportunities"], cpw, true);
  addTableRow(ctx, ["Cleaner", "$12-$15", "Attendance bonus"], cpw);
  addTableRow(ctx, ["Attendant", "$13-$17", "Review generation, upsells"], cpw);
  addTableRow(ctx, ["Shift Lead", "$16-$20", "Store performance"], cpw);
  addTableRow(ctx, ["Manager", "$40K-$55K salary", "Profit sharing"], cpw);

  ctx.yPos += 5;
  sectionHeader(ctx, "SAFETY PROTOCOLS");
  addBullet(ctx, "Wet floor signs must be placed immediately when floors are wet");
  addBullet(ctx, "Know the location of all fire extinguishers and how to use them");
  addBullet(ctx, "Know the location of gas and electrical shutoffs");
  addBullet(ctx, "Never attempt electrical or gas repairs - call a professional");
  addBullet(ctx, "Report any gas smell immediately and evacuate if needed");
  addBullet(ctx, "First aid kit location: ________");

  ctx.yPos += 5;
  sectionHeader(ctx, "NEW EMPLOYEE TRAINING CHECKLIST");
  const trainItems = [
    "Store tour and layout orientation",
    "Machine operation demonstration",
    "Payment system training",
    "Opening/closing procedure walkthrough",
    "Cash handling training",
    "Safety and emergency procedures",
    "Customer service expectations",
    "Cleaning standards demonstration",
    "Reporting and documentation review",
    "Shadow experienced employee (2 shifts)",
  ];
  trainItems.forEach((t, i) => addCheckbox(ctx, `${t}  Date: ____  Trainer: ____`, i + 1));

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "EMPLOYEE ACKNOWLEDGMENT FORM");
  addText(ctx, "I acknowledge that I have received and read the Employee Handbook. I understand the policies, procedures, and expectations outlined within. I agree to abide by these guidelines as a condition of my employment.");
  ctx.yPos += 10;
  addInputField(ctx, "Employee Name (Print): ________________________");
  addInputField(ctx, "Employee Signature: ________________________");
  addInputField(ctx, "Date: ________________________");
  addInputField(ctx, "Manager Signature: ________________________");

  addQuote(ctx, "Leadership is architecture. You don't micromanage bolts - you build blueprints that hold.", "Nick Kremers");

  addFooter(ctx);
  if (ctx.isPreview) addPreviewWatermark(ctx);
  return Buffer.from(ctx.doc.output("arraybuffer"));
}

function generateMaintenanceLog(isPreview: boolean): Buffer {
  const ctx = createContext(isPreview);

  addCoverPage(ctx, "Equipment Maintenance Log", "Machine Tracking, Service History & Utility Cost Control\nFrom Chapters 5, 10 & Appendix E of The Laundromat Doctrine", "14 Pages");

  addTOCPage(ctx, [
    "Equipment Inventory Sheet",
    "Maintenance Schedule (Daily/Weekly/Monthly/Quarterly)",
    "Per-Machine Service Log",
    "Utility Cost Tracking",
    "Equipment Specifications Reference",
    "Washer Specifications by Brand",
    "Dryer Specifications by Brand",
    "Utility Requirements Chart",
    "Replacement Decision Framework",
    "Vendor & Parts Contact Sheet",
    "Warranty Tracking Log",
  ]);

  if (!shouldContinue(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "EQUIPMENT INVENTORY SHEET");
  addText(ctx, "Complete this for your entire store. Update when equipment is added or replaced.");
  const eiw = [15, 35, 30, 30, 30, 30];
  addTableRow(ctx, ["#", "Type", "Brand/Model", "Serial #", "Install Date", "Location"], eiw, true);
  for (let i = 1; i <= 12; i++) {
    addTableRow(ctx, [`${i}`, "________", "________", "________", "________", "________"], eiw);
  }

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "MAINTENANCE SCHEDULE");
  const msw = [60, 35, 75];
  addTableRow(ctx, ["Task", "Frequency", "Time Required"], msw, true);
  addTableRow(ctx, ["Clean lint traps", "Daily", "15 min"], msw);
  addTableRow(ctx, ["Wipe machine exteriors", "Daily", "20 min"], msw);
  addTableRow(ctx, ["Check drain screens", "Weekly", "15 min"], msw);
  addTableRow(ctx, ["Inspect hoses/connections", "Weekly", "20 min"], msw);
  addTableRow(ctx, ["Clean dryer vents", "Monthly", "2 hours"], msw);
  addTableRow(ctx, ["Deep clean machines", "Monthly", "3 hours"], msw);
  addTableRow(ctx, ["Belt inspection", "Quarterly", "1 hour"], msw);
  addTableRow(ctx, ["Professional inspection", "Annually", "4 hours"], msw);

  ctx.yPos += 5;
  sectionHeader(ctx, "PER-MACHINE SERVICE LOG");
  addText(ctx, "Photocopy this page for each machine. Track like an aircraft mechanic.");
  addInputField(ctx, "Machine #: ____  Type: ____  Brand/Model: ____");
  addInputField(ctx, "Serial: ____  Install Date: ____  Warranty Exp: ____");
  const slw = [25, 35, 50, 25, 35];
  addTableRow(ctx, ["Date", "Issue", "Action Taken", "Cost", "Technician"], slw, true);
  for (let i = 0; i < 10; i++) {
    addTableRow(ctx, ["______", "________", "__________", "$____", "________"], slw);
  }

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "WASHER SPECIFICATIONS REFERENCE");
  const wsw = [30, 25, 22, 22, 22, 40];
  addTableRow(ctx, ["Brand", "Type", "Capacity", "Cycle", "Water", "Price"], wsw, true);
  addTableRow(ctx, ["Speed Queen", "Top Load", "20-25 lb", "26-30m", "22 gal", "$2,800-$3,500"], wsw);
  addTableRow(ctx, ["Speed Queen", "Front Load", "40-60 lb", "28-35m", "12 gal", "$5,500-$8,000"], wsw);
  addTableRow(ctx, ["Speed Queen", "Front Load", "80 lb", "35-45m", "16 gal", "$9,000-$12,000"], wsw);
  addTableRow(ctx, ["Dexter", "Top Load", "18-22 lb", "28-32m", "24 gal", "$2,200-$2,800"], wsw);
  addTableRow(ctx, ["Dexter", "Front Load", "40-60 lb", "30-38m", "14 gal", "$4,500-$6,500"], wsw);
  addTableRow(ctx, ["Dexter", "Front Load", "80 lb", "38-48m", "18 gal", "$8,000-$11,000"], wsw);
  addTableRow(ctx, ["Huebsch", "Front Load", "35-55 lb", "28-35m", "13 gal", "$4,800-$7,200"], wsw);
  addTableRow(ctx, ["Continental", "Front Load", "40-60 lb", "28-35m", "12 gal", "$5,000-$7,500"], wsw);
  addTableRow(ctx, ["Continental", "Front Load", "80-125 lb", "40-55m", "18 gal", "$12,000-$22,000"], wsw);
  addTableRow(ctx, ["Electrolux", "Front Load", "40-60 lb", "30-38m", "13 gal", "$5,500-$8,000"], wsw);

  ctx.yPos += 5;
  sectionHeader(ctx, "DRYER SPECIFICATIONS REFERENCE");
  const dsw = [30, 25, 25, 22, 25, 40];
  addTableRow(ctx, ["Brand", "Type", "Capacity", "Dry Time", "BTU", "Price"], dsw, true);
  addTableRow(ctx, ["Speed Queen", "Stack (2x)", "30 lb ea", "25-35m", "40K", "$3,200-$4,000"], dsw);
  addTableRow(ctx, ["Speed Queen", "Single", "45 lb", "30-40m", "75K", "$2,800-$3,500"], dsw);
  addTableRow(ctx, ["Speed Queen", "Single", "75 lb", "35-45m", "120K", "$4,500-$5,500"], dsw);
  addTableRow(ctx, ["Dexter", "Single", "50 lb", "32-42m", "80K", "$2,400-$3,200"], dsw);
  addTableRow(ctx, ["Dexter", "Stack (2x)", "30 lb ea", "28-38m", "45K", "$2,800-$3,600"], dsw);
  addTableRow(ctx, ["Huebsch", "Stack (2x)", "35 lb ea", "28-38m", "45K", "$3,000-$3,800"], dsw);
  addTableRow(ctx, ["Continental", "Single", "75 lb", "35-45m", "115K", "$4,200-$5,200"], dsw);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "UTILITY REQUIREMENTS BY EQUIPMENT");
  const urw = [45, 30, 25, 25, 20];
  addTableRow(ctx, ["Equipment", "Electric", "Gas", "Water", "Drain"], urw, true);
  addTableRow(ctx, ["Top-loader (20 lb)", "120V/15A", "N/A", "3/4\"", "2\""], urw);
  addTableRow(ctx, ["Front-loader (40 lb)", "208V/30A", "N/A", "3/4\"", "2\""], urw);
  addTableRow(ctx, ["Front-loader (80 lb)", "208V/50A", "N/A", "1\"", "3\""], urw);
  addTableRow(ctx, ["Gas dryer (30 lb)", "120V/15A", "3/4\"", "N/A", "N/A"], urw);
  addTableRow(ctx, ["Gas dryer (75 lb)", "208V/20A", "1\"", "N/A", "N/A"], urw);

  ctx.yPos += 5;
  sectionHeader(ctx, "REPLACEMENT DECISION FRAMEWORK");
  addText(ctx, "When annual repair cost exceeds these thresholds, consider replacement:");
  addBullet(ctx, "Annual repairs > 50% of replacement cost = Replace");
  addBullet(ctx, "Machine age > 15 years + increasing repairs = Replace");
  addBullet(ctx, "Downtime > 10% of operating hours = Replace");
  addBullet(ctx, "Revenue per turn declining vs. newer machines = Replace");
  addBullet(ctx, "Customer complaints about specific machine = Replace");

  ctx.yPos += 5;
  sectionHeader(ctx, "VENDOR & PARTS CONTACT SHEET");
  const vcw = [55, 55, 60];
  addTableRow(ctx, ["Vendor/Service", "Contact", "Phone/Email"], vcw, true);
  addTableRow(ctx, ["Equipment Distributor", "____________", "____________"], vcw);
  addTableRow(ctx, ["Plumber", "____________", "____________"], vcw);
  addTableRow(ctx, ["Electrician", "____________", "____________"], vcw);
  addTableRow(ctx, ["HVAC Tech", "____________", "____________"], vcw);
  addTableRow(ctx, ["Dryer Vent Cleaning", "____________", "____________"], vcw);
  addTableRow(ctx, ["Parts Supplier", "____________", "____________"], vcw);
  addTableRow(ctx, ["Insurance Agent", "____________", "____________"], vcw);

  addFooter(ctx);
  if (ctx.isPreview) addPreviewWatermark(ctx);
  return Buffer.from(ctx.doc.output("arraybuffer"));
}

function generateLOITemplate(isPreview: boolean): Buffer {
  const ctx = createContext(isPreview);

  addCoverPage(ctx, "Letter of Intent Template", "Professional LOI Format with Contingency Clauses\nFrom Chapter 17 & Appendix F of The Laundromat Doctrine", "8 Pages");

  addTOCPage(ctx, [
    "Letter of Intent (Standard Format)",
    "Deal Structure Options",
    "Contingency Clauses",
    "Due Diligence Period Terms",
    "Price Negotiation Guidance",
    "LOI Submission Checklist",
  ]);

  if (!shouldContinue(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "LETTER OF INTENT");
  addText(ctx, "[Date: _______________]");
  ctx.yPos += 2;
  addText(ctx, "To: [Seller Name]");
  addText(ctx, "From: [Buyer Name / Entity]");
  addText(ctx, "Re: Letter of Intent for Purchase of [Business Name]");
  addText(ctx, "Located at: [Address]");
  ctx.yPos += 3;

  addText(ctx, "Dear [Seller Name],");
  ctx.yPos += 2;
  addText(ctx, "This Letter of Intent (\"LOI\") sets forth the principal terms under which [Buyer Name/Entity] (\"Buyer\") proposes to acquire [Business Name] (\"Business\") currently operated at the above address. This LOI is non-binding except as specifically noted below.");

  ctx.yPos += 3;
  subHeader(ctx, "1. Purchase Price");
  addText(ctx, "The total purchase price shall be $____________, allocated as follows:");
  addInputField(ctx, "Equipment & Fixtures: $____________");
  addInputField(ctx, "Goodwill: $____________");
  addInputField(ctx, "Inventory/Supplies: $____________");
  addInputField(ctx, "Other (specify): $____________");

  subHeader(ctx, "2. Deal Structure");
  addCheckbox(ctx, "All Cash at Closing");
  addCheckbox(ctx, "Seller Financing (see terms below)");
  addCheckbox(ctx, "SBA Loan Financing");
  addCheckbox(ctx, "Combination (specify): ________________");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  subHeader(ctx, "3. Seller Financing Terms (if applicable)");
  addInputField(ctx, "Down Payment: $____________ (____% of purchase price)");
  addInputField(ctx, "Financed Amount: $____________");
  addInputField(ctx, "Interest Rate: ____%");
  addInputField(ctx, "Term: ____ months/years");
  addInputField(ctx, "Monthly Payment: $____________");
  addInputField(ctx, "Collateral: ________________");

  subHeader(ctx, "4. Contingencies");
  addText(ctx, "This offer is contingent upon:");
  addCheckbox(ctx, "Satisfactory due diligence review (see Section 5)");
  addCheckbox(ctx, "Satisfactory lease review and landlord approval of assignment");
  addCheckbox(ctx, "Buyer obtaining financing on acceptable terms");
  addCheckbox(ctx, "Physical inspection of all equipment");
  addCheckbox(ctx, "Review and verification of financial records (3 years tax returns, 24 months P&L, 12 months utilities)");
  addCheckbox(ctx, "Environmental inspection satisfactory");
  addCheckbox(ctx, "No material adverse changes prior to closing");

  subHeader(ctx, "5. Due Diligence Period");
  addText(ctx, "Buyer shall have ____ business days (recommended: 30-45) from execution of a Purchase Agreement to complete due diligence. During this period, Seller agrees to provide Buyer access to:");
  addBullet(ctx, "All financial records, tax returns, and bank statements");
  addBullet(ctx, "Complete lease and all amendments");
  addBullet(ctx, "Equipment inventory with age, condition, and service history");
  addBullet(ctx, "12 months of utility bills (water, gas, electric)");
  addBullet(ctx, "Insurance policies and claims history");
  addBullet(ctx, "All vendor contracts and service agreements");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  subHeader(ctx, "6. Closing");
  addInputField(ctx, "Estimated Closing Date: ________________");
  addText(ctx, "Closing shall occur within ____ days of satisfactory completion of all contingencies.");

  subHeader(ctx, "7. Deposits");
  addInputField(ctx, "Earnest Money Deposit: $____________");
  addText(ctx, "Deposit to be held in escrow by: ________________");
  addText(ctx, "Deposit is fully refundable during the due diligence period.");

  subHeader(ctx, "8. Non-Compete");
  addText(ctx, "Seller agrees not to operate, own, or manage a laundromat within ____ miles of the Business for a period of ____ years after closing.");

  subHeader(ctx, "9. Training & Transition");
  addText(ctx, "Seller agrees to provide ____ weeks of training and transition support at no additional cost.");

  ctx.yPos += 5;
  subHeader(ctx, "10. Binding Provisions");
  addText(ctx, "While this LOI is generally non-binding, the following provisions shall be binding: confidentiality, exclusivity period of ____ days, and governing law.");

  ctx.yPos += 10;
  addText(ctx, "BUYER:");
  addInputField(ctx, "Signature: ________________________");
  addInputField(ctx, "Name: ________________________");
  addInputField(ctx, "Date: ________________________");
  ctx.yPos += 5;
  addText(ctx, "SELLER:");
  addInputField(ctx, "Signature: ________________________");
  addInputField(ctx, "Name: ________________________");
  addInputField(ctx, "Date: ________________________");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "PRICE NEGOTIATION GUIDANCE");
  addText(ctx, "Typical Laundromat Valuation Multiples:");
  const pvw = [65, 40, 65];
  addTableRow(ctx, ["Store Quality", "Multiple", "Example ($100K EBITDA)"], pvw, true);
  addTableRow(ctx, ["Poor records, distressed", "1.5-2.5x EBITDA", "$150K-$250K"], pvw);
  addTableRow(ctx, ["Average, well-documented", "2.5-4x EBITDA", "$250K-$400K"], pvw);
  addTableRow(ctx, ["Premium, modern equip.", "4-6x EBITDA", "$400K-$600K"], pvw);

  ctx.yPos += 5;
  subHeader(ctx, "Value Adjustments");
  addBullet(ctx, "Long lease with options: +20%");
  addBullet(ctx, "Under-market rent: +15%");
  addBullet(ctx, "New equipment (<3 years): +25%");
  addBullet(ctx, "Wash-dry-fold operation: +30%");
  addBullet(ctx, "Short lease (<5 years): -25%");
  addBullet(ctx, "Old equipment (>15 years): -20%");
  addBullet(ctx, "Poor/no documentation: -20%");
  addBullet(ctx, "Declining revenue trend: -30%");

  addQuote(ctx, "If you can't explain your business model to a banker in one page, you don't have one.", "Nick Kremers");

  addFooter(ctx);
  if (ctx.isPreview) addPreviewWatermark(ctx);
  return Buffer.from(ctx.doc.output("arraybuffer"));
}

function generateFinancialPlan(isPreview: boolean): Buffer {
  const ctx = createContext(isPreview);

  addCoverPage(ctx, "Financial Plan Template", "Revenue Projections, Cash Flow & Break-Even Analysis\nFrom Chapters 2, 9, 15 & 17 of The Laundromat Doctrine", "16 Pages");

  addTOCPage(ctx, [
    "Revenue Projections",
    "Expense Breakdown Template",
    "Cash Flow Analysis (Monthly)",
    "Break-Even Calculator",
    "5-Year Pro Forma",
    "Funding Planner",
    "Debt Service Analysis",
    "KPI Dashboard",
    "Valuation Worksheet",
    "Financial Reality Check",
    "Key Financial Ratios",
    "Investor-Ready Summary",
  ]);

  if (!shouldContinue(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "REVENUE PROJECTIONS");
  addText(ctx, "Typical Laundromat Revenue Breakdown:");
  const rrw = [70, 40, 60];
  addTableRow(ctx, ["Source", "Percentage", "Your Projected Amount"], rrw, true);
  addTableRow(ctx, ["Self-service washers", "50-60%", "$____________"], rrw);
  addTableRow(ctx, ["Self-service dryers", "25-30%", "$____________"], rrw);
  addTableRow(ctx, ["Wash-dry-fold service", "10-20%", "$____________"], rrw);
  addTableRow(ctx, ["Vending/other", "2-5%", "$____________"], rrw);
  addTableRow(ctx, ["TOTAL ANNUAL REVENUE", "100%", "$____________"], rrw);

  ctx.yPos += 3;
  addText(ctx, "Industry Benchmarks:");
  const ibw = [55, 45, 70];
  addTableRow(ctx, ["Metric", "Range", "Notes"], ibw, true);
  addTableRow(ctx, ["Annual Revenue", "$100K-$500K", "Varies by size and location"], ibw);
  addTableRow(ctx, ["Net Margin", "25-40%", "Well-run stores hit 35%+"], ibw);
  addTableRow(ctx, ["Payback Period", "4-7 years", "Faster if you optimize"], ibw);
  addTableRow(ctx, ["Time to Breakeven", "18-36 months", "New builds take longer"], ibw);
  addTableRow(ctx, ["Active Management", "10-20 hrs/week", "Decreases with systems"], ibw);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "EXPENSE BREAKDOWN TEMPLATE");
  const ew = [60, 40, 70];
  addTableRow(ctx, ["Category", "% of Revenue", "Your Amount"], ew, true);
  addTableRow(ctx, ["Rent", "15-25%", "$____________"], ew);
  addTableRow(ctx, ["Utilities", "15-25%", "$____________"], ew);
  addTableRow(ctx, ["Labor", "5-15%", "$____________"], ew);
  addTableRow(ctx, ["Maintenance/Repairs", "5-10%", "$____________"], ew);
  addTableRow(ctx, ["Insurance", "2-4%", "$____________"], ew);
  addTableRow(ctx, ["Supplies", "2-4%", "$____________"], ew);
  addTableRow(ctx, ["Other (marketing, etc.)", "3-5%", "$____________"], ew);
  addTableRow(ctx, ["TOTAL EXPENSES", "60-75%", "$____________"], ew);
  addTableRow(ctx, ["NET PROFIT", "25-40%", "$____________"], ew);

  ctx.yPos += 5;
  sectionHeader(ctx, "BREAK-EVEN CALCULATOR");
  addInputField(ctx, "Total Monthly Fixed Costs: $____________");
  addInputField(ctx, "Average Revenue Per Wash Cycle: $____________");
  addInputField(ctx, "Average Variable Cost Per Cycle: $____________");
  addInputField(ctx, "Contribution Margin Per Cycle: $____________");
  addText(ctx, "Break-Even Cycles/Month = Fixed Costs / Contribution Margin Per Cycle");
  addInputField(ctx, "Break-Even Cycles: ____________");
  addInputField(ctx, "Break-Even Revenue: $____________/month");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "5-YEAR PRO FORMA");
  const pfw = [45, 28, 28, 28, 28, 28];
  addTableRow(ctx, ["", "Year 1", "Year 2", "Year 3", "Year 4", "Year 5"], pfw, true);
  addTableRow(ctx, ["Revenue", "$______", "$______", "$______", "$______", "$______"], pfw);
  addTableRow(ctx, ["COGS (20%)", "$______", "$______", "$______", "$______", "$______"], pfw);
  addTableRow(ctx, ["Labor (15%)", "$______", "$______", "$______", "$______", "$______"], pfw);
  addTableRow(ctx, ["Rent (22%)", "$______", "$______", "$______", "$______", "$______"], pfw);
  addTableRow(ctx, ["Utilities (12%)", "$______", "$______", "$______", "$______", "$______"], pfw);
  addTableRow(ctx, ["Other (8%)", "$______", "$______", "$______", "$______", "$______"], pfw);
  addTableRow(ctx, ["NOI (23%)", "$______", "$______", "$______", "$______", "$______"], pfw);
  addText(ctx, "Assumptions: 10% Year 1-2 growth, 8% Year 3-5, 3% annual rent escalation");

  ctx.yPos += 5;
  sectionHeader(ctx, "FUNDING PLANNER");
  addText(ctx, "Total Project Cost:");
  const fpw = [70, 100];
  addTableRow(ctx, ["Category", "Amount"], fpw, true);
  addTableRow(ctx, ["Business purchase price", "$____________"], fpw);
  addTableRow(ctx, ["Equipment (new/upgrade)", "$____________"], fpw);
  addTableRow(ctx, ["Tenant improvements", "$____________"], fpw);
  addTableRow(ctx, ["Working capital", "$____________"], fpw);
  addTableRow(ctx, ["Professional fees", "$____________"], fpw);
  addTableRow(ctx, ["Reserve fund", "$____________"], fpw);
  addTableRow(ctx, ["TOTAL", "$____________"], fpw);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "DEBT SERVICE ANALYSIS");
  const dsaw = [50, 35, 30, 30, 25];
  addTableRow(ctx, ["Loan Source", "Amount", "Rate", "Term", "Monthly"], dsaw, true);
  addTableRow(ctx, ["SBA 7(a)", "$______", "____%", "___yr", "$______"], dsaw);
  addTableRow(ctx, ["Equipment", "$______", "____%", "___yr", "$______"], dsaw);
  addTableRow(ctx, ["Seller financing", "$______", "____%", "___yr", "$______"], dsaw);
  addTableRow(ctx, ["Other", "$______", "____%", "___yr", "$______"], dsaw);
  addTableRow(ctx, ["TOTAL", "$______", "", "", "$______"], dsaw);
  ctx.yPos += 3;
  addText(ctx, "Debt Service Coverage Ratio = Net Operating Income / Total Debt Service");
  addInputField(ctx, "Your DSCR: ______ (Target: >1.25x, Red Flag: <1.0x)");

  ctx.yPos += 5;
  sectionHeader(ctx, "KEY FINANCIAL RATIOS");
  const krw = [55, 35, 40, 40];
  addTableRow(ctx, ["Ratio", "Target", "Red Flag", "Yours"], krw, true);
  addTableRow(ctx, ["Rent-to-Revenue", "<25%", ">30%", "____%"], krw);
  addTableRow(ctx, ["Labor-to-Revenue", "<18%", ">22%", "____%"], krw);
  addTableRow(ctx, ["Utility-to-Revenue", "<15%", ">18%", "____%"], krw);
  addTableRow(ctx, ["NOI Margin", ">20%", "<15%", "____%"], krw);
  addTableRow(ctx, ["Debt Service Coverage", ">1.25x", "<1.0x", "____x"], krw);

  addQuote(ctx, "This isn't passive income. It's systematized income.", "Nick Kremers");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "FINANCIAL REALITY CHECK");
  addText(ctx, "Answer honestly before proceeding:");
  addCheckbox(ctx, "Is the net profit enough to cover your loan payments?");
  addCheckbox(ctx, "Is there cushion for unexpected repairs ($5K-$15K)?");
  addCheckbox(ctx, "Can you survive 3 slow months without additional income?");
  addCheckbox(ctx, "Have you verified the seller's numbers with water bills?");
  addCheckbox(ctx, "Is your rent-to-revenue ratio under 25%?");
  addCheckbox(ctx, "Do you have a reserve fund of at least $20K-$50K?");
  addText(ctx, "If you answered 'No' to any question, reconsider the deal or adjust your projections.");

  addFooter(ctx);
  if (ctx.isPreview) addPreviewWatermark(ctx);
  return Buffer.from(ctx.doc.output("arraybuffer"));
}

function generateMarketingPlan(isPreview: boolean): Buffer {
  const ctx = createContext(isPreview);

  addCoverPage(ctx, "Marketing Plan Template", "Google Business Profile, Loyalty Programs & What Actually Works\nFrom Chapter 14 of The Laundromat Doctrine", "14 Pages");

  addTOCPage(ctx, [
    "Marketing Rules - The 6 Fundamentals",
    "Google Business Profile Optimization",
    "Proven Tactics (ROI Positive)",
    "What's a Waste of Money",
    "Loyalty Program Structure",
    "Wash Club Card Tiers",
    "Promotion Calendar (12 Months)",
    "Review Generation Strategy",
    "Local Partnership Playbook",
    "Social Media Quick Guide",
    "Marketing Budget Tracker",
    "Monthly Marketing Metrics",
  ]);

  if (!shouldContinue(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "THE 6 MARKETING RULES");
  const mrw = [45, 55, 70];
  addTableRow(ctx, ["Rule", "What It Means", "Action"], mrw, true);
  addTableRow(ctx, ["1. Google First", "90% find you via search", "Claim & optimize GMB"], mrw);
  addTableRow(ctx, ["2. Reviews Matter", "Every 5-star = free ads", "Ask every happy customer"], mrw);
  addTableRow(ctx, ["3. Local Wins", "Partner with apartments", "Door-knock relationships"], mrw);
  addTableRow(ctx, ["4. Authentic > Polished", "Real story beats stock", "Share your journey"], mrw);
  addTableRow(ctx, ["5. Loyalty Pays", "Reward repeat customers", "Implement rewards program"], mrw);
  addTableRow(ctx, ["6. Community Counts", "Be visible in neighborhood", "Sponsor local events"], mrw);

  addQuote(ctx, "Authenticity sells. Nobody cares about 'brand tone.' They care about clean clothes and fair prices.", "Nick Kremers");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "GOOGLE BUSINESS PROFILE OPTIMIZATION");
  const gw = [40, 75, 55];
  addTableRow(ctx, ["Element", "Action", "Impact"], gw, true);
  addTableRow(ctx, ["Photos", "Upload 10+ high-quality images", "35% more clicks"], gw);
  addTableRow(ctx, ["Hours", "Accurate and up-to-date", "Customer trust"], gw);
  addTableRow(ctx, ["Services", "List all offerings", "Search visibility"], gw);
  addTableRow(ctx, ["Posts", "Weekly updates", "Algorithm boost"], gw);
  addTableRow(ctx, ["Reviews", "Respond to all", "Engagement signal"], gw);
  addTableRow(ctx, ["Q&A", "Answer common questions", "Keyword optimization"], gw);

  ctx.yPos += 3;
  subHeader(ctx, "GBP Optimization Checklist");
  addCheckbox(ctx, "Claimed and verified your Google Business Profile");
  addCheckbox(ctx, "Uploaded 10+ photos (exterior, interior, machines, signage)");
  addCheckbox(ctx, "Listed all services (self-service, WDF, delivery if applicable)");
  addCheckbox(ctx, "Accurate hours including holidays");
  addCheckbox(ctx, "Posted at least 4 updates this month");
  addCheckbox(ctx, "Responded to all reviews within 48 hours");
  addCheckbox(ctx, "Answered all Q&A questions");
  addCheckbox(ctx, "Added appointment/booking link if applicable");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "PROVEN TACTICS (ROI Positive)");
  const ptw = [50, 50, 35, 35];
  addTableRow(ctx, ["Tactic", "Expected Impact", "Cost", "Your Plan"], ptw, true);
  addTableRow(ctx, ["Wash club cards", "+20% frequency", "Low setup", "________"], ptw);
  addTableRow(ctx, ["Free dry Tuesdays", "Fills slow days", "Revenue neutral", "________"], ptw);
  addTableRow(ctx, ["Text notifications", "Customer delight", "Low monthly", "________"], ptw);
  addTableRow(ctx, ["First-time credit", "New acquisition", "Per customer", "________"], ptw);
  addTableRow(ctx, ["Senior discount AM", "Fills slow hours", "10% discount", "________"], ptw);
  addTableRow(ctx, ["Review incentive", "+20 reviews/month", "Low monthly", "________"], ptw);

  ctx.yPos += 5;
  sectionHeader(ctx, "WASTE OF MONEY - Don't Do These");
  const wmw = [55, 60, 30];
  addTableRow(ctx, ["Tactic", "Why It Fails", "Conversion"], wmw, true);
  addTableRow(ctx, ["Radio ads", "Wrong audience", "0.2%"], wmw);
  addTableRow(ctx, ["Billboards (off-site)", "Low targeting", "0.1%"], wmw);
  addTableRow(ctx, ["Coupon mailers", "Low redemption", "1%"], wmw);
  addTableRow(ctx, ["TV commercials", "Wrong demographic", "0.05%"], wmw);
  addTableRow(ctx, ["Social media ads", "Location-based biz", "0.5%"], wmw);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "LOYALTY PROGRAM STRUCTURE");
  subHeader(ctx, "Simple Points System");
  const lpw = [35, 35, 60];
  addTableRow(ctx, ["Spend", "Points Earned", "Reward"], lpw, true);
  addTableRow(ctx, ["$1", "1 point", ""], lpw);
  addTableRow(ctx, ["100 points", "", "$5 credit"], lpw);
  addTableRow(ctx, ["250 points", "", "$15 credit"], lpw);
  addTableRow(ctx, ["500 points", "", "Free WDF load"], lpw);

  ctx.yPos += 3;
  subHeader(ctx, "Wash Club Card Tiers");
  const wcw = [30, 30, 35, 45];
  addTableRow(ctx, ["Tier", "Deposit", "Bonus", "Effective Discount"], wcw, true);
  addTableRow(ctx, ["Basic", "$20", "$2 free", "10%"], wcw);
  addTableRow(ctx, ["Plus", "$50", "$7.50 free", "15%"], wcw);
  addTableRow(ctx, ["Premium", "$100", "$20 free", "20%"], wcw);

  ctx.yPos += 5;
  sectionHeader(ctx, "12-MONTH PROMOTION CALENDAR");
  const pcw = [30, 65, 75];
  addTableRow(ctx, ["Month", "Promotion", "Goal"], pcw, true);
  addTableRow(ctx, ["January", "New Year Fresh Start - 20% off first visit", "New customers"], pcw);
  addTableRow(ctx, ["February", "Couples Wash Free - BOGO promotion", "Awareness"], pcw);
  addTableRow(ctx, ["March", "Spring Cleaning Special - bulk WDF", "WDF revenue"], pcw);
  addTableRow(ctx, ["April", "Refer a Friend - both get $5 credit", "Referrals"], pcw);
  addTableRow(ctx, ["May", "Mother's Day - free dry with any wash", "Goodwill"], pcw);
  addTableRow(ctx, ["June", "Summer Loyalty Launch - intro wash cards", "Retention"], pcw);
  addTableRow(ctx, ["July", "4th of July - patriotic theme + discount", "Traffic"], pcw);
  addTableRow(ctx, ["August", "Back to School - student discount", "Students"], pcw);
  addTableRow(ctx, ["September", "Review Drive - incentivize Google reviews", "Reviews"], pcw);
  addTableRow(ctx, ["October", "Community Partner Month - local charity", "Goodwill"], pcw);
  addTableRow(ctx, ["November", "Gratitude Week - thank loyal customers", "Retention"], pcw);
  addTableRow(ctx, ["December", "Holiday Special - gift card promotions", "Revenue"], pcw);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "MARKETING BUDGET TRACKER");
  const mbw = [50, 35, 35, 50];
  addTableRow(ctx, ["Channel", "Monthly Budget", "Actual Spend", "Results/ROI"], mbw, true);
  addTableRow(ctx, ["Google Business Profile", "$______", "$______", "________"], mbw);
  addTableRow(ctx, ["Loyalty Program", "$______", "$______", "________"], mbw);
  addTableRow(ctx, ["Local Partnerships", "$______", "$______", "________"], mbw);
  addTableRow(ctx, ["Promotions/Discounts", "$______", "$______", "________"], mbw);
  addTableRow(ctx, ["Signage/In-Store", "$______", "$______", "________"], mbw);
  addTableRow(ctx, ["Community Events", "$______", "$______", "________"], mbw);
  addTableRow(ctx, ["TOTAL", "$______", "$______", "________"], mbw);

  ctx.yPos += 5;
  addText(ctx, "Monthly Marketing Metrics to Track:");
  addInputField(ctx, "New Google reviews this month: ____");
  addInputField(ctx, "Average star rating: ____");
  addInputField(ctx, "New customers (estimated): ____");
  addInputField(ctx, "Wash club card signups: ____");
  addInputField(ctx, "Promotion redemption rate: ____%");
  addInputField(ctx, "Revenue change vs. last month: ____%");

  addFooter(ctx);
  if (ctx.isPreview) addPreviewWatermark(ctx);
  return Buffer.from(ctx.doc.output("arraybuffer"));
}

export interface BusinessPlanInputs {
  storeName?: string;
  location?: string;
  storeType?: string;
  machineCount?: number;
  projectedRevenue?: number;
  purchasePrice?: number;
  downPayment?: number;
  targetMarket?: string;
  missionStatement?: string;
  ownerName?: string;
}

function bpVal(input: string | number | undefined, fallback: string): string {
  if (input === undefined || input === null || input === "") return fallback;
  return String(input);
}

function bpMoney(n: number | undefined, fallback = "$________"): string {
  if (n === undefined || n === null || Number.isNaN(n)) return fallback;
  return "$" + Math.round(n).toLocaleString();
}

function generateBusinessPlanTemplate(isPreview: boolean, inputs?: BusinessPlanInputs): Buffer {
  const ctx = createContext(isPreview);

  const personalized = !!(inputs && (inputs.storeName || inputs.location));
  const storeName = inputs?.storeName?.trim() || "";
  const location = inputs?.location?.trim() || "";
  const machineCount = inputs?.machineCount;
  const revenue = inputs?.projectedRevenue;
  const purchasePrice = inputs?.purchasePrice;
  const downPayment = inputs?.downPayment;
  const targetMarket = inputs?.targetMarket?.trim() || "";
  const missionStatement = inputs?.missionStatement?.trim() || "";
  const ownerName = inputs?.ownerName?.trim() || "";
  const ebitda = revenue ? Math.round(revenue * 0.32) : undefined;
  const loanAmount = (purchasePrice && downPayment) ? purchasePrice - downPayment : undefined;
  const monthlyDebtService = loanAmount ? Math.round((loanAmount * 0.011) * 100) / 100 : undefined;

  const coverTitle = personalized && storeName
    ? `${storeName} — Business Plan`
    : "Laundromat Business Plan Template";
  const coverSubtitle = personalized && location
    ? `SBA-Ready Plan for ${location}\nFrom Chapter 15 of The Laundromat Doctrine`
    : "SBA-Ready Fill-in Workbook\nFrom Chapter 15 of The Laundromat Doctrine";

  addCoverPage(ctx, coverTitle, coverSubtitle, "30 Pages");

  addTOCPage(ctx, [
    "How To Use This Workbook",
    "Section 1: Executive Summary",
    "Section 2: Company Overview",
    "Section 3: Market & Location Analysis",
    "Section 4: Competitive Analysis",
    "Section 5: Marketing & Customer Plan",
    "Section 6: Operations Plan",
    "Section 7: Equipment & Build-Out",
    "Section 8: Management & Staffing",
    "Section 9: 5-Year Financial Projections",
    "Section 10: Use of Funds & SBA Package",
    "Section 11: Risk Analysis & Mitigation",
    "Appendix A: Required Supporting Documents",
  ]);

  if (!shouldContinue(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "HOW TO USE THIS WORKBOOK");
  addText(
    ctx,
    "This is a fillable business plan workbook designed to satisfy SBA 7(a) lender requirements for laundromat acquisitions and start-ups. Fill in every blank by hand or in a PDF editor. When complete, retype the contents into a clean Word document for your lender — bankers expect a polished narrative, not a worksheet.",
  );
  addBullet(ctx, "Use real data from CLEANBI, the seller's P&Ls, and your own market visits.");
  addBullet(ctx, "Round numbers to the nearest hundred dollars. Lenders trust crisp math.");
  addBullet(ctx, "Anything you cannot verify, mark TBD and keep working — do not invent numbers.");
  addBullet(ctx, "Pair this with the SBA Lender Pack and the Acquisition Memo for a complete package.");

  addQuote(
    ctx,
    "A business plan isn't a sales pitch — it's a proof. Show the lender you've already lived in the numbers.",
    "Nick Kremers",
  );

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "SECTION 1: EXECUTIVE SUMMARY");
  if (personalized) {
    const oppStatement = `${storeName || "This laundromat"} will serve the ${location || "local"} community as a ${bpVal(inputs?.storeType, "modern self-service")} laundromat operating ${machineCount ? machineCount + " machines" : "a full equipment lineup"}, targeting ${targetMarket || "renters and working families within a 1-mile trade area"}. Year 1 revenue is projected at ${bpMoney(revenue)} with EBITDA of ${bpMoney(ebitda)} (32% margin, industry standard). Total capital required: ${bpMoney(purchasePrice)}; owner cash equity: ${bpMoney(downPayment)}; SBA 7(a) loan: ${bpMoney(loanAmount)}.`;
    addText(ctx, oppStatement);
    ctx.yPos += 2;
  } else {
    addText(ctx, "Write the executive summary LAST. Keep it to one page. Cover what you're buying or building, why this location, how much money you need, and what return the lender can expect.");
  }
  addInputField(ctx, "Business Name: " + bpVal(storeName, ""));
  addInputField(ctx, "Address: ");
  addInputField(ctx, "City / State / ZIP: " + bpVal(location, ""));
  addInputField(ctx, "Owner(s): " + bpVal(ownerName, ""));
  addInputField(ctx, "Total Capital Requested: " + bpMoney(purchasePrice, "$________"));
  addInputField(ctx, "Owner Cash Equity: " + bpMoney(downPayment, "$________"));
  addInputField(ctx, "Projected Year 1 Revenue: " + bpMoney(revenue, "$________"));
  addInputField(ctx, "Projected Year 1 EBITDA: " + bpMoney(ebitda, "$________"));
  addInputField(ctx, "Break-even (months): ");
  ctx.yPos += 4;
  if (!personalized) {
    addText(ctx, "One-paragraph opportunity statement (who you serve, why now, why you):");
    for (let i = 0; i < 8; i++) addInputField(ctx, "", 170);
  }

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "SECTION 2: COMPANY OVERVIEW");
  if (personalized && storeName) {
    addText(ctx, `${storeName} operates as a ${bpVal(inputs?.storeType, "self-service")} laundromat in ${bpVal(location, "the trade area")}. The business serves ${targetMarket || "the local renter and working-family population"} with reliable, well-maintained equipment and predictable service hours.`);
    ctx.yPos += 2;
  }
  addInputField(ctx, "Legal entity (LLC, S-Corp, etc.): ");
  addInputField(ctx, "EIN: ");
  addInputField(ctx, "Date formed: ");
  addInputField(ctx, "Ownership structure: ");
  if (missionStatement) {
    addInputField(ctx, "Mission statement: " + missionStatement, 170);
  } else {
    addInputField(ctx, "Mission statement (1 sentence): ", 170);
  }
  ctx.yPos += 2;
  addText(ctx, "Vision (where this business is in 5 years):");
  for (let i = 0; i < 5; i++) addInputField(ctx, "", 170);
  ctx.yPos += 2;
  addText(ctx, "Core values (3-5 short phrases that govern decisions):");
  for (let i = 0; i < 5; i++) addInputField(ctx, "");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "SECTION 3: MARKET & LOCATION ANALYSIS");
  if (personalized && location) {
    addText(ctx, `Market scope: ${location}. Pull these numbers from CLEANBI, US Census, and Google Maps. Never guess.`);
  } else {
    addText(ctx, "Pull these numbers from CLEANBI, US Census, and Google Maps. Never guess.");
  }
  const mw = [70, 45, 55];
  addTableRow(ctx, ["Metric", "Source", "Value"], mw, true);
  addTableRow(ctx, ["1-mile population", "Census / CLEANBI", "________"], mw);
  addTableRow(ctx, ["3-mile population", "Census / CLEANBI", "________"], mw);
  addTableRow(ctx, ["% renter-occupied (1mi)", "Census", "____%"], mw);
  addTableRow(ctx, ["Median household income", "Census", "$________"], mw);
  addTableRow(ctx, ["Median age", "Census", "________"], mw);
  addTableRow(ctx, ["% under poverty line", "Census", "____%"], mw);
  addTableRow(ctx, ["Households per laundromat", "CLEANBI", "________"], mw);
  addTableRow(ctx, ["Traffic count (AADT)", "DOT / CLEANBI", "________"], mw);
  addTableRow(ctx, ["CLEANBI overall score", "CLEANBI report", "____/100"], mw);
  ctx.yPos += 4;
  addText(ctx, "Why this neighborhood (2-3 sentences):");
  for (let i = 0; i < 5; i++) addInputField(ctx, "", 170);
  ctx.yPos += 2;
  addText(ctx, "Trade area boundaries (streets, landmarks):");
  for (let i = 0; i < 4; i++) addInputField(ctx, "", 170);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "SECTION 4: COMPETITIVE ANALYSIS");
  const cw = [50, 25, 30, 30, 35];
  addTableRow(ctx, ["Competitor", "Distance", "# Machines", "Cycle Price", "Condition (1-5)"], cw, true);
  for (let i = 1; i <= 6; i++) {
    addTableRow(ctx, [`#${i} ________`, "____ mi", "____", "$____", "____"], cw);
  }
  ctx.yPos += 4;
  addText(ctx, "Your differentiation (3 things this store does that competitors don't):");
  for (let i = 1; i <= 3; i++) addCheckbox(ctx, "", i);
  ctx.yPos += 2;
  addText(ctx, "SWOT summary:");
  addInputField(ctx, "Strengths: ", 170);
  addInputField(ctx, "Weaknesses: ", 170);
  addInputField(ctx, "Opportunities: ", 170);
  addInputField(ctx, "Threats: ", 170);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "SECTION 5: MARKETING & CUSTOMER PLAN");
  addText(ctx, "From Chapter 14 of The Laundromat Doctrine — focus on what works (GBP, loyalty, community) and skip what wastes money (print ads, mailers).");
  addBullet(ctx, "Google Business Profile owner: ____________ (target: 4.6+ stars, 50+ reviews in 6 months)");
  addBullet(ctx, "Loyalty program: card / app / punch — circle one. Reward at: ____ visits");
  addBullet(ctx, "Grand opening / re-launch budget: $________");
  addBullet(ctx, "Signage budget (interior + exterior): $________");
  addBullet(ctx, "Apartment / multifamily partnerships: list 3 properties: ________________");
  addBullet(ctx, "WDF (wash-dry-fold) launch date: ____________  price per lb: $____");
  ctx.yPos += 3;
  addText(ctx, "Year 1 marketing budget by channel:");
  const mkw = [80, 40, 50];
  addTableRow(ctx, ["Channel", "Monthly", "Annual"], mkw, true);
  addTableRow(ctx, ["Google Business / SEO", "$____", "$____"], mkw);
  addTableRow(ctx, ["Loyalty program", "$____", "$____"], mkw);
  addTableRow(ctx, ["Local partnerships", "$____", "$____"], mkw);
  addTableRow(ctx, ["Promotions / discounts", "$____", "$____"], mkw);
  addTableRow(ctx, ["Signage refresh", "$____", "$____"], mkw);
  addTableRow(ctx, ["TOTAL", "$____", "$____"], mkw);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "SECTION 6: OPERATIONS PLAN");
  addInputField(ctx, "Hours of operation: ");
  addInputField(ctx, "Attended hours / week: ");
  addInputField(ctx, "Staffing model (attended / hybrid / unattended): ");
  ctx.yPos += 2;
  addText(ctx, "Daily / weekly / monthly procedures: use the Operations Checklist Bundle template. List the top 5 routines below:");
  for (let i = 1; i <= 5; i++) addCheckbox(ctx, "", i);
  ctx.yPos += 2;
  addText(ctx, "Vendor list:");
  const vw = [55, 55, 35, 25];
  addTableRow(ctx, ["Service", "Vendor", "Phone", "Monthly $"], vw, true);
  addTableRow(ctx, ["Distributor", "________", "________", "$____"], vw);
  addTableRow(ctx, ["Coin / card processor", "________", "________", "$____"], vw);
  addTableRow(ctx, ["Soap / vending", "________", "________", "$____"], vw);
  addTableRow(ctx, ["Service tech", "________", "________", "$____"], vw);
  addTableRow(ctx, ["Cleaning", "________", "________", "$____"], vw);
  addTableRow(ctx, ["Linen (for WDF)", "________", "________", "$____"], vw);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "SECTION 7: EQUIPMENT & BUILD-OUT");
  const ew = [40, 25, 30, 35, 35];
  addTableRow(ctx, ["Type", "Qty", "Brand / Model", "Unit Cost", "Total"], ew, true);
  addTableRow(ctx, ["Top-load washers", "____", "________", "$____", "$____"], ew);
  addTableRow(ctx, ["40-lb front-load", "____", "________", "$____", "$____"], ew);
  addTableRow(ctx, ["60-lb front-load", "____", "________", "$____", "$____"], ew);
  addTableRow(ctx, ["80-lb front-load", "____", "________", "$____", "$____"], ew);
  addTableRow(ctx, ["Stack dryers", "____", "________", "$____", "$____"], ew);
  addTableRow(ctx, ["Single dryers", "____", "________", "$____", "$____"], ew);
  addTableRow(ctx, ["Payment system", "____", "________", "$____", "$____"], ew);
  addTableRow(ctx, ["Build-out / install", "—", "—", "—", "$____"], ew);
  addTableRow(ctx, ["TOTAL EQUIPMENT", "—", "—", "—", "$____"], ew);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "SECTION 8: MANAGEMENT & STAFFING");
  addText(ctx, "Owner / operator bio (3-5 sentences covering relevant experience):");
  for (let i = 0; i < 6; i++) addInputField(ctx, "", 170);
  ctx.yPos += 3;
  addText(ctx, "Org chart (roles):");
  addBullet(ctx, "Owner-operator: ____________");
  addBullet(ctx, "General Manager: ____________  hours/wk: ____  pay: $____");
  addBullet(ctx, "Attendants (count: ____): pay range $____ - $____ /hr");
  addBullet(ctx, "Cleaners (count: ____): pay $____ /hr");
  addBullet(ctx, "WDF lead (if applicable): ____________");
  ctx.yPos += 3;
  addText(ctx, "Outside professional team:");
  addInputField(ctx, "Attorney: ");
  addInputField(ctx, "CPA / bookkeeper: ");
  addInputField(ctx, "Insurance broker: ");
  addInputField(ctx, "Service technician: ");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "SECTION 9: 5-YEAR FINANCIAL PROJECTIONS");
  addText(ctx, "Use realistic growth (4-7%/yr after Year 2). Lenders punish hockey-stick projections.");
  const fw = [40, 26, 26, 26, 26, 26];
  addTableRow(ctx, ["Line item", "Year 1", "Year 2", "Year 3", "Year 4", "Year 5"], fw, true);
  if (revenue) {
    const y1 = revenue;
    const y2 = Math.round(y1 * 1.05);
    const y3 = Math.round(y1 * 1.10);
    const y4 = Math.round(y1 * 1.16);
    const y5 = Math.round(y1 * 1.22);
    addTableRow(ctx, ["Revenue", bpMoney(y1), bpMoney(y2), bpMoney(y3), bpMoney(y4), bpMoney(y5)], fw);
  } else {
    addTableRow(ctx, ["Revenue", "$____", "$____", "$____", "$____", "$____"], fw);
  }
  addTableRow(ctx, ["COGS / utilities", "$____", "$____", "$____", "$____", "$____"], fw);
  addTableRow(ctx, ["Payroll", "$____", "$____", "$____", "$____", "$____"], fw);
  addTableRow(ctx, ["Rent + CAM", "$____", "$____", "$____", "$____", "$____"], fw);
  addTableRow(ctx, ["Repairs / R&M", "$____", "$____", "$____", "$____", "$____"], fw);
  addTableRow(ctx, ["Insurance", "$____", "$____", "$____", "$____", "$____"], fw);
  addTableRow(ctx, ["Marketing", "$____", "$____", "$____", "$____", "$____"], fw);
  addTableRow(ctx, ["Other opex", "$____", "$____", "$____", "$____", "$____"], fw);
  addTableRow(ctx, ["EBITDA", "$____", "$____", "$____", "$____", "$____"], fw);
  addTableRow(ctx, ["Debt service", "$____", "$____", "$____", "$____", "$____"], fw);
  addTableRow(ctx, ["DSCR (target >1.25)", "____", "____", "____", "____", "____"], fw);
  addTableRow(ctx, ["Owner cash flow", "$____", "$____", "$____", "$____", "$____"], fw);
  ctx.yPos += 4;
  addText(ctx, "Key assumptions narrative (revenue growth %, utility cost trend, debt terms):");
  for (let i = 0; i < 6; i++) addInputField(ctx, "", 170);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "SECTION 10: USE OF FUNDS & SBA PACKAGE");
  if (personalized && loanAmount) {
    addText(ctx, `Requested SBA 7(a) loan: ${bpMoney(loanAmount)} (purchase price ${bpMoney(purchasePrice)} less owner equity ${bpMoney(downPayment)}). Estimated monthly debt service at ~11% / 10-yr amortization: ${monthlyDebtService ? "$" + monthlyDebtService.toLocaleString() : "$________"} / month.`);
    ctx.yPos += 2;
  }
  const uw = [80, 45, 45];
  addTableRow(ctx, ["Use", "Amount", "% of total"], uw, true);
  if (purchasePrice) {
    addTableRow(ctx, ["Business acquisition", bpMoney(purchasePrice), "100%"], uw);
  } else {
    addTableRow(ctx, ["Business acquisition", "$____", "____%"], uw);
  }
  addTableRow(ctx, ["Equipment", "$____", "____%"], uw);
  addTableRow(ctx, ["Build-out / leaseholds", "$____", "____%"], uw);
  addTableRow(ctx, ["Working capital", "$____", "____%"], uw);
  addTableRow(ctx, ["Closing costs / fees", "$____", "____%"], uw);
  addTableRow(ctx, ["TOTAL", "$____", "100%"], uw);
  ctx.yPos += 4;
  addText(ctx, "Loan structure:");
  addInputField(ctx, "Loan type (SBA 7(a) / SBA 504 / Conventional): ");
  addInputField(ctx, "Loan amount: $");
  addInputField(ctx, "Rate (Prime + ____%): ");
  addInputField(ctx, "Term (years): ");
  addInputField(ctx, "Monthly payment: $");
  addInputField(ctx, "Collateral pledged: ");
  addQuote(
    ctx,
    "Banks don't fund hope. They fund a borrower who has answered every question before they walk in the door.",
    "Larry Larsen",
  );

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "SECTION 11: RISK ANALYSIS & MITIGATION");
  const rw = [60, 30, 80];
  addTableRow(ctx, ["Risk", "Likelihood", "Mitigation"], rw, true);
  addTableRow(ctx, ["Utility cost spike", "Med", "________________"], rw);
  addTableRow(ctx, ["New competitor opens", "Med", "________________"], rw);
  addTableRow(ctx, ["Major equipment failure", "Med", "________________"], rw);
  addTableRow(ctx, ["Lease non-renewal", "Low", "________________"], rw);
  addTableRow(ctx, ["Loss of key attendant", "Med", "________________"], rw);
  addTableRow(ctx, ["Recession / income drop", "Low-Med", "________________"], rw);
  addTableRow(ctx, ["Theft / vandalism", "Low", "________________"], rw);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "APPENDIX A: REQUIRED SUPPORTING DOCUMENTS");
  addText(ctx, "Attach the following before submitting to a lender:");
  const docs = [
    "3 years of seller's tax returns (if acquisition)",
    "Trailing 12-month P&L with monthly breakouts",
    "Current rent roll / lease abstract",
    "Equipment list with serial numbers and install dates",
    "CLEANBI location report",
    "Acquisition Memo (15-section investment-grade analysis)",
    "Personal financial statement (SBA Form 413) for each owner ≥20%",
    "2 years personal tax returns for each owner",
    "Resume for each owner / key operator",
    "Articles of organization / operating agreement",
    "Purchase agreement or LOI (signed)",
    "Real estate purchase / lease documents",
    "Asset Purchase Agreement (APA) or stock purchase if applicable",
    "Environmental Phase I (if SBA requires)",
    "Insurance binder (or quote)",
  ];
  docs.forEach((d, i) => addCheckbox(ctx, d, i + 1));

  addFooter(ctx);
  if (ctx.isPreview) addPreviewWatermark(ctx);
  return Buffer.from(ctx.doc.output("arraybuffer"));
}

function generateSellerListingPackage(isPreview: boolean): Buffer {
  const ctx = createContext(isPreview);

  addCoverPage(
    ctx,
    "Seller Listing Package",
    "Valuation, Marketing, NDA & Buyer Qualification\nFrom Chapter 17 of The Laundromat Doctrine",
    "10 Pages",
  );

  addTOCPage(ctx, [
    "How To Sell Without Leaving Money On The Table",
    "Valuation Worksheet (SDE × Multiple)",
    "Asking-Price Justification",
    "Listing Marketing Template",
    "Photo & Documentation Checklist",
    "Buyer Qualification Form",
    "NDA (Mutual Non-Disclosure)",
    "Due Diligence Document List (Seller Side)",
    "Common Buyer Objections & Scripts",
    "Closing Timeline & Milestones",
  ]);

  if (!shouldContinue(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "HOW TO SELL WITHOUT LEAVING MONEY ON THE TABLE");
  addBullet(ctx, "Get your books clean BEFORE you list. Buyers pay for verified cash flow, not addbacks.");
  addBullet(ctx, "Document everything: equipment, lease, vendor contracts, marketing assets.");
  addBullet(ctx, "Pre-qualify every buyer before sharing financials. NDA first, financials second.");
  addBullet(ctx, "Price honestly. An overpriced store sits and goes stale — discounted listings sell.");
  addQuote(ctx, "Every seller thinks their store is the exception. Buyers know the multiples. Price to the market.", "Larry Larsen");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "VALUATION WORKSHEET");
  addText(ctx, "Most laundromats sell for 3-5x SDE (Seller's Discretionary Earnings). High-end equipment, long lease, and clean books push toward 5x. Old equipment, short lease, or messy books push toward 3x.");
  addInputField(ctx, "Trailing 12-month gross revenue: $");
  addInputField(ctx, "  Less: COGS / utilities: $");
  addInputField(ctx, "  Less: Payroll (non-owner): $");
  addInputField(ctx, "  Less: Rent + CAM: $");
  addInputField(ctx, "  Less: All other opex: $");
  addInputField(ctx, "= Operating Profit: $");
  addInputField(ctx, "  Add back: Owner salary: $");
  addInputField(ctx, "  Add back: Owner perks (auto, phone, etc.): $");
  addInputField(ctx, "  Add back: One-time non-recurring: $");
  addInputField(ctx, "= SDE (Seller's Discretionary Earnings): $");
  ctx.yPos += 3;
  addText(ctx, "Multiple selection (circle one):");
  addBullet(ctx, "3.0x — old equipment OR short lease OR weak books");
  addBullet(ctx, "3.5x — mixed condition, average market");
  addBullet(ctx, "4.0x — solid equipment, 10+ yr lease, clean books");
  addBullet(ctx, "4.5x — premium location, modern equipment, growing revenue");
  addBullet(ctx, "5.0x — top-tier asset, all positives, multiple buyers");
  ctx.yPos += 3;
  addInputField(ctx, "Your multiple: ");
  addInputField(ctx, "ASKING PRICE = SDE x Multiple = $");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "ASKING-PRICE JUSTIFICATION");
  addText(ctx, "Write 3-5 sentences a buyer can repeat to their banker:");
  for (let i = 0; i < 6; i++) addInputField(ctx, "", 170);
  ctx.yPos += 3;
  sectionHeader(ctx, "LISTING MARKETING TEMPLATE");
  addInputField(ctx, "Headline (one line, no business name): ", 170);
  addInputField(ctx, "Location (city, state — NOT street address): ");
  addInputField(ctx, "Asking price: $");
  addInputField(ctx, "Gross revenue (TTM): $");
  addInputField(ctx, "SDE: $");
  addInputField(ctx, "Equipment value (replacement cost): $");
  addInputField(ctx, "Lease remaining (years + options): ");
  addInputField(ctx, "Reason for sale: ", 170);
  addText(ctx, "Description (3 paragraphs covering location, financials, opportunity):");
  for (let i = 0; i < 10; i++) addInputField(ctx, "", 170);

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "PHOTO & DOCUMENTATION CHECKLIST");
  const photos = [
    "Exterior daytime (street view + signage)",
    "Exterior nighttime (lit signage)",
    "Wide interior (entry shot, fish-eye if possible)",
    "Wide interior (back of store toward front)",
    "Top-load washer row",
    "Front-load washer row (close-up of door + brand)",
    "Dryer wall",
    "Folding tables",
    "Payment / card kiosk close-up",
    "Vending area",
    "Restroom (clean)",
    "Mechanical / utility room",
    "WDF / drop-off area (if any)",
    "Parking lot (cars present)",
    "Floor plan (sketch or CAD)",
  ];
  photos.forEach((p, i) => addCheckbox(ctx, p, i + 1));

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "BUYER QUALIFICATION FORM");
  addText(ctx, "Have every prospect complete this BEFORE you send financials.");
  addInputField(ctx, "Buyer name: ");
  addInputField(ctx, "Email: ");
  addInputField(ctx, "Phone: ");
  addInputField(ctx, "Liquid cash available for down payment: $");
  addInputField(ctx, "Net worth: $");
  addInputField(ctx, "Credit score range: ");
  addInputField(ctx, "Prior business ownership? Y / N — what: ");
  addInputField(ctx, "Financing plan (SBA / cash / seller note): ");
  addInputField(ctx, "Timeline to close: ");
  addInputField(ctx, "Will you be the owner-operator? Y / N: ");
  ctx.yPos += 3;
  addText(ctx, "Signature: __________________  Date: __________");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "MUTUAL NON-DISCLOSURE AGREEMENT");
  addText(ctx, "This Non-Disclosure Agreement (\"Agreement\") is entered into by Seller and the prospective Buyer identified below.");
  addInputField(ctx, "Seller: ");
  addInputField(ctx, "Buyer: ");
  addInputField(ctx, "Date: ");
  ctx.yPos += 3;
  addText(ctx, "1. Confidential Information. Seller will disclose financial statements, tax returns, lease terms, vendor contracts, equipment lists, customer counts, and other proprietary information related to the laundromat business.");
  addText(ctx, "2. Use. Buyer will use Confidential Information SOLELY to evaluate a potential acquisition of the business and for no other purpose.");
  addText(ctx, "3. Non-Disclosure. Buyer will not disclose Confidential Information to any third party except advisors (attorney, CPA, lender) who are bound by similar confidentiality obligations.");
  addText(ctx, "4. Non-Solicitation. For 2 years from the date below, Buyer will not solicit employees, vendors, or customers of the business if no transaction closes.");
  addText(ctx, "5. Return / Destruction. If no transaction closes within 12 months, Buyer will return or destroy all Confidential Information upon Seller's request.");
  addText(ctx, "6. Term. Confidentiality obligations survive for 3 years from the date below.");
  addText(ctx, "7. Governing Law. This Agreement is governed by the laws of the State of ______________.");
  ctx.yPos += 4;
  addText(ctx, "SELLER: _________________________  Date: __________");
  addText(ctx, "BUYER:  _________________________  Date: __________");
  addText(ctx, "Have this NDA reviewed by your attorney before use. This template is informational, not legal advice.");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "DUE DILIGENCE DOCUMENT LIST (SELLER SIDE)");
  addText(ctx, "Prepare these BEFORE you list. Every day you delay due diligence kills the deal.");
  const ddItems = [
    "3 years of business tax returns",
    "3 years of P&L (monthly detail for trailing 12)",
    "Bank statements (24 months)",
    "Merchant / card processor statements (24 months)",
    "Utility bills (water, sewer, gas, electric — 24 months)",
    "Current lease + all amendments + estoppel",
    "Equipment list with serial numbers, install dates, warranties",
    "Service / repair logs",
    "Vendor contracts (soap, vending, distributor)",
    "Payroll register / W-2s / 1099s",
    "Insurance declarations page",
    "Permits, licenses, certificates of occupancy",
    "Environmental records (if any)",
    "Google Business Profile login (or willingness to transfer)",
    "Loyalty program data export",
  ];
  ddItems.forEach((d, i) => addCheckbox(ctx, d, i + 1));

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "COMMON BUYER OBJECTIONS & SCRIPTS");
  subHeader(ctx, "\"Your equipment is too old.\"");
  addText(ctx, "Response: \"The machines have ____ years average remaining life, and we have full service records. Replacement cost today would be $______. The asking price already reflects current condition.\"");
  subHeader(ctx, "\"Revenue is flat.\"");
  addText(ctx, "Response: \"Flat revenue at this margin is exactly what an SBA lender wants — predictable cash flow. Here's where a new operator can grow: WDF, loyalty, GBP optimization. Pro forma upside is yours to capture.\"");
  subHeader(ctx, "\"The lease is too short.\"");
  addText(ctx, "Response: \"The landlord has signaled willingness to extend at lease assignment. I can set up a call before close so you negotiate directly.\"");
  subHeader(ctx, "\"Your price is too high.\"");
  addText(ctx, "Response: \"The asking price is ___x SDE which is in line with comps at $______ - $______. Show me the SDE calculation you're using and we can walk through it together.\"");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "CLOSING TIMELINE & MILESTONES");
  const tw = [25, 105, 40];
  addTableRow(ctx, ["Week", "Milestone", "Target Date"], tw, true);
  addTableRow(ctx, ["0", "NDA signed, financials shared", "________"], tw);
  addTableRow(ctx, ["1", "LOI received + countered", "________"], tw);
  addTableRow(ctx, ["2", "LOI signed, due diligence begins", "________"], tw);
  addTableRow(ctx, ["3-6", "Buyer reviews docs, site visits", "________"], tw);
  addTableRow(ctx, ["6", "Lease assignment requested", "________"], tw);
  addTableRow(ctx, ["6-8", "SBA underwriting", "________"], tw);
  addTableRow(ctx, ["8", "APA / purchase agreement drafted", "________"], tw);
  addTableRow(ctx, ["10", "APA signed", "________"], tw);
  addTableRow(ctx, ["11", "Final walkthrough + inventory", "________"], tw);
  addTableRow(ctx, ["12", "CLOSE / funds wired / keys transferred", "________"], tw);

  addFooter(ctx);
  if (ctx.isPreview) addPreviewWatermark(ctx);
  return Buffer.from(ctx.doc.output("arraybuffer"));
}

function generateBrokerDisclosure(isPreview: boolean): Buffer {
  const ctx = createContext(isPreview);

  addCoverPage(
    ctx,
    "Broker Disclosure Form",
    "Agency Relationship & Commission Disclosure\nLaundromat & Small-Business Transactions",
    "3 Pages",
  );

  if (!shouldContinue(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "PART 1: PARTIES & TRANSACTION");
  addInputField(ctx, "Broker / Brokerage name: ");
  addInputField(ctx, "Broker license # / state: ");
  addInputField(ctx, "Brokerage address: ");
  addInputField(ctx, "Phone: ");
  addInputField(ctx, "Email: ");
  ctx.yPos += 2;
  addInputField(ctx, "Client name (the party signing this form): ");
  addInputField(ctx, "Client address: ");
  ctx.yPos += 2;
  addInputField(ctx, "Subject business (name / address): ", 170);
  addInputField(ctx, "Transaction type (sale / purchase / lease assignment): ");

  ctx.yPos += 4;
  sectionHeader(ctx, "PART 2: AGENCY RELATIONSHIP DISCLOSURE");
  addText(ctx, "Check ONE — this defines who the Broker represents in this transaction:");
  addCheckbox(ctx, "SELLER AGENCY — Broker represents the Seller only. Broker owes a fiduciary duty to the Seller, including loyalty, confidentiality, and full disclosure of material facts to the Seller. Buyer is a customer, not a client.");
  addCheckbox(ctx, "BUYER AGENCY — Broker represents the Buyer only. Broker owes a fiduciary duty to the Buyer. Seller is a customer.");
  addCheckbox(ctx, "DUAL AGENCY — Broker represents BOTH Seller and Buyer. Both parties consent in writing. Broker cannot disclose either party's negotiating position to the other. Both parties acknowledge the limitations of dual representation and consent below.");
  addCheckbox(ctx, "TRANSACTION BROKER / FACILITATOR — Broker represents neither party as a fiduciary, but facilitates the transaction with limited representation and honest dealing.");

  ctx.yPos += 4;
  sectionHeader(ctx, "PART 3: COMPENSATION DISCLOSURE");
  addText(ctx, "Broker will be compensated as follows (check all that apply):");
  addCheckbox(ctx, "Commission paid by Seller: ____% of final sale price OR flat fee $____");
  addCheckbox(ctx, "Commission paid by Buyer: ____% of final sale price OR flat fee $____");
  addCheckbox(ctx, "Commission split with cooperating broker (if any): ____% to listing broker / ____% to selling broker");
  addCheckbox(ctx, "Referral fee from ____________: $____ or ____%");
  addCheckbox(ctx, "Other compensation (describe): _______________________________");
  ctx.yPos += 2;
  addText(ctx, "Broker affirms there is NO undisclosed compensation, kickback, or incentive from any third party (lender, attorney, escrow agent, equipment vendor, franchisor) related to this transaction unless disclosed above.");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "PART 4: MATERIAL FACT DISCLOSURE");
  addText(ctx, "Broker discloses the following material facts known about the subject business and/or the parties (continue on a separate sheet if needed):");
  for (let i = 0; i < 8; i++) addInputField(ctx, "", 170);

  ctx.yPos += 3;
  sectionHeader(ctx, "PART 5: CONFLICT OF INTEREST DISCLOSURE");
  addText(ctx, "Check any that apply:");
  addCheckbox(ctx, "Broker (or family member) has an ownership interest in the subject business.");
  addCheckbox(ctx, "Broker (or family member) has an ownership interest in a competing business.");
  addCheckbox(ctx, "Broker has previously represented the other party in this or a prior transaction.");
  addCheckbox(ctx, "Broker receives compensation from a referral source involved in this transaction (lender, attorney, vendor).");
  addCheckbox(ctx, "Broker has no known conflicts of interest.");
  ctx.yPos += 3;
  addText(ctx, "If any box above is checked, describe in detail:");
  for (let i = 0; i < 4; i++) addInputField(ctx, "", 170);

  ctx.yPos += 3;
  sectionHeader(ctx, "PART 6: ACKNOWLEDGMENT & SIGNATURES");
  addText(ctx, "By signing below, Client acknowledges (1) receipt of this disclosure, (2) understanding of the agency relationship checked in Part 2, (3) consent to the compensation arrangement in Part 3, and (4) the right to seek independent legal advice before proceeding.");
  ctx.yPos += 4;
  addInputField(ctx, "Client signature: _____________________________  Date: __________", 170);
  addInputField(ctx, "Client printed name: ___________________________________________", 170);
  ctx.yPos += 4;
  addInputField(ctx, "Broker signature: _____________________________  Date: __________", 170);
  addInputField(ctx, "Broker printed name: __________________________________________", 170);
  addInputField(ctx, "License #: __________________  State: __________", 170);

  ctx.yPos += 8;
  addText(ctx, "DISCLAIMER: This form is a template for general informational purposes. Disclosure requirements vary by state — many states require a specific statutory form. Consult a licensed attorney and your state real estate / business brokerage authority to confirm the exact disclosure language required in your jurisdiction.");

  addFooter(ctx);
  if (ctx.isPreview) addPreviewWatermark(ctx);
  return Buffer.from(ctx.doc.output("arraybuffer"));
}

function generateCustomerFeedbackForm(isPreview: boolean): Buffer {
  const ctx = createContext(isPreview);

  addCoverPage(
    ctx,
    "Customer Feedback System",
    "Printable Cards, Comment Forms & Response Tracker\nFor any laundromat or self-service location",
    "4 Pages",
  );

  if (!shouldContinue(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "HOW TO USE THIS PACKET");
  addBullet(ctx, "Print the feedback card (page 2) two-up or four-up and leave a stack at the folding table.");
  addBullet(ctx, "Print the comment form (page 3) and post one near each restroom and the front counter.");
  addBullet(ctx, "Use the response tracker (page 4) to log every comment and the action you took.");
  addBullet(ctx, "Every 5-star handwritten comment = ask that customer to post it on Google. Reviews compound.");
  addQuote(ctx, "Feedback is free market research. Every comment is a customer telling you exactly how to keep them.", "Nick Kremers");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "FEEDBACK CARD (PRINT 2-UP OR 4-UP)");
  ctx.doc.setDrawColor(...MED_GRAY);
  ctx.doc.rect(ctx.margin, ctx.yPos, ctx.pageWidth - 2 * ctx.margin, 100);
  ctx.doc.setDrawColor(0, 0, 0);
  const cardTop = ctx.yPos + 6;
  ctx.doc.setFontSize(11);
  ctx.doc.setFont("helvetica", "bold");
  ctx.doc.text("How was your visit today?", ctx.margin + 4, cardTop);
  ctx.doc.setFont("helvetica", "normal");
  ctx.doc.setFontSize(9);
  ctx.doc.text("Circle one:    1   2   3   4   5    (1 = poor, 5 = excellent)", ctx.margin + 4, cardTop + 10);
  ctx.doc.text("What did we do well? __________________________________________", ctx.margin + 4, cardTop + 22);
  ctx.doc.text("_______________________________________________________________", ctx.margin + 4, cardTop + 30);
  ctx.doc.text("What can we improve?  _________________________________________", ctx.margin + 4, cardTop + 42);
  ctx.doc.text("_______________________________________________________________", ctx.margin + 4, cardTop + 50);
  ctx.doc.text("Optional — leave your email for a free wash on us:", ctx.margin + 4, cardTop + 62);
  ctx.doc.text("Email: ________________________________________________________", ctx.margin + 4, cardTop + 70);
  ctx.doc.text("Loved it? Please leave us a Google review — scan the QR by the counter.", ctx.margin + 4, cardTop + 82);
  ctx.yPos += 110;

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "FULL COMMENT FORM (POST NEAR COUNTER)");
  addInputField(ctx, "Date: ");
  addInputField(ctx, "Time of visit: ");
  ctx.yPos += 2;
  addText(ctx, "Rate each (1-5):");
  addInputField(ctx, "Cleanliness: ");
  addInputField(ctx, "Machine availability: ");
  addInputField(ctx, "Wait time: ");
  addInputField(ctx, "Friendliness of staff: ");
  addInputField(ctx, "Value for money: ");
  addInputField(ctx, "Overall experience: ");
  ctx.yPos += 3;
  addText(ctx, "What brought you in today (regular / first-time / WDF / drop-in)?");
  addInputField(ctx, "", 170);
  ctx.yPos += 2;
  addText(ctx, "What would make you come back more often?");
  for (let i = 0; i < 3; i++) addInputField(ctx, "", 170);
  ctx.yPos += 2;
  addText(ctx, "Anything broken, dirty, or missing today?");
  for (let i = 0; i < 3; i++) addInputField(ctx, "", 170);
  ctx.yPos += 2;
  addInputField(ctx, "Name (optional): ");
  addInputField(ctx, "Phone or email (optional): ");
  addText(ctx, "Yes / No — May we contact you to follow up?  Yes [ ]   No [ ]");

  if (!newPage(ctx)) return Buffer.from(ctx.doc.output("arraybuffer"));

  sectionHeader(ctx, "MANAGER RESPONSE TRACKER");
  addText(ctx, "Log every comment. Acknowledge every complaint within 24 hours.");
  const rw = [22, 22, 55, 45, 26];
  addTableRow(ctx, ["Date", "Rating", "Comment Summary", "Action Taken", "Closed?"], rw, true);
  for (let i = 0; i < 18; i++) {
    addTableRow(ctx, ["______", "____", "______________", "____________", "Y / N"], rw);
  }
  ctx.yPos += 4;
  addText(ctx, "Monthly feedback metrics to track:");
  addInputField(ctx, "Total comments collected: ");
  addInputField(ctx, "Average rating: ");
  addInputField(ctx, "% promoters (4-5): ");
  addInputField(ctx, "% detractors (1-2): ");
  addInputField(ctx, "Google reviews generated from comment-card asks: ");

  addFooter(ctx);
  if (ctx.isPreview) addPreviewWatermark(ctx);
  return Buffer.from(ctx.doc.output("arraybuffer"));
}

type TemplateGenerator = (isPreview: boolean, inputs?: Record<string, unknown>) => Buffer;

const TEMPLATE_GENERATORS: Record<string, TemplateGenerator> = {
  "lease-red-flag-checklist": generateLeaseRedFlagChecklist,
  "operations-checklist-bundle": generateOperationsChecklist,
  "due-diligence-verifier": generateDueDiligenceVerifier,
  "employee-handbook": generateEmployeeHandbook,
  "maintenance-log": generateMaintenanceLog,
  "loi-template": generateLOITemplate,
  "financial-plan-template": generateFinancialPlan,
  "marketing-plan-template": generateMarketingPlan,
  "business-plan-generator": (isPreview, inputs) =>
    generateBusinessPlanTemplate(isPreview, inputs as BusinessPlanInputs | undefined),
  "seller-listing-package": generateSellerListingPackage,
  "broker-disclosure": generateBrokerDisclosure,
  "customer-feedback-form": generateCustomerFeedbackForm,
};

export function generateTemplatePDF(
  slug: string,
  isPreview: boolean = false,
  inputs?: Record<string, unknown>,
): Buffer | null {
  const generator = TEMPLATE_GENERATORS[slug];
  if (!generator) return null;
  return generator(isPreview, inputs);
}

export function getAvailableTemplates(): string[] {
  return Object.keys(TEMPLATE_GENERATORS);
}

export function canGenerateTemplate(slug: string): boolean {
  return slug in TEMPLATE_GENERATORS;
}
