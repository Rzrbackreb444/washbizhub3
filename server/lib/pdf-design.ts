/**
 * WashBizHub PDF Design System.
 *
 * Single source of truth for the navy/gold "house" style used across every
 * generated PDF (Acquisition Memo, SBA Lender Pack / Lender Narrative,
 * OPL Valuation, Laundromat Plan, CLEANBI Location Report, Enhanced Report).
 *
 * Pure module — no DB, no network, no I/O beyond the bundled logo on disk.
 *
 * Each builder still owns its own jsPDF instance and page sequencing.
 * They call into the helpers exposed here to avoid re-inventing the
 * palette, formatters, cover background, page chrome, section header,
 * stat grid, score bar, bullet, paragraph, kv, disclaimer shield, and
 * preview watermark.
 */
import { jsPDF } from "jspdf";
import * as fs from "fs";
import * as path from "path";

export type RGB = [number, number, number];

// ── Palette ────────────────────────────────────────────────────────────
export const NAVY: RGB = [10, 22, 40];
export const NAVY_DARK: RGB = [6, 14, 28];
export const GOLD: RGB = [200, 166, 97];
export const SLATE: RGB = [71, 85, 105];
export const SLATE_LIGHT: RGB = [148, 163, 184];
export const TEXT_DARK: RGB = [30, 41, 59];
export const RED: RGB = [220, 38, 38];
export const AMBER: RGB = [217, 119, 6];
export const GREEN: RGB = [22, 163, 74];
export const BG_LIGHT: RGB = [248, 250, 252];
export const BORDER_LIGHT: RGB = [226, 232, 240];
export const SHIELD_RED: RGB = [200, 80, 60];
export const WHITE: RGB = [255, 255, 255];

export const PALETTE = {
  NAVY, NAVY_DARK, GOLD, SLATE, SLATE_LIGHT, TEXT_DARK,
  RED, AMBER, GREEN, BG_LIGHT, BORDER_LIGHT, SHIELD_RED, WHITE,
};

export const DEFAULT_DISCLAIMER =
  "This document is a research artifact prepared by WashBizHub Intelligence. " +
  "It combines proprietary scoring, public benchmarks, and AI-assisted analysis. " +
  "It is for informational and educational purposes only and is NOT financial, legal, " +
  "or investment advice. WashBizHub does not act as your advisor or fiduciary. " +
  "You are solely responsible for your own due diligence — verify every number against " +
  "operator-supplied documentation, inspect the property, and consult licensed " +
  "professionals before signing or wiring funds.";

// ── Logo loader (cached) ──────────────────────────────────────────────
let cachedLogo: string | null | undefined;
export function loadLogo(): string | null {
  if (cachedLogo !== undefined) return cachedLogo;
  try {
    const p = path.resolve("public", "wbh-icon.png");
    if (fs.existsSync(p)) {
      cachedLogo = `data:image/png;base64,${fs.readFileSync(p).toString("base64")}`;
      return cachedLogo;
    }
  } catch {
    // ignore
  }
  cachedLogo = null;
  return null;
}

