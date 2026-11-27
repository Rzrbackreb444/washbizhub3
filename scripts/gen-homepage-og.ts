/**
 * Generates the static homepage social-share card (/og-image.png).
 * Navy + gold brand language, 2026 master-hook positioning, pixel-perfect
 * SVG text (no AI-generated lettering — the old card had garbled "CAPEX:
 * SECURED" artifacts). Writes the canonical client/public copy plus the stray
 * public/ duplicates so they stay in sync.
 */
import sharp from "sharp";
import { writeFileSync } from "fs";

const NAVY1 = "#09152B";
const NAVY2 = "#0F1F3D";
const GOLD = "#C8A661";
const WHITE = "#FFFFFF";
const SLATE = "#CBD5E1";
const MUTE = "#64748B";

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${NAVY1}"/>
      <stop offset="100%" stop-color="${NAVY2}"/>
    </linearGradient>
    <linearGradient id="glow" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${GOLD}" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="${GOLD}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="ring" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${GOLD}"/>
      <stop offset="100%" stop-color="#E7C988"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="0" y="0" width="1200" height="6" fill="${GOLD}"/>
  <rect x="0" y="0" width="520" height="630" fill="url(#glow)" opacity="0.10"/>

  <!-- kicker -->
  <text x="80" y="118" font-family="Arial Black, Arial, sans-serif" font-size="22" font-weight="900" fill="${GOLD}" letter-spacing="4">WASHBIZHUB</text>
  <rect x="80" y="132" width="58" height="3" fill="${GOLD}" opacity="0.6"/>

  <!-- headline -->
  <text x="78" y="236" font-family="Arial Black, Arial, sans-serif" font-size="72" font-weight="900" fill="${WHITE}" letter-spacing="-2">Slow consulting</text>
  <text x="78" y="314" font-family="Arial Black, Arial, sans-serif" font-size="72" font-weight="900" fill="${GOLD}" letter-spacing="-2">is dead.</text>

  <!-- subhead -->
  <text x="80" y="374" font-family="Arial, Helvetica, sans-serif" font-size="29" font-weight="700" fill="${WHITE}">Days of work, $2–3K in fees — now seconds.</text>

  <!-- descriptor -->
  <text x="80" y="418" font-family="Arial, Helvetica, sans-serif" font-size="22" fill="${SLATE}">The 17-factor location analysis brokers</text>
  <text x="80" y="448" font-family="Arial, Helvetica, sans-serif" font-size="22" fill="${SLATE}">charge thousands for — by a 3rd-gen operator.</text>

  <!-- badges -->
  <rect x="80" y="486" width="270" height="44" rx="8" fill="${GOLD}"/>
  <text x="101" y="514" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="700" fill="${NAVY1}">CLEANBI · 17 FACTORS</text>
  <rect x="364" y="486" width="224" height="44" rx="8" fill="none" stroke="${GOLD}" stroke-width="2"/>
  <text x="385" y="514" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="600" fill="${GOLD}">3RD-GEN OPERATOR</text>

  <!-- CLEANBI score gauge (upper right) -->
  <circle cx="1010" cy="258" r="142" fill="${GOLD}" opacity="0.04"/>
  <circle cx="1010" cy="258" r="124" fill="none" stroke="#1B2C4A" stroke-width="15"/>
  <circle cx="1010" cy="258" r="124" fill="none" stroke="url(#ring)" stroke-width="15" stroke-linecap="round"
          stroke-dasharray="779" stroke-dashoffset="62" transform="rotate(-90 1010 258)"/>
  <text x="1010" y="222" font-family="Arial, Helvetica, sans-serif" font-size="19" font-weight="700" fill="${SLATE}" text-anchor="middle" letter-spacing="2">CLEANBI SCORE</text>
  <text x="1010" y="300" font-family="Arial Black, Arial, sans-serif" font-size="92" font-weight="900" fill="${WHITE}" text-anchor="middle">92</text>
  <text x="1010" y="338" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="700" fill="${GOLD}" text-anchor="middle">GRADE A · BUY</text>

  <!-- footer -->
  <rect x="0" y="566" width="1200" height="1" fill="${GOLD}" opacity="0.18"/>
  <text x="80" y="602" font-family="Arial, Helvetica, sans-serif" font-size="19" fill="${MUTE}">washbizhub.com · Buy smarter. Underwrite faster. Operate better.</text>
</svg>`;

(async () => {
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9, quality: 92 }).toBuffer();
  const jpg = await sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer();

  const pngTargets = ["client/public/og-image.png", "public/og-image.png"];
  const jpgTargets = ["client/public/og-image.jpg", "public/og-image.jpg"];
  for (const t of pngTargets) writeFileSync(t, png);
  for (const t of jpgTargets) writeFileSync(t, jpg);

  console.log(`og-image.png ${(png.length / 1024).toFixed(0)}KB → ${pngTargets.join(", ")}`);
  console.log(`og-image.jpg ${(jpg.length / 1024).toFixed(0)}KB → ${jpgTargets.join(", ")}`);
})();
