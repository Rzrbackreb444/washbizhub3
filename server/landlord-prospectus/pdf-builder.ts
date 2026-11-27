import { jsPDF } from "jspdf";
import {
  NAVY, NAVY_DARK, GOLD, SLATE, SLATE_LIGHT, TEXT_DARK,
  createPdfContext, createLayoutHelpers,
  coverBackground, coverDisclaimerShield, pageChrome,
  type PdfChromeOpts,
} from "../lib/pdf-design";

/**
 * Data shape for the Landlord Prospectus. Deterministic fields (address,
 * score, grade, stat values) come from the CLEANBI + enrichment pipeline;
 * narrative fields are AI-generated and grounded in that data. The PDF is
 * landlord-facing: it argues a laundromat is the lowest-risk anchor tenant
 * on the strip. Founder brand voice preserved via the signed founder note.
 */
export interface LandlordProspectusSection {
  cover: {
    address: string;
    score: number;
    grade: string;
    preparedFor: string;
    generatedAt: string;
  };
  executiveSummary: {
    headline: string;
    positioning: string;
    kpis: Array<{ label: string; value: string }>;
  };
  anchorTenantCase: { summary: string; points: string[] };
  demographicFoundation: {
    summary: string;
    stats: Array<{ label: string; value: string }>;
    points: string[];
  };
  daypartTraffic: { summary: string; points: string[] };
  recessionResilience: { summary: string; points: string[] };
  leaseEconomics: {
    summary: string;
    stats: Array<{ label: string; value: string }>;
    points: string[];
  };
  utilityInfrastructure: { summary: string; points: string[] };
  founderNote: { body: string };
}

const EDITION_TAG = "LANDLORD PROSPECTUS";

export function buildLandlordProspectusPDF(sections: LandlordProspectusSection): Buffer {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const ctx = createPdfContext(doc, 48);
  const { PAGE_W, MARGIN, CONTENT_W, setFill, setText, setStroke } = ctx;

  const chrome: PdfChromeOpts = {
    editionTag: EDITION_TAG,
    rightLabel: sections.cover.address,
  };

  // ---------- COVER ----------
  coverBackground(ctx, {
    editionTag: EDITION_TAG,
    title: "Landlord Prospectus",
    subtitle: sections.cover.address,
  });

  // Score / grade panel
  const panelY = 330;
  setFill(NAVY_DARK);
  doc.rect(MARGIN, panelY, CONTENT_W, 120, "F");
  setStroke(GOLD);
  doc.setLineWidth(0.8);
  doc.rect(MARGIN, panelY, CONTENT_W, 120);

  setText(SLATE_LIGHT);
  doc.setFontSize(9);
  doc.text("CLEANBI SITE SCORE", MARGIN + 24, panelY + 22);
  setText([255, 255, 255]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(56);
  doc.text(`${sections.cover.score}`, MARGIN + 24, panelY + 78);
  setText(GOLD);
  doc.setFontSize(20);
  doc.text(`/100`, MARGIN + 24 + doc.getTextWidth(`${sections.cover.score}`) + 6, panelY + 78);

  setText(SLATE_LIGHT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("GRADE", MARGIN + 220, panelY + 22);
  setText(GOLD);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(56);
  doc.text(sections.cover.grade, MARGIN + 220, panelY + 78);

  setText(SLATE_LIGHT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("TENANT PROFILE", MARGIN + 340, panelY + 22);
  setText([255, 255, 255]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("ANCHOR-GRADE", MARGIN + 340, panelY + 56);
  setText(SLATE_LIGHT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("RECESSION-RESILIENT", MARGIN + 340, panelY + 78);

  setText([255, 255, 255]);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Prepared for: ${sections.cover.preparedFor}`, MARGIN, 490);
  doc.text(
    `Generated: ${new Date(sections.cover.generatedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`,
    MARGIN,
    508,
  );

  coverDisclaimerShield(ctx, {
    disclaimer:
      "This prospectus is a research document prepared by WashBizHub Intelligence. It combines proprietary CLEANBI scoring, public demographic data, and AI-assisted analysis, reviewed under the brand of Nick, a 3rd-generation laundromat owner. It is for informational and educational purposes only and is NOT financial, legal, or real-estate advice. Verify every figure against lease documentation and consult licensed professionals before signing.",
  });

  const { sectionHeader, para, bullet, statGrid } = createLayoutHelpers(ctx, chrome);

  // ---------- EXECUTIVE SUMMARY ----------
  doc.addPage();
  pageChrome(ctx, chrome);
  setText(GOLD);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("THE ANCHOR-TENANT CASE", MARGIN, ctx.y);
  ctx.y += 16;
  setText(TEXT_DARK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  const headLines = doc.splitTextToSize(sections.executiveSummary.headline, CONTENT_W);
  headLines.forEach((line: string) => {
    doc.text(line, MARGIN, ctx.y);
    ctx.y += 23;
  });
  setStroke(GOLD);
  doc.setLineWidth(1.5);
  doc.line(MARGIN, ctx.y, MARGIN + 60, ctx.y);
  ctx.y += 16;
  para(sections.executiveSummary.positioning, { color: SLATE });
  if (sections.executiveSummary.kpis?.length) {
    statGrid(sections.executiveSummary.kpis.map((k) => ({ label: k.label, value: k.value })));
  }

  // ---------- SECTIONS ----------
  const renderNarrative = (
    num: string,
    title: string,
    summary: string,
    points: string[],
    stats?: Array<{ label: string; value: string }>,
  ) => {
    sectionHeader(num, title);
    if (summary) para(summary);
    if (stats?.length) statGrid(stats.map((s) => ({ label: s.label, value: s.value })));
    (points || []).forEach((p) => bullet(p));
  };

  renderNarrative(
    "01",
    "Why a Laundromat is the Lowest-Risk Anchor",
    sections.anchorTenantCase.summary,
    sections.anchorTenantCase.points,
  );
  renderNarrative(
    "02",
    "Demographic Foundation",
    sections.demographicFoundation.summary,
    sections.demographicFoundation.points,
    sections.demographicFoundation.stats,
  );
  renderNarrative(
    "03",
    "Daypart Traffic & Footfall",
    sections.daypartTraffic.summary,
    sections.daypartTraffic.points,
  );
  renderNarrative(
    "04",
    "Recession Resilience",
    sections.recessionResilience.summary,
    sections.recessionResilience.points,
  );
  renderNarrative(
    "05",
    "Lease Economics & Sales per Square Foot",
    sections.leaseEconomics.summary,
    sections.leaseEconomics.points,
    sections.leaseEconomics.stats,
  );
  renderNarrative(
    "06",
    "Utility Infrastructure Value",
    sections.utilityInfrastructure.summary,
    sections.utilityInfrastructure.points,
  );

  // ---------- FOUNDER NOTE ----------
  sectionHeader("07", "A Note from the Founder");
  para(sections.founderNote.body);
  ctx.y += 6;
  setText(TEXT_DARK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("— Nick", MARGIN, ctx.y);
  ctx.y += 16;
  setText(SLATE);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("3rd-Generation Laundromat Owner · Founder, WashBizHub", MARGIN, ctx.y);

  return Buffer.from(doc.output("arraybuffer"));
}