// ── Formatters ────────────────────────────────────────────────────────
/** "$1.23M", "$45k", "$789" — short money for stat cards / headlines. */
export function fmtMoney(n: number): string {
  if (n == null || !isFinite(n)) return "—";
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}k`;
  return `${sign}$${Math.round(abs).toLocaleString()}`;
}
/** "$12,345" — full precision money for ledgers / P&L. */
export function fmtMoneyFull(n: number): string {
  if (n == null || !isFinite(n)) return "—";
  const sign = n < 0 ? "-" : "";
  return `${sign}$${Math.round(Math.abs(n)).toLocaleString()}`;
}
/** Alias for fmtMoney — kept for builder symmetry. */
export const fmtMoneyShort = fmtMoney;
/** "12,345" — integer with thousands separator. */
export function fmtNum(n: number): string {
  if (n == null || !isFinite(n)) return "—";
  return Math.round(n).toLocaleString();
}

// ── Context factory ──────────────────────────────────────────────────
export interface PdfChromeOpts {
  /** Edition tag shown in the header (e.g. "ACQUISITION MEMO"). */
  editionTag: string;
  /** Brand line (left of edition tag, e.g. "WASHBIZHUB INTELLIGENCE"). */
  brand?: string;
  /** Right-side header text (typically the address). Truncated to 60 chars. */
  rightLabel?: string;
  /** Footer left text. Default "washbizhub.com". */
  footerLeft?: string;
  /** Footer center text. Default "Intelligence Powered by KremerCore". */
  footerCenter?: string;
  /** Show "Page N" in footer right. Default true. */
  showPageNumber?: boolean;
}

export interface PdfContext {
  doc: jsPDF;
  PAGE_W: number;
  PAGE_H: number;
  MARGIN: number;
  CONTENT_W: number;
  /** Current page number (1-indexed). Mutated by pageChrome / addContentPage. */
  pageNumber: number;
  /** Current vertical cursor used by the section helpers. */
  y: number;
  setFill: (rgb: RGB) => void;
  setText: (rgb: RGB) => void;
  setStroke: (rgb: RGB) => void;
}

/**
 * Wrap a jsPDF instance so every coordinate, dimension, and line-width
 * argument is interpreted as **points** regardless of the unit the doc
 * was constructed with. Font sizes are always pt in jsPDF so they pass
 * through untouched.
 *
 * For docs already in pt (`scaleFactor === 1`) this is a no-op early
 * return — zero overhead for the 9 existing pt-based generators.
 *
 * For mm/cm/in docs it returns a Proxy that auto-converts on the way
 * in (pt → doc unit) for `rect`, `text`, `line`, `addImage`,
 * `setLineWidth`, `splitTextToSize`, and `pageSize.{getWidth,getHeight}`,
 * and on the way out for `getTextWidth`. This lets the navy/gold chrome
 * helpers stay pt-spec while accepting any-unit docs.
 */
export function asPtDoc(doc: jsPDF): jsPDF {
  const sf = doc.internal.scaleFactor || 1;
  if (Math.abs(sf - 1) < 1e-9) return doc; // already pt — no-op
  const k = 1 / sf; // pt → doc unit multiplier

  const overrides: Record<string, any> = {
    rect: (x: number, y: number, w: number, h: number, style?: string) =>
      style ? doc.rect(x * k, y * k, w * k, h * k, style as any) : doc.rect(x * k, y * k, w * k, h * k),
    text: (text: any, x: number, y: number, opts?: any) =>
      doc.text(text, x * k, y * k, opts),
    line: (x1: number, y1: number, x2: number, y2: number) =>
      doc.line(x1 * k, y1 * k, x2 * k, y2 * k),
    addImage: (data: any, fmt: any, x: number, y: number, w: number, h: number, ...rest: any[]) =>
      (doc as any).addImage(data, fmt, x * k, y * k, w * k, h * k, ...rest),
    setLineWidth: (n: number) => doc.setLineWidth(n * k),
    splitTextToSize: (text: string, maxW: number, opts?: any) =>
      doc.splitTextToSize(text, maxW * k, opts),
    getTextWidth: (t: string) => doc.getTextWidth(t) / k,
    internal: {
      ...doc.internal,
      pageSize: {
        ...doc.internal.pageSize,
        getWidth: () => doc.internal.pageSize.getWidth() / k,
        getHeight: () => doc.internal.pageSize.getHeight() / k,
      },
    },
  };

  return new Proxy(doc, {
    get(target, prop: string) {
      if (prop in overrides) return overrides[prop];
      const v = (target as any)[prop];
      return typeof v === "function" ? v.bind(target) : v;
    },
  }) as jsPDF;
}

/** Convert points to whatever unit a jsPDF doc was constructed with. */
export function ptToDocUnit(pts: number, doc: jsPDF): number {
  return pts / (doc.internal.scaleFactor || 1);
}

/** Convert a value in a doc's native unit back to points. */
export function docUnitToPt(value: number, doc: jsPDF): number {
  return value * (doc.internal.scaleFactor || 1);
}

/**
 * Build a context object. Builders create their own jsPDF doc and pass it
 * in. The context bundles page-size constants and the three color setters
 * so call sites stay terse.
 *
 * The doc is automatically wrapped via `asPtDoc()` so all chrome helpers
 * can use point-based coordinates regardless of the source doc's unit
 * (pt / mm / cm / in). For pt docs this is a no-op.
 */
export function createPdfContext(doc: jsPDF, margin = 48): PdfContext {
  const ptDoc = asPtDoc(doc);
  const PAGE_W = ptDoc.internal.pageSize.getWidth();
  const PAGE_H = ptDoc.internal.pageSize.getHeight();
  const MARGIN = margin;
  return {
    doc: ptDoc,
    PAGE_W,
    PAGE_H,
    MARGIN,
    CONTENT_W: PAGE_W - MARGIN * 2,
    pageNumber: 0,
    y: MARGIN,
    setFill: (rgb) => doc.setFillColor(rgb[0], rgb[1], rgb[2]),
    setText: (rgb) => doc.setTextColor(rgb[0], rgb[1], rgb[2]),
    setStroke: (rgb) => doc.setDrawColor(rgb[0], rgb[1], rgb[2]),
  };
}

// ── Cover ─────────────────────────────────────────────────────────────
export interface CoverOpts {
  editionTag: string;
  brand?: string;
  title: string;
  subtitle?: string;
  /** Render the logo (if available). Default true. */
  showLogo?: boolean;
}

/**
 * Paint the standard navy cover background (full-bleed navy, gold rules at
 * top + bottom, header lockup with logo + brand + edition tag, big title,
 * gold subtitle / address).
 *
 * Caller is responsible for any custom score / value panel that sits in
 * the middle of the cover, and for the disclaimer shield (use
 * `coverDisclaimerShield`) and any "Prepared for" / "Generated" lines.
 *
 * Increments `ctx.pageNumber` to 1 (covers always start as page 1).
 */
export function coverBackground(ctx: PdfContext, opts: CoverOpts): void {
  const { doc, PAGE_W, PAGE_H, MARGIN, CONTENT_W, setFill, setText } = ctx;
  const brand = opts.brand ?? "WASHBIZHUB INTELLIGENCE";
  const showLogo = opts.showLogo !== false;
  const logo = showLogo ? loadLogo() : null;

  ctx.pageNumber = 1;

  setFill(NAVY);
  doc.rect(0, 0, PAGE_W, PAGE_H, "F");
  setFill(GOLD);
  doc.rect(0, 0, PAGE_W, 6, "F");
  doc.rect(0, PAGE_H - 6, PAGE_W, 6, "F");

  if (logo) doc.addImage(logo, "PNG", MARGIN, MARGIN, 32, 32);
  setText(WHITE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(brand, MARGIN + (logo ? 42 : 0), MARGIN + 14);
  setText(GOLD);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(opts.editionTag, MARGIN + (logo ? 42 : 0), MARGIN + 28);

  setText(WHITE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(34);
  doc.text(opts.title, MARGIN, 240);

  if (opts.subtitle) {
    setText(GOLD);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(14);
    const lines = doc.splitTextToSize(opts.subtitle, CONTENT_W);
    doc.text(lines, MARGIN, 270);
  }
}

/**
 * Draw the red "EDUCATIONAL USE ONLY" shield and the slate disclaimer
 * paragraph beneath it, anchored to the bottom of the cover page.
 */
export function coverDisclaimerShield(
  ctx: PdfContext,
  opts: { disclaimer?: string; shieldText?: string } = {},
): void {
  const { doc, PAGE_H, MARGIN, CONTENT_W, setFill, setText } = ctx;
  const shieldY = PAGE_H - 110;
  setFill(SHIELD_RED);
  doc.rect(MARGIN, shieldY, CONTENT_W, 24, "F");
  setText(WHITE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(
    opts.shieldText ?? "EDUCATIONAL USE ONLY — NOT FINANCIAL, LEGAL, OR INVESTMENT ADVICE",
    MARGIN + CONTENT_W / 2,
    shieldY + 16,
    { align: "center" },
  );

  setText(SLATE_LIGHT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const lines = doc.splitTextToSize(opts.disclaimer ?? DEFAULT_DISCLAIMER, CONTENT_W);
  doc.text(lines, MARGIN, PAGE_H - 70);
}

// ── Page chrome ───────────────────────────────────────────────────────
/**
 * Paint the standard content-page chrome: navy band across the top with
 * a gold rule beneath, brand+edition lockup on the left, address-style
 * label on the right, and a footer with `washbizhub.com`, the page
 * number, and the centered "Intelligence Powered by KremerCore" tag.
 *
 * Increments `ctx.pageNumber` and resets `ctx.y` to 64 so callers can
 * start writing content immediately below the header.
 */
export function pageChrome(ctx: PdfContext, opts: PdfChromeOpts): void {
  const { doc, PAGE_W, PAGE_H, MARGIN, setFill, setText } = ctx;
  ctx.pageNumber += 1;

  setFill(NAVY);
  doc.rect(0, 0, PAGE_W, 32, "F");
  setFill(GOLD);
  doc.rect(0, 32, PAGE_W, 2, "F");

  setText(WHITE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  const headerLeft = `${opts.brand ?? "WASHBIZHUB INTELLIGENCE"}  ·  ${opts.editionTag}`;
  doc.text(headerLeft, MARGIN, 20);

  if (opts.rightLabel) {
    setText(GOLD);
    doc.setFontSize(8);
    doc.text(opts.rightLabel.slice(0, 60), PAGE_W - MARGIN, 20, { align: "right" });
  }

  setText(SLATE_LIGHT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(opts.footerLeft ?? "washbizhub.com", MARGIN, PAGE_H - 24);
  if (opts.showPageNumber !== false) {
    doc.text(`Page ${ctx.pageNumber}`, PAGE_W - MARGIN, PAGE_H - 24, { align: "right" });
  }
  doc.setFontSize(7);
  doc.text(
    opts.footerCenter ?? "Intelligence Powered by KremerCore",
    PAGE_W / 2,
    PAGE_H - 24,
    { align: "center" },
  );

  ctx.y = 64;
}

/** Add a fresh content page and paint chrome on it. */
export function addContentPage(ctx: PdfContext, opts: PdfChromeOpts): void {
  ctx.doc.addPage();
  pageChrome(ctx, opts);
}

// ── Layout primitives ────────────────────────────────────────────────
/** Bind layout helpers to a context + chrome configuration. */
export function createLayoutHelpers(ctx: PdfContext, chrome: PdfChromeOpts) {
  const { doc, PAGE_W, PAGE_H, MARGIN, CONTENT_W, setFill, setText, setStroke } = ctx;

  const ensureSpace = (needed: number) => {
    if (ctx.y + needed > PAGE_H - 60) {
      addContentPage(ctx, chrome);
    }
  };

  const sectionHeader = (num: string, title: string) => {
    ensureSpace(50);
    setText(GOLD);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(`SECTION ${num}`, MARGIN, ctx.y);
    ctx.y += 14;
    setText(TEXT_DARK);
    doc.setFontSize(20);
    doc.text(title, MARGIN, ctx.y);
    ctx.y += 8;
    setStroke(GOLD);
    doc.setLineWidth(1.5);
    doc.line(MARGIN, ctx.y, MARGIN + 60, ctx.y);
    ctx.y += 18;
  };

  const para = (text: string, opts?: { color?: RGB; size?: number }) => {
    setText(opts?.color || TEXT_DARK);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(opts?.size || 10);
    const lines = doc.splitTextToSize(text, CONTENT_W);
    lines.forEach((line: string) => {
      ensureSpace(14);
      doc.text(line, MARGIN, ctx.y);
      ctx.y += 13;
    });
    ctx.y += 6;
  };

  const bullet = (text: string, indent = 0) => {
    setText(TEXT_DARK);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(text, CONTENT_W - 16 - indent);
    ensureSpace(14 * lines.length);
    setText(GOLD);
    doc.text("•", MARGIN + indent, ctx.y);
    setText(TEXT_DARK);
    lines.forEach((line: string, i: number) => {
      doc.text(line, MARGIN + indent + 12, ctx.y + i * 13);
    });
    ctx.y += 13 * lines.length + 4;
  };

  const kv = (label: string, value: string) => {
    ensureSpace(28);
    setText(SLATE);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(label.toUpperCase(), MARGIN, ctx.y);
    setText(TEXT_DARK);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(value, MARGIN, ctx.y + 14);
    ctx.y += 30;
  };

  const statGrid = (
    cells: Array<{ label: string; value: string; tint?: RGB }>,
    opts: { cols?: number } = {},
  ) => {
    const cols = opts.cols ?? Math.min(4, cells.length);
    const cellW = (CONTENT_W - (cols - 1) * 8) / cols;
    const cellH = 56;
    ensureSpace(cellH + 8);
    cells.forEach((c, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      if (col === 0 && row > 0) {
        ctx.y += cellH + 8;
        ensureSpace(cellH);
      }
      const x = MARGIN + col * (cellW + 8);
      setFill(BG_LIGHT);
      doc.rect(x, ctx.y, cellW, cellH, "F");
      setStroke(BORDER_LIGHT);
      doc.setLineWidth(0.5);
      doc.rect(x, ctx.y, cellW, cellH);
      setText(SLATE);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(c.label.toUpperCase(), x + 10, ctx.y + 16);
      setText(c.tint || NAVY);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.text(c.value, x + 10, ctx.y + 38);
    });
    ctx.y += cellH + 14;
  };

  const scoreBar = (
    label: string,
    score: number,
    weight: number,
    commentary: string,
    thresholds?: { greenMin?: number; amberMin?: number },
  ) => {
    const greenMin = thresholds?.greenMin ?? 75;
    const amberMin = thresholds?.amberMin ?? 50;
    ensureSpace(54);
    setText(TEXT_DARK);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(label, MARGIN, ctx.y);
    setText(SLATE);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`${score}/100`, PAGE_W - MARGIN, ctx.y, { align: "right" });
    ctx.y += 6;
    setFill([241, 245, 249]);
    doc.rect(MARGIN, ctx.y, CONTENT_W, 6, "F");
    const fillColor: RGB = score >= greenMin ? GREEN : score >= amberMin ? AMBER : RED;
    setFill(fillColor);
    doc.rect(MARGIN, ctx.y, CONTENT_W * (score / 100), 6, "F");
    ctx.y += 14;
    setText(SLATE);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(commentary, CONTENT_W);
    lines.forEach((line: string) => {
      ensureSpace(11);
      doc.text(line, MARGIN, ctx.y);
      ctx.y += 11;
    });
    ctx.y += 6;
  };

  return { ensureSpace, sectionHeader, para, bullet, kv, statGrid, scoreBar };
}

// ── Executive Overview page ──────────────────────────────────────────
/**
 * Render a one-page "Executive Overview" — a Power-BI-style snapshot
 * meant to live between the cover and the first deep section. Mirrors
 * what an analyst would put on slide 1 of a board deck: headline, a
 * KPI strip, and the top "key influencers" / drivers.
 *
 * Caller is responsible for `doc.addPage()` + chrome before calling
 * (this matches the pattern of the rest of the helpers — they paint
 * onto the current page and advance `ctx.y`).
 *
 * Layout (top → bottom):
 *   1. Eyebrow + headline (large)
 *   2. Optional verdict pill (BUY / HOLD / PASS, etc.)
 *   3. Optional subhead paragraph
 *   4. KPI grid (4-6 tiles, gold-tinted by default)
 *   5. "Top drivers" list with score bars
 *   6. Optional one-liner footer note
 */
export interface ExecutiveOverviewOpts {
  eyebrow?: string;
  headline: string;
  subhead?: string;
  verdict?: { label: string; color: RGB };
  kpis: Array<{ label: string; value: string; tint?: RGB }>;
  influencers?: Array<{ label: string; score: number; lift: string }>;
  influencersTitle?: string;
  footerNote?: string;
}

export function executiveOverviewPage(
  ctx: PdfContext,
  opts: ExecutiveOverviewOpts,
): void {
  const { doc, PAGE_W, MARGIN, CONTENT_W, setFill, setText, setStroke } = ctx;

  // 1. Eyebrow
  if (opts.eyebrow) {
    setText(GOLD);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(opts.eyebrow.toUpperCase(), MARGIN, ctx.y);
    ctx.y += 14;
  }

  // 2. Headline
  setText(TEXT_DARK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  const headlineLines = doc.splitTextToSize(opts.headline, CONTENT_W - 120);
  headlineLines.forEach((line: string) => {
    doc.text(line, MARGIN, ctx.y);
    ctx.y += 24;
  });

  // 3. Optional verdict pill (top-right of headline area)
  if (opts.verdict) {
    const pillW = 110;
    const pillH = 36;
    const pillX = PAGE_W - MARGIN - pillW;
    const pillY = ctx.y - 24 - headlineLines.length * 24 + (opts.eyebrow ? 14 : 0);
    setFill(opts.verdict.color);
    doc.rect(pillX, pillY, pillW, pillH, "F");
    setText([255, 255, 255]);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(opts.verdict.label, pillX + pillW / 2, pillY + 23, { align: "center" });
  }

  // Gold rule under headline
  setStroke(GOLD);
  doc.setLineWidth(1.5);
  doc.line(MARGIN, ctx.y, MARGIN + 60, ctx.y);
  ctx.y += 16;

  // 4. Subhead
  if (opts.subhead) {
    setText(SLATE);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const subLines = doc.splitTextToSize(opts.subhead, CONTENT_W);
    subLines.forEach((line: string) => {
      doc.text(line, MARGIN, ctx.y);
      ctx.y += 13;
    });
    ctx.y += 8;
  }

  // 5. KPI grid (use the same statGrid look)
  const cells = opts.kpis;
  const cols = Math.min(cells.length === 5 ? 5 : 4, cells.length);
  const cellGap = 8;
  const cellW = (CONTENT_W - (cols - 1) * cellGap) / cols;
  const cellH = 64;
  cells.forEach((c, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    if (col === 0 && row > 0) ctx.y += cellH + cellGap;
    const x = MARGIN + col * (cellW + cellGap);
    setFill(NAVY);
    doc.rect(x, ctx.y, cellW, cellH, "F");
    setFill(GOLD);
    doc.rect(x, ctx.y, cellW, 2, "F");
    setText(SLATE_LIGHT);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(c.label.toUpperCase(), x + 10, ctx.y + 18);
    setText(c.tint || [255, 255, 255]);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text(c.value, x + 10, ctx.y + 44);
  });
  ctx.y += cellH + 22;

  // 6. Top drivers / Key influencers
  const influencers = opts.influencers ?? [];
  if (influencers.length > 0) {
    setText(GOLD);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(
      (opts.influencersTitle ?? "TOP DRIVERS — WHAT MOVES THE SCORE MOST").toUpperCase(),
      MARGIN,
      ctx.y,
    );
    ctx.y += 16;

    influencers.forEach((inf, idx) => {
      const rowH = 30;
      // Rank pill
      setFill(NAVY);
      doc.rect(MARGIN, ctx.y, 22, 22, "F");
      setText(GOLD);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text(`${idx + 1}`, MARGIN + 11, ctx.y + 15, { align: "center" });

      // Label
      setText(TEXT_DARK);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(inf.label, MARGIN + 32, ctx.y + 10);

      // Current score
      setText(SLATE);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(`Now ${inf.score}/100`, MARGIN + 32, ctx.y + 22);

      // Lift badge (right side)
      const liftText = inf.lift;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      const liftW = doc.getTextWidth(liftText) + 16;
      const liftX = PAGE_W - MARGIN - liftW;
      setFill(GOLD);
      doc.rect(liftX, ctx.y, liftW, 22, "F");
      setText(NAVY);
      doc.text(liftText, liftX + liftW / 2, ctx.y + 15, { align: "center" });

      // Score progress bar underneath
      ctx.y += rowH;
      setFill([241, 245, 249]);
      doc.rect(MARGIN + 32, ctx.y - 4, CONTENT_W - 32, 3, "F");
      const scoreColor: RGB = inf.score >= 75 ? GREEN : inf.score >= 50 ? AMBER : RED;
      setFill(scoreColor);
      doc.rect(MARGIN + 32, ctx.y - 4, (CONTENT_W - 32) * (inf.score / 100), 3, "F");
      ctx.y += 6;
    });
  }

  // 7. Footer note
  if (opts.footerNote) {
    ctx.y += 8;
    setText(SLATE);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    const noteLines = doc.splitTextToSize(opts.footerNote, CONTENT_W);
    noteLines.forEach((line: string) => {
      doc.text(line, MARGIN, ctx.y);
      ctx.y += 11;
    });
  }
}

// ── Watermark ────────────────────────────────────────────────────────
/**
 * Stamp a translucent diagonal "PREVIEW" watermark on the current page.
 * No-op if `enabled` is false.
 */
export function stampWatermark(
  ctx: PdfContext,
  opts: { enabled: boolean; primary?: string; secondary?: string } = { enabled: true },
): void {
  if (!opts.enabled) return;
  const { doc, PAGE_W, PAGE_H, setText } = ctx;
  doc.saveGraphicsState();
  // @ts-ignore - jsPDF GState typing is incomplete
  doc.setGState(new (doc as any).GState({ opacity: 0.18 }));
  setText(RED);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(72);
  doc.text(opts.primary ?? "PREVIEW", PAGE_W / 2, PAGE_H / 2, {
    align: "center",
    angle: 30,
  });
  if (opts.secondary) {
    doc.setFontSize(14);
    doc.text(opts.secondary, PAGE_W / 2, PAGE_H / 2 + 40, {
      align: "center",
      angle: 30,
    });
  }
  doc.restoreGraphicsState();
}
