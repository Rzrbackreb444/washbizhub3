import type { Request, Response } from "express";
import sharp from "sharp";

// Simple in-memory PNG cache (24h). OG images are deterministic per query
// string, so we can safely memoize without invalidation.
const PNG_CACHE = new Map<string, { buf: Buffer; ts: number }>();
const PNG_TTL_MS = 24 * 60 * 60 * 1000;
const PNG_CACHE_MAX = 500;

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if ((current + " " + word).trim().length > maxChars && current.length > 0) {
      lines.push(current.trim());
      current = word;
    } else {
      current = (current + " " + word).trim();
    }
  }
  if (current) lines.push(current.trim());
  return lines.slice(0, 3);
}

const GRADE_COLORS: Record<string, string> = {
  A: "#22C55E",
  B: "#A3E635",
  C: "#FBBF24",
  NW: "#C8A661",
};

const GRADE_LABELS: Record<string, string> = {
  A: "Excellent",
  B: "Strong",
  C: "Fair",
  NW: "Needs Work",
};

const GRADE_DEFAULT_SCORE: Record<string, number> = {
  A: 92,
  B: 82,
  C: 72,
  NW: 55,
};

const navy = "#09152B";
const gold = "#C8A661";
const teal = "#2BB5B2";

function barColor(v: number): string {
  return v >= 90 ? "#22C55E" : v >= 80 ? "#A3E635" : "#FBBF24";
}

/**
 * Renders an accurate iPhone mockup (dynamic island, 9:41 status bar, CLEANBI
 * result with score ring + factor bars + locked CTA) as an SVG group, anchored
 * at (x, y). This is the same visual language as the live <HeroCleanbiPhone />
 * component — baked into the OG image so social-link previews show the phone.
 */
function phoneSvg(
  x: number,
  y: number,
  opts: { grade: string; score: number; gradeLabel: string; gradeColor: string; address: string },
): string {
  const W = 280;
  const H = 550;
  const sx = x + 11; // screen left
  const sy = y + 11; // screen top
  const sw = W - 22; // screen width (258)
  const cx = sx + sw / 2; // screen center x (950 when x=810)
  const cl = sx + 18; // content left
  const cr = sx + sw - 18; // content right

  // status bar icons (right-aligned within content)
  const battX = cr - 18;
  const wifiX = battX - 16;
  const sigX = wifiX - 16;
  const statusY = 84;

  const signalBars = [4, 6, 8, 10]
    .map((h, i) => `<rect x="${sigX + i * 4}" y="${statusY - 1 - h}" width="2.6" height="${h}" rx="0.8" fill="#FFFFFF" opacity="0.9"/>`)
    .join("");

  const wifi = `
    <circle cx="${wifiX + 6}" cy="${statusY - 1}" r="1.1" fill="#FFFFFF" opacity="0.9"/>
    <path d="M ${wifiX + 3} ${statusY - 3} A 4 4 0 0 1 ${wifiX + 9} ${statusY - 3}" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" opacity="0.9"/>
    <path d="M ${wifiX + 0.5} ${statusY - 5} A 7 7 0 0 1 ${wifiX + 11.5} ${statusY - 5}" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" opacity="0.9"/>`;

  const battery = `
    <rect x="${battX}" y="${statusY - 9}" width="18" height="9" rx="2" fill="none" stroke="#FFFFFF" stroke-width="1" opacity="0.85"/>
    <rect x="${battX + 2}" y="${statusY - 7}" width="11" height="5" rx="1" fill="#FFFFFF" opacity="0.9"/>
    <rect x="${battX + 18.6}" y="${statusY - 6.5}" width="1.6" height="4" rx="0.8" fill="#FFFFFF" opacity="0.6"/>`;

  // score ring
  const RING_R = 34;
  const ringCx = cl + 16;
  const ringCy = 214;
  const ringCirc = 2 * Math.PI * RING_R;
  const ringOff = ringCirc * (1 - opts.score / 100);

  // factor bars
  const trackX = cl + 100;
  const trackW = cr - trackX - 26;
  const visible = [
    { label: "Renter Density", value: 94 },
    { label: "Low Competition", value: 88 },
  ];
  const locked = ["Median Income", "Foot Traffic"];

  const visibleRows = visible
    .map((f, i) => {
      const rowY = 296 + i * 30;
      const fillW = (trackW * f.value) / 100;
      const c = barColor(f.value);
      return `
      <text x="${cl}" y="${rowY + 3}" font-family="Arial, Helvetica, sans-serif" font-size="11" fill="#FFFFFF" opacity="0.5">${f.label}</text>
      <rect x="${trackX}" y="${rowY - 3}" width="${trackW}" height="6" rx="3" fill="#FFFFFF" opacity="0.08"/>
      <rect x="${trackX}" y="${rowY - 3}" width="${fillW}" height="6" rx="3" fill="${c}"/>
      <text x="${cr}" y="${rowY + 4}" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="700" fill="#FFFFFF" opacity="0.75">${f.value}</text>`;
    })
    .join("");

  const lockedRows = locked
    .map((label, i) => {
      const rowY = 356 + i * 30;
      return `
      <g opacity="0.28">
        <text x="${cl}" y="${rowY + 3}" font-family="Arial, Helvetica, sans-serif" font-size="11" fill="#FFFFFF">${label}</text>
        <rect x="${trackX}" y="${rowY - 3}" width="${trackW}" height="6" rx="3" fill="#FFFFFF" opacity="0.5"/>
        <text x="${cr}" y="${rowY + 4}" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="700" fill="#FFFFFF">??</text>
      </g>`;
    })
    .join("");

  // locked pill (centered over the locked rows)
  const pillLabel = "13 MORE DATA POINTS LOCKED";
  const pillW = pillLabel.length * 6.0 + 40;
  const pillX = cx - pillW / 2;
  const pillY = 359;
  const lockedPill = `
    <rect x="${pillX}" y="${pillY}" width="${pillW}" height="26" rx="13" fill="#09152B" opacity="0.9"/>
    <rect x="${pillX}" y="${pillY}" width="${pillW}" height="26" rx="13" fill="none" stroke="${gold}" stroke-width="1" opacity="0.55"/>
    <rect x="${pillX + 14}" y="${pillY + 9.5}" width="7" height="6" rx="1.4" fill="${gold}"/>
    <path d="M ${pillX + 15.2} ${pillY + 9.5} v -2 a 2.3 2.3 0 0 1 4.6 0 v 2" fill="none" stroke="${gold}" stroke-width="1.2"/>
    <text x="${pillX + 28}" y="${pillY + 17.5}" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="700" fill="${gold}" letter-spacing="0.5">${pillLabel}</text>`;

  // CTA button
  const ctaY = 440;
  const ctaLabel = `Unlock 13 Hidden Factors`;

  // address — shrink font for long strings so nothing truncates
  const addrLen = opts.address.length;
  const addrFont = addrLen > 34 ? 9 : addrLen > 28 ? 10 : 11.5;

  return `
  <!-- soft glow behind phone -->
  <ellipse cx="${x + W / 2}" cy="${y + H / 2}" rx="200" ry="240" fill="${gold}" opacity="0.05"/>

  <!-- phone body -->
  <rect x="${x}" y="${y}" width="${W}" height="${H}" rx="46" fill="#141418"/>
  <rect x="${x}" y="${y}" width="${W}" height="${H}" rx="46" fill="none" stroke="#2c2c31" stroke-width="2"/>
  <rect x="${x + 1.5}" y="${y + 1.5}" width="${W - 3}" height="${H - 3}" rx="44" fill="none" stroke="#000000" stroke-width="1" opacity="0.4"/>

  <!-- side buttons -->
  <rect x="${x - 2}" y="${y + 120}" width="2" height="30" rx="1" fill="#2c2c31"/>
  <rect x="${x - 2}" y="${y + 160}" width="2" height="52" rx="1" fill="#2c2c31"/>
  <rect x="${x + W}" y="${y + 150}" width="2" height="74" rx="1" fill="#2c2c31"/>

  <!-- screen -->
  <clipPath id="screenClip"><rect x="${sx}" y="${sy}" width="${sw}" height="${H - 22}" rx="38"/></clipPath>
  <g clip-path="url(#screenClip)">
    <rect x="${sx}" y="${sy}" width="${sw}" height="${H - 22}" fill="${navy}"/>
    <rect x="${sx}" y="${sy}" width="${sw}" height="${H - 22}" fill="url(#screenGlow)"/>

    <!-- dynamic island -->
    <rect x="${cx - 36}" y="${sy + 11}" width="72" height="22" rx="11" fill="#000000"/>

    <!-- status bar -->
    <text x="${cl}" y="${statusY}" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">9:41</text>
    ${signalBars}
    ${wifi}
    ${battery}

    <!-- live label -->
    <circle cx="${cl + 3}" cy="${108}" r="3" fill="${teal}"/>
    <text x="${cl + 13}" y="${112}" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="700" fill="#FFFFFF" opacity="0.5" letter-spacing="1.5">LIVE CLEANBI REPORT</text>

    <!-- address pill -->
    <rect x="${cl}" y="${124}" width="${cr - cl}" height="34" rx="8" fill="#FFFFFF" opacity="0.04"/>
    <rect x="${cl}" y="${124}" width="${cr - cl}" height="34" rx="8" fill="none" stroke="#FFFFFF" stroke-width="1" opacity="0.06"/>
    <circle cx="${cl + 14}" cy="${139}" r="4" fill="none" stroke="${teal}" stroke-width="1.4" opacity="0.8"/>
    <circle cx="${cl + 14}" cy="${139}" r="1.4" fill="${teal}"/>
    <text x="${cl + 26}" y="${145}" font-family="Arial, Helvetica, sans-serif" font-size="${addrFont}" fill="#FFFFFF" opacity="0.7">${opts.address}</text>

    <!-- score ring -->
    <circle cx="${ringCx}" cy="${ringCy}" r="${RING_R}" fill="none" stroke="#FFFFFF" stroke-width="5" opacity="0.08"/>
    <circle cx="${ringCx}" cy="${ringCy}" r="${RING_R}" fill="none" stroke="${opts.gradeColor}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${ringCirc.toFixed(1)}" stroke-dashoffset="${ringOff.toFixed(1)}" transform="rotate(-90 ${ringCx} ${ringCy})"/>
    <text x="${ringCx}" y="${ringCy + 4}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="26" font-weight="900" fill="#FFFFFF">${opts.score}</text>
    <text x="${ringCx}" y="${ringCy + 18}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#FFFFFF" opacity="0.35" letter-spacing="1">OF 100</text>

    <!-- grade -->
    <text x="${ringCx + 56}" y="${ringCy - 2}" font-family="Arial Black, Arial, sans-serif" font-size="${opts.grade === "NW" ? 26 : 40}" font-weight="900" fill="${opts.gradeColor}">${opts.grade}</text>
    <text x="${ringCx + 56 + (opts.grade === "NW" ? 46 : 34)}" y="${ringCy - 8}" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="700" fill="${opts.gradeColor}" opacity="0.85" letter-spacing="0.5">${opts.gradeLabel.toUpperCase()}</text>
    <text x="${ringCx + 56}" y="${ringCy + 16}" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#FFFFFF" opacity="0.4">High renter density, low</text>
    <text x="${ringCx + 56}" y="${ringCy + 30}" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#FFFFFF" opacity="0.4">competition corridor</text>

    <!-- factor bars -->
    ${visibleRows}
    ${lockedRows}
    ${lockedPill}

    <!-- CTA -->
    <rect x="${cl}" y="${ctaY}" width="${cr - cl}" height="42" rx="10" fill="${gold}"/>
    <text x="${cx}" y="${ctaY + 26}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="13" font-weight="700" fill="${navy}">${ctaLabel}</text>

    <!-- inner footer -->
    <text x="${cx}" y="${505}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#FFFFFF" opacity="0.35" letter-spacing="0.5">17-factor location intelligence</text>
  </g>`;
}

/**
 * Renders a clean "no phone" layout — wider text column, abstract geometric
 * decoration on the right. Use for non-CLEANBI pages (funding, blog, etc.)
 * by passing nophone=1 to /api/og-image.
 */
function nophoneSvg(
  title: string,
  sub: string,
  badge?: string | null,
): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const safeTitle = esc(title || "WashBizHub");
  const safeSub = esc(sub || "The #1 Laundromat Industry Platform");
  const safeBadge = badge ? esc(badge) : null;

  const titleLines = wrapText(safeTitle, 30);
  const subLines = wrapText(safeSub, 40);

  const titleStartY = titleLines.length === 1 ? 260 : titleLines.length === 2 ? 224 : 198;
  const titleLineHeight = 60;
  const subStartY = titleStartY + titleLines.length * titleLineHeight + 22;

  const titleElements = titleLines
    .map((line, i) =>
      `<text x="72" y="${titleStartY + i * titleLineHeight}" font-family="Arial Black, Arial, sans-serif" font-size="52" font-weight="900" fill="#FFFFFF" letter-spacing="-1">${line}</text>`
    )
    .join("\n    ");

  const subElements = subLines
    .map((line, i) =>
      `<text x="72" y="${subStartY + i * 36}" font-family="Arial, Helvetica, sans-serif" font-size="26" fill="#CBD5E1" font-weight="400">${line}</text>`
    )
    .join("\n    ");

  const badgeY = 492;
  let badgeEl = "";
  if (safeBadge) {
    const bw = safeBadge.length * 13 + 36;
    badgeEl = `<rect x="72" y="${badgeY}" width="${bw}" height="42" rx="8" fill="#C8A661"/>
    <text x="90" y="${badgeY + 28}" font-family="Arial, Helvetica, sans-serif" font-size="19" font-weight="700" fill="#09152B">${safeBadge}</text>`;
  }

  // Abstract geometric decoration (right side ~x=760–1200)
  const dec = `
  <!-- outer glow ring -->
  <circle cx="1000" cy="315" r="220" fill="#C8A661" opacity="0.025"/>
  <circle cx="1000" cy="315" r="170" fill="none" stroke="#C8A661" stroke-width="1.5" opacity="0.07"/>
  <circle cx="1000" cy="315" r="110" fill="#C8A661" opacity="0.04"/>
  <circle cx="1000" cy="315" r="62"  fill="none" stroke="#C8A661" stroke-width="2" opacity="0.12"/>
  <circle cx="1000" cy="315" r="22"  fill="#C8A661" opacity="0.18"/>
  <!-- accent dots -->
  <circle cx="870"  cy="160" r="5"   fill="#C8A661" opacity="0.35"/>
  <circle cx="1130" cy="175" r="3.5" fill="#C8A661" opacity="0.25"/>
  <circle cx="840"  cy="465" r="6"   fill="#C8A661" opacity="0.2"/>
  <circle cx="1150" cy="445" r="4"   fill="#C8A661" opacity="0.3"/>
  <circle cx="1040" cy="490" r="3"   fill="#C8A661" opacity="0.18"/>
  <!-- tick marks on inner ring -->
  ${[0, 45, 90, 135, 180, 225, 270, 315].map(deg => {
    const rad = (deg * Math.PI) / 180;
    const r1 = 55, r2 = 70;
    const x1 = 1000 + r1 * Math.cos(rad), y1 = 315 + r1 * Math.sin(rad);
    const x2 = 1000 + r2 * Math.cos(rad), y2 = 315 + r2 * Math.sin(rad);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#C8A661" stroke-width="1" opacity="0.2"/>`;
  }).join("\n  ")}`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#09152B;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#0F1F3D;stop-opacity:1" />
    </linearGradient>
    <linearGradient id="glow" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#C8A661;stop-opacity:0.5" />
      <stop offset="100%" style="stop-color:#C8A661;stop-opacity:0" />
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="0" y="0" width="1200" height="6" fill="#C8A661"/>
  <rect x="0" y="0" width="700" height="630" fill="url(#glow)" opacity="0.07"/>

  <text x="72" y="120" font-family="Arial Black, Arial, sans-serif" font-size="22" font-weight="900" fill="#C8A661" letter-spacing="3">WASHBIZHUB.COM</text>
  <rect x="72" y="132" width="60" height="3" fill="#C8A661" opacity="0.5"/>

  ${titleElements}
  ${subElements}
  ${badgeEl}
  ${dec}

  <rect x="0" y="556" width="760" height="1" fill="#C8A661" opacity="0.15"/>
  <text x="72" y="592" font-family="Arial, Helvetica, sans-serif" font-size="18" fill="#64748B">washbizhub.com · laundromat business intelligence</text>
</svg>`;
}

export function generateOgImageSvg(
  title: string,
  sub: string,
  badge?: string,
  grade?: string,
  metric?: string,
  nophone?: boolean,
): string {
  if (nophone) {
    return nophoneSvg(title, sub, badge);
  }
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const safeTitle = esc(title || "WashBizHub");
  const safeSub = esc(sub || "The #1 Laundromat Industry Platform");
  const safeBadge = badge ? esc(badge) : null;
  const safeGrade = grade ? esc(grade.toUpperCase()) : null;
  const safeMetric = metric ? esc(metric) : null;

  // Phone content — reflects the result when a grade is supplied, otherwise the
  // canonical demo result (matches the live homepage hero phone).
  const hasResult = !!safeGrade;
  const phoneGrade = safeGrade && GRADE_COLORS[safeGrade] ? safeGrade : "A";
  const phoneColor = GRADE_COLORS[phoneGrade] || "#22C55E";
  const phoneLabel = GRADE_LABELS[phoneGrade] || "Excellent";
  let phoneScore = GRADE_DEFAULT_SCORE[phoneGrade] ?? 92;
  if (safeMetric) {
    const m = safeMetric.match(/\d{1,3}/);
    if (m) phoneScore = Math.max(0, Math.min(100, parseInt(m[0], 10)));
  }
  const phoneAddress = hasResult ? safeSub : "4521 W Irving Park Rd, Chicago, IL";

  // Left text column (narrower now that the phone occupies the right side).
  const titleLines = wrapText(safeTitle, 22);
  const subLines = wrapText(safeSub, 30);

  const titleStartY = titleLines.length === 1 ? 250 : titleLines.length === 2 ? 214 : 188;
  const titleLineHeight = 56;
  const subStartY = titleStartY + titleLines.length * titleLineHeight + 22;

  const titleElements = titleLines
    .map(
      (line, i) =>
        `<text x="64" y="${titleStartY + i * titleLineHeight}" font-family="Arial Black, Arial, sans-serif" font-size="46" font-weight="900" fill="#FFFFFF" letter-spacing="-1">${line}</text>`
    )
    .join("\n    ");

  const subElements = subLines
    .map(
      (line, i) =>
        `<text x="64" y="${subStartY + i * 34}" font-family="Arial, Helvetica, sans-serif" font-size="25" fill="#CBD5E1" font-weight="400">${line}</text>`
    )
    .join("\n    ");

  const badgeY = 488;
  let badgeEl = "";
  let nextBadgeX = 64;

  if (safeBadge) {
    const bw = safeBadge.length * 13 + 36;
    badgeEl += `<rect x="${nextBadgeX}" y="${badgeY}" width="${bw}" height="42" rx="8" fill="#C8A661"/>
    <text x="${nextBadgeX + 18}" y="${badgeY + 28}" font-family="Arial, Helvetica, sans-serif" font-size="19" font-weight="700" fill="#09152B">${safeBadge}</text>`;
    nextBadgeX += bw + 12;
  }

  if (safeGrade) {
    const gc = GRADE_COLORS[safeGrade] || GRADE_COLORS.NW;
    const gLabel = safeGrade === "NW" ? "Needs Work" : `Grade ${safeGrade}`;
    const gw = gLabel.length * 13 + 36;
    badgeEl += `\n    <rect x="${nextBadgeX}" y="${badgeY}" width="${gw}" height="42" rx="8" fill="${gc}"/>
    <text x="${nextBadgeX + 18}" y="${badgeY + 28}" font-family="Arial, Helvetica, sans-serif" font-size="19" font-weight="700" fill="#09152B">${gLabel}</text>`;
    nextBadgeX += gw + 12;
  }

  if (safeMetric) {
    const mw = safeMetric.length * 12 + 36;
    badgeEl += `\n    <rect x="${nextBadgeX}" y="${badgeY}" width="${mw}" height="42" rx="8" fill="none" stroke="#C8A661" stroke-width="2"/>
    <text x="${nextBadgeX + 18}" y="${badgeY + 28}" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="600" fill="#C8A661">${safeMetric}</text>`;
  }

  const phone = phoneSvg(810, 40, {
    grade: phoneGrade,
    score: phoneScore,
    gradeLabel: phoneLabel,
    gradeColor: phoneColor,
    address: phoneAddress,
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#09152B;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#0F1F3D;stop-opacity:1" />
    </linearGradient>
    <linearGradient id="glow" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#C8A661;stop-opacity:0.6" />
      <stop offset="100%" style="stop-color:#C8A661;stop-opacity:0" />
    </linearGradient>
    <radialGradient id="screenGlow" cx="50%" cy="0%" r="80%">
      <stop offset="0%" style="stop-color:#11244a;stop-opacity:0.9" />
      <stop offset="100%" style="stop-color:#09152B;stop-opacity:0" />
    </radialGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="0" y="0" width="1200" height="6" fill="#C8A661"/>
  <rect x="0" y="0" width="500" height="630" fill="url(#glow)" opacity="0.08"/>

  <text x="64" y="120" font-family="Arial Black, Arial, sans-serif" font-size="22" font-weight="900" fill="#C8A661" letter-spacing="3">WASHBIZHUB.COM</text>
  <rect x="64" y="132" width="60" height="3" fill="#C8A661" opacity="0.5"/>

  ${titleElements}

  ${subElements}

  ${badgeEl}

  ${phone}

  <rect x="0" y="556" width="760" height="1" fill="#C8A661" opacity="0.15"/>
  <text x="64" y="592" font-family="Arial, Helvetica, sans-serif" font-size="18" fill="#64748B">washbizhub.com · 17-factor laundromat location intelligence</text>
</svg>`;
}

export function registerOgImageRoute(app: any): void {
  app.get("/api/og-image", async (req: Request, res: Response) => {
    const title = String(req.query.title || "WashBizHub");
    const sub = String(req.query.sub || "The #1 Laundromat Industry Platform");
    const badge = req.query.badge ? String(req.query.badge) : undefined;
    const grade = req.query.grade ? String(req.query.grade) : undefined;
    const metric = req.query.metric ? String(req.query.metric) : undefined;
    // nophone=1 → clean geometric layout (no CLEANBI phone); for funding/blog/etc.
    const nophone = req.query.nophone === "1" || req.query.nophone === "true";
    // Default to PNG — Facebook/LinkedIn/Twitter strip SVG OG images.
    const format = String(req.query.format || "png").toLowerCase();

    const svg = generateOgImageSvg(title, sub, badge, grade, metric, nophone);

    if (format === "svg") {
      res.setHeader("Content-Type", "image/svg+xml");
      res.setHeader("Cache-Control", "public, max-age=86400, immutable");
      res.removeHeader("Set-Cookie");
      return res.send(svg);
    }

    // PNG path — render once, cache for 24h
    const cacheKey = req.originalUrl;
    const hit = PNG_CACHE.get(cacheKey);
    if (hit && Date.now() - hit.ts < PNG_TTL_MS) {
      res.setHeader("Content-Type", "image/png");
      res.setHeader("Cache-Control", "public, max-age=86400, immutable");
      res.removeHeader("Set-Cookie");
      return res.send(hit.buf);
    }

    try {
      const pngBuffer = await sharp(Buffer.from(svg))
        .resize(1200, 630, { fit: "cover" })
        .png({ compressionLevel: 9, quality: 90 })
        .toBuffer();

      // Bound the cache
      if (PNG_CACHE.size >= PNG_CACHE_MAX) {
        const oldest = [...PNG_CACHE.entries()].sort((a, b) => a[1].ts - b[1].ts)[0];
        if (oldest) PNG_CACHE.delete(oldest[0]);
      }
      PNG_CACHE.set(cacheKey, { buf: pngBuffer, ts: Date.now() });

      res.setHeader("Content-Type", "image/png");
      res.setHeader("Cache-Control", "public, max-age=86400, immutable");
      res.removeHeader("Set-Cookie");
      res.send(pngBuffer);
    } catch (err) {
      console.error("[og-image] PNG render failed, falling back to SVG:", err);
      res.setHeader("Content-Type", "image/svg+xml");
      res.send(svg);
    }
  });
}
