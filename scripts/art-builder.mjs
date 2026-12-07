#!/usr/bin/env node
/**
 * RAMISA art builder — generates the demo media set (campaign imagery, product art,
 * editorial scenes) as premium SVG artwork in the brand palette.
 *
 * Run: node scripts/art-builder.mjs   → writes public/media/**.svg
 * This is demo artwork. Replace entries in the CMS / catalog with real photography
 * for production (image URLs are plain strings everywhere).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "media");
mkdirSync(path.join(OUT, "products"), { recursive: true });
mkdirSync(path.join(OUT, "campaign"), { recursive: true });
mkdirSync(path.join(OUT, "editorial"), { recursive: true });

/* ---------- shared palette ---------- */
const P = {
  obsidian: "#050608", charcoal: "#1A1D20", midnight: "#0A111D", espresso: "#1F120A",
  silver: "#DCE3EC", pewter: "#7C848E", gunmetal: "#32373E", rim: "#D8CBB8",
  walnut: "#4A2E1B", caramel: "#7D5231", diamond: "#FFFFFF",
};

/* ---------- background tonal washes ---------- */
const BGS = {
  dark: `<radialGradient id="bg" cx="62%" cy="28%" r="95%">
      <stop offset="0" stop-color="${P.gunmetal}"/><stop offset=".55" stop-color="${P.midnight}"/><stop offset="1" stop-color="${P.obsidian}"/>
    </radialGradient>`,
  light: `<radialGradient id="bg" cx="50%" cy="30%" r="100%">
      <stop offset="0" stop-color="#F2F5F9"/><stop offset=".6" stop-color="${P.silver}"/><stop offset="1" stop-color="#9AA5B2"/>
    </radialGradient>`,
  warm: `<radialGradient id="bg" cx="38%" cy="34%" r="100%">
      <stop offset="0" stop-color="#8A5C37"/><stop offset=".55" stop-color="${P.walnut}"/><stop offset="1" stop-color="${P.espresso}"/>
    </radialGradient>`,
};

const METAL = {
  silver: `<linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F4F7FB"/><stop offset=".35" stop-color="${P.silver}"/><stop offset=".55" stop-color="${P.pewter}"/><stop offset=".78" stop-color="#E8EEF5"/><stop offset="1" stop-color="#8C96A3"/>
    </linearGradient>`,
  gold: `<linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#E9D3B2"/><stop offset=".35" stop-color="${P.rim}"/><stop offset=".6" stop-color="${P.caramel}"/><stop offset=".82" stop-color="#D9C49E"/><stop offset="1" stop-color="#6B4326"/>
    </linearGradient>`,
};

const STONE = `<radialGradient id="stone" cx="38%" cy="30%" r="90%">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#DDE9F4"/><stop offset=".8" stop-color="#9FB4CB"/><stop offset="1" stop-color="#5F7stroke290"/>
  </radialGradient>`.replace("#5F7stroke290", "#5F7290");

const defs = (tone, metal) => `<defs>${BGS[tone]}${METAL[metal]}${STONE}
  <linearGradient id="glow" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${tone === "light" ? "#FFFFFF" : P.rim}" stop-opacity=".5"/><stop offset="1" stop-color="${P.rim}" stop-opacity="0"/>
  </linearGradient>
  <filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="18"/></filter>
  <filter id="soft2" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>`;

const frame = (w, h, tone, metal, body, bgExtra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img">
${defs(tone, metal)}
<rect width="${w}" height="${h}" fill="url(#bg)"/>
${bgExtra}
${body}
</svg>`;

/* scene helpers */
const glowSpot = (cx, cy, r, tone) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.72}" fill="${tone === "light" ? "#FFFFFF" : P.rim}" opacity="${tone === "light" ? 0.5 : 0.22}" filter="url(#soft)"/>`;

const dust = (seed, w, h, n = 26) => {
  let s = seed; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = (rnd() * w).toFixed(0), y = (rnd() * h).toFixed(0), r = (rnd() * 2.2 + 0.6).toFixed(1), o = (rnd() * 0.35 + 0.08).toFixed(2);
    out += `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFFFFF" opacity="${o}"/>`;
  }
  return out;
};

/* ---------- stones ---------- */
const kiteStone = (cx, cy, w, h) => {
  const hw = w / 2, hh = h / 2, iw = w * 0.26, ih = h * 0.3;
  return `<g>
    <polygon points="${cx - hw},${cy} ${cx},${cy - hh} ${cx + hw},${cy} ${cx},${cy + hh}" fill="url(#stone)" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="1.4"/>
    <polygon points="${cx - iw},${cy} ${cx},${cy - ih * 1.6} ${cx + iw},${cy} ${cx},${cy + ih}" fill="#F4F9FF" opacity=".85"/>
    <line x1="${cx - hw}" y1="${cy}" x2="${cx + hw}" y2="${cy}" stroke="#FFFFFF" stroke-opacity=".5"/>
    <line x1="${cx}" y1="${cy - hh}" x2="${cx}" y2="${cy + hh}" stroke="#FFFFFF" stroke-opacity=".5"/>
  </g>`;
};

const roundStone = (cx, cy, r) => `<g>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#stone)" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="1.3"/>
  <polygon points="${cx - r * .8},${cy} ${cx},${cy - r * .8} ${cx + r * .8},${cy} ${cx},${cy + r * .8}" fill="#F2F8FF" opacity=".5"/>
  <circle cx="${cx - r * .3}" cy="${cy - r * .35}" r="${r * .22}" fill="#FFFFFF" opacity=".9"/>
</g>`;

const ovalStone = (cx, cy, rx, ry) => `<g>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#stone)" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="1.3"/>
  <ellipse cx="${cx - rx * .28}" cy="${cy - ry * .3}" rx="${rx * .3}" ry="${ry * .22}" fill="#FFFFFF" opacity=".85"/>
</g>`;

const sparkle = (cx, cy, s, o = 0.95) => `<path d="M${cx} ${cy - s} C ${cx + s * .12} ${cy - s * .18} ${cx + s * .18} ${cy - s * .12} ${cx + s} ${cy}
  C ${cx + s * .18} ${cy + s * .12} ${cx + s * .12} ${cy + s * .18} ${cx} ${cy + s}
  C ${cx - s * .12} ${cy + s * .18} ${cx - s * .18} ${cy + s * .12} ${cx - s} ${cy}
  C ${cx - s * .18} ${cy - s * .12} ${cx - s * .12} ${cy - s * .18} ${cx} ${cy - s} Z" fill="#FFFFFF" opacity="${o}"/>`;

/* ---------- jewelry pieces (drawn in a 800x840 product frame) ---------- */
const pieces = {
  /* classic solitaire — front view band + kite stone */
  solitaire(tone = "light", metal = "silver") {
    return frame(800, 840, tone, metal, `
    ${glowSpot(400, 300, 210, tone)}
    <g>
      <ellipse cx="400" cy="610" rx="150" ry="160" fill="none" stroke="url(#metal)" stroke-width="26"/>
      <ellipse cx="400" cy="610" rx="150" ry="160" fill="none" stroke="#FFFFFF" stroke-opacity=".25" stroke-width="2" transform="translate(-8,-6)"/>
      <path d="M330 480 Q400 430 470 480 L400 610 Z" fill="url(#metal)" opacity=".9"/>
      ${kiteStone(400, 402, 150, 170)}
      ${sparkle(352, 330, 26)} ${sparkle(452, 452, 14, 0.7)}
    </g>${dust(7, 800, 840, 22)}`);
  },
  /* eternity band — circle of stones */
  eternity(tone = "dark", metal = "gold") {
    let stones = "";
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 - Math.PI / 2;
      stones += `<circle cx="${(400 + Math.cos(a) * 150).toFixed(1)}" cy="${(560 + Math.sin(a) * 160).toFixed(1)}" r="13" fill="url(#stone)" stroke="#FFF" stroke-opacity=".4"/>`;
    }
    return frame(800, 840, tone, metal, `
    ${glowSpot(400, 560, 230, tone)}
    <ellipse cx="400" cy="560" rx="150" ry="160" fill="none" stroke="url(#metal)" stroke-width="30"/>
    ${stones}${sparkle(400, 400, 24)}${sparkle(545, 640, 13, .6)}${dust(3, 800, 840, 18)}`);
  },
  /* halo ring — round stone in halo */
  halo(tone = "dark", metal = "silver") {
    let halo = "";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      halo += `<circle cx="${(400 + Math.cos(a) * 86).toFixed(1)}" cy="${(360 + Math.sin(a) * 86).toFixed(1)}" r="11" fill="url(#stone)"/>`;
    }
    return frame(800, 840, tone, metal, `
    ${glowSpot(400, 360, 190, tone)}
    <path d="M318 440 Q400 500 482 440 L400 610 Z" fill="url(#metal)"/>
    <ellipse cx="400" cy="610" rx="146" ry="158" fill="none" stroke="url(#metal)" stroke-width="24"/>
    ${halo}${roundStone(400, 360, 58)}${sparkle(376, 336, 20)}${dust(11, 800, 840, 20)}`);
  },
  /* drop earrings — a pair */
  drops(tone = "light", metal = "silver") {
    const one = (x) => `<g transform="translate(${x},0)">
      <circle cx="0" cy="300" r="7" fill="url(#metal)"/>
      <path d="M0 307 C 0 380 0 400 0 430" stroke="url(#metal)" stroke-width="5" fill="none"/>
      ${ovalStone(0, 520, 46, 74)}
      <circle cx="0" cy="430" r="9" fill="url(#metal)"/>
    </g>`;
    return frame(800, 840, tone, metal, `
    ${glowSpot(400, 430, 200, tone)}${one(300)}${one(500)}${sparkle(352, 470, 18)}${sparkle(548, 560, 14, .6)}${dust(5, 800, 840, 20)}`);
  },
  /* studs — single brilliant, top view */
  studs(tone = "dark", metal = "silver") {
    const stud = (x, y, s) => `<g transform="translate(${x},${y})">
      <polygon points="${-s},${0} ${-s * .5},${-s * .87} ${s * .5},${-s * .87} ${s},${0} ${s * .5},${s * .87} ${-s * .5},${s * .87}" fill="url(#stone)" stroke="#FFF" stroke-opacity=".5"/>
      <polygon points="${-s * .55},0 ${-s * .27},${-s * .48} ${s * .27},${-s * .48} ${s * .55},0 ${s * .27},${s * .48} ${-s * .27},${s * .48}" fill="#F4F9FF" opacity=".8"/>
    </g>`;
    return frame(800, 840, tone, metal, `
    ${glowSpot(400, 420, 200, tone)}${stud(330, 400, 78)}${stud(490, 460, 60)}${sparkle(318, 380, 20)}${dust(9, 800, 840, 18)}`);
  },
  /* hoops */
  hoops(tone = "warm", metal = "gold") {
    const hoop = (x, r) => `<g><circle cx="${x}" cy="430" r="${r}" fill="none" stroke="url(#metal)" stroke-width="18"/><circle cx="${x}" cy="${430 - r}" r="7" fill="url(#metal)"/></g>`;
    return frame(800, 840, tone, metal, `
    ${glowSpot(400, 430, 210, tone)}${hoop(310, 108)}${hoop(506, 84)}${sparkle(310, 300, 18, .7)}${dust(13, 800, 840, 16)}`);
  },
  /* pendant necklace — chain arc + pendant */
  pendant(tone = "dark", metal = "silver") {
    return frame(800, 840, tone, metal, `
    ${glowSpot(400, 480, 230, tone)}
    <path d="M180 170 Q 400 330 620 170" fill="none" stroke="url(#metal)" stroke-width="6" stroke-dasharray="1 9" stroke-linecap="round"/>
    <path d="M400 330 L400 380" stroke="url(#metal)" stroke-width="4"/>
    <circle cx="400" cy="392" r="9" fill="url(#metal)"/>
    ${kiteStone(400, 520, 120, 140)}
    ${sparkle(362, 468, 22)}${dust(17, 800, 840, 22)}`);
  },
  /* rope chain necklace */
  chain(tone = "light", metal = "gold") {
    let links = "";
    for (let i = 0; i < 34; i++) {
      const t = i / 33, x = 170 + t * 460, y = 240 + Math.sin(t * Math.PI) * 250;
      links += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="14" ry="20" fill="none" stroke="url(#metal)" stroke-width="7" transform="rotate(${(t * 70 - 35).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
    }
    return frame(800, 840, tone, metal, `${glowSpot(400, 400, 220, tone)}${links}${sparkle(400, 540, 16, .8)}${dust(23, 800, 840, 18)}`);
  },
  /* pearl pendant */
  pearl(tone = "light", metal = "silver") {
    return frame(800, 840, tone, metal, `
    ${glowSpot(400, 440, 220, tone)}
    <path d="M200 190 Q 400 340 600 190" fill="none" stroke="url(#metal)" stroke-width="5" stroke-dasharray="1 8" stroke-linecap="round"/>
    <path d="M400 340 L400 400" stroke="url(#metal)" stroke-width="4"/>
    <circle cx="400" cy="500" r="72" fill="url(#metal)" opacity=".92"/>
    <circle cx="400" cy="500" r="64" fill="none"/>
    <radialGradient id="pearlg" cx="36%" cy="30%" r="90%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#E9EFF6"/><stop offset="1" stop-color="#AEBBCB"/></radialGradient>
    <circle cx="400" cy="500" r="64" fill="url(#pearlg)"/>
    <ellipse cx="372" cy="468" rx="20" ry="12" fill="#FFFFFF" opacity=".95"/>
    ${sparkle(452, 548, 12, .6)}${dust(29, 800, 840, 16)}`);
  },
  /* bangle — wide warm cuff */
  bangle(tone = "warm", metal = "gold") {
    return frame(800, 840, tone, metal, `
    ${glowSpot(400, 520, 240, tone)}
    <ellipse cx="400" cy="520" rx="168" ry="182" fill="none" stroke="url(#metal)" stroke-width="40"/>
    <ellipse cx="400" cy="520" rx="168" ry="182" fill="none" stroke="#FFF" stroke-opacity=".18" stroke-width="3" transform="translate(6,-8)"/>
    <ellipse cx="400" cy="520" rx="146" ry="160" fill="none" stroke="${P.espresso}" stroke-opacity=".55" stroke-width="6"/>
    ${sparkle(560, 380, 18, .7)}${dust(31, 800, 840, 14)}`);
  },
  /* tennis bracelet — arc of stones */
  tennis(tone = "dark", metal = "silver") {
    let stones = "";
    for (let i = 0; i < 13; i++) {
      const a = Math.PI * 0.25 + (i / 12) * Math.PI * 1.5;
      const x = 400 + Math.cos(a) * 180, y = 500 + Math.sin(a) * 190;
      stones += `<rect x="${(x - 15).toFixed(0)}" y="${(y - 15).toFixed(0)}" width="30" height="30" rx="4" fill="url(#stone)" stroke="#FFF" stroke-opacity=".4" transform="rotate(${((a * 180 / Math.PI) + 90).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
    }
    return frame(800, 840, tone, metal, `
    ${glowSpot(400, 520, 230, tone)}
    <path d="M236 560 A 180 190 0 1 1 564 560" fill="none" stroke="url(#metal)" stroke-width="26"/>
    ${stones}${sparkle(238, 556, 18)}${sparkle(562, 556, 14, .6)}${dust(37, 800, 840, 18)}`);
  },
  /* signet band — wide flat band */
  signet(tone = "dark", metal = "gold") {
    return frame(800, 840, tone, metal, `
    ${glowSpot(400, 560, 220, tone)}
    <ellipse cx="400" cy="570" rx="152" ry="162" fill="none" stroke="url(#metal)" stroke-width="34"/>
    <rect x="330" y="372" width="140" height="104" rx="8" fill="url(#metal)"/>
    <rect x="344" y="386" width="112" height="76" rx="5" fill="${P.midnight}" opacity=".28"/>
    ${kiteStone(400, 424, 64, 62)}${dust(41, 800, 840, 14)}`);
  },
};

/* editorial / campaign frames (wide) */
const campaignHero = () => frame(1600, 900, "dark", "silver", `
  ${glowSpot(1040, 330, 340, "dark")}
  <ellipse cx="1040" cy="560" rx="230" ry="248" fill="none" stroke="url(#metal)" stroke-width="40"/>
  <path d="M900 400 Q1040 320 1180 400 L1040 560 Z" fill="url(#metal)" opacity=".92"/>
  ${kiteStone(1040, 316, 210, 240)}
  ${sparkle(950, 210, 36)} ${sparkle(1140, 410, 22, .7)} ${sparkle(870, 520, 16, .5)}
  ${dust(53, 1600, 900, 44)}`);

const campaignStone = () => frame(1600, 900, "dark", "silver", `
  ${glowSpot(800, 430, 300, "dark")}
  <g transform="translate(800 430) rotate(-8)">
    <polygon points="-260,0 0,-190 260,0 0,190" fill="url(#stone)" stroke="#FFF" stroke-opacity=".4" stroke-width="2"/>
    <polygon points="-120,0 0,-88 120,0 0,88" fill="#F2F8FF" opacity=".75"/>
    <line x1="-260" y1="0" x2="260" y2="0" stroke="#FFF" stroke-opacity=".4"/>
    <line x1="0" y1="-190" x2="0" y2="190" stroke="#FFF" stroke-opacity=".4"/>
    ${sparkle(-96, -96, 40)} ${sparkle(120, 60, 24, .7)}
  </g>${dust(61, 1600, 900, 36)}`);

const campaignWide = () => frame(1600, 900, "warm", "gold", `
  ${glowSpot(500, 380, 260, "warm")} ${glowSpot(1120, 470, 240, "warm")}
  <ellipse cx="500" cy="500" rx="150" ry="162" fill="none" stroke="url(#metal)" stroke-width="34"/>
  ${kiteStone(500, 300, 130, 150)}
  <path d="M950 220 Q 1120 300 1290 220" fill="none" stroke="url(#metal)" stroke-width="5" stroke-dasharray="1 9" stroke-linecap="round"/>
  ${kiteStone(1120, 430, 96, 112)}
  ${sparkle(470, 230, 26)} ${sparkle(1090, 380, 20, .7)} ${dust(67, 1600, 900, 30)}`);

const editorialScene = (n) => frame(1200, 900, n % 2 ? "dark" : "warm", n % 2 ? "silver" : "gold", `
  ${glowSpot(600, 320, 300, n % 2 ? "dark" : "warm")}
  <g transform="translate(600 430)">
    <ellipse cx="0" cy="0" rx="200" ry="215" fill="none" stroke="url(#metal)" stroke-width="46"/>
    <ellipse cx="0" cy="0" rx="146" ry="158" fill="none" stroke="${n % 2 ? P.midnight : P.espresso}" stroke-opacity=".5" stroke-width="8"/>
  </g>
  ${kiteStone(600, 170, 150, 170)}
  ${sparkle(545, 90, 30)} ${sparkle(680, 250, 18, .6)} ${dust(71 + n * 7, 1200, 900, 26)}`);

const craftScene = (n) => frame(1200, 900, "warm", "gold", `
  <rect width="1200" height="900" fill="${P.espresso}" opacity=".35"/>
  ${glowSpot(420, 300, 250, "warm")}
  <path d="M0 760 Q 300 640 600 720 T 1200 700 L1200 900 0 900 Z" fill="${P.obsidian}" opacity=".5"/>
  <g transform="translate(430 380)">
    <ellipse cx="0" cy="0" rx="150" ry="160" fill="none" stroke="url(#metal)" stroke-width="30"/>
    ${kiteStone(0, -140, 100, 120)}
  </g>
  <g transform="translate(760 430) rotate(24)">
    <path d="M-120 -30 Q 0 -70 120 -30 L 110 -12 Q 0 -48 -110 -12 Z" fill="url(#metal)"/>
    <path d="M-120 -30 Q -170 -6 -150 40 L -110 12 Q -122 -14 -108 -22 Z" fill="url(#metal)" opacity=".8"/>
    ${roundStone(60, -52, 26)}
  </g>
  ${sparkle(700, 210, 22, .8)} ${dust(83 + n * 11, 1200, 900, 20)}`);

/* ---------- manifest ---------- */
const files = {
  "campaign/hero-solitaire.svg": campaignHero(),
  "campaign/hero-stone.svg": campaignStone(),
  "campaign/hero-collection.svg": campaignWide(),
  "editorial/editorial-1.svg": editorialScene(1),
  "editorial/editorial-2.svg": editorialScene(2),
  "editorial/editorial-3.svg": editorialScene(3),
  "editorial/craft-1.svg": craftScene(1),
  "editorial/craft-2.svg": craftScene(2),
  "editorial/craft-3.svg": craftScene(3),
  "products/ring-solitaire.svg": pieces.solitaire("light"),
  "products/ring-solitaire-midnight.svg": pieces.solitaire("dark"),
  "products/ring-eternity.svg": pieces.eternity("dark", "gold"),
  "products/ring-halo.svg": pieces.halo("dark"),
  "products/ring-signet.svg": pieces.signet("dark", "gold"),
  "products/earrings-drops.svg": pieces.drops("light"),
  "products/earrings-studs.svg": pieces.studs("dark"),
  "products/earrings-hoops.svg": pieces.hoops("warm", "gold"),
  "products/necklace-pendant.svg": pieces.pendant("dark"),
  "products/necklace-chain.svg": pieces.chain("light", "gold"),
  "products/necklace-pearl.svg": pieces.pearl("light"),
  "products/bangle-cuff.svg": pieces.bangle("warm", "gold"),
  "products/bangle-sleek.svg": pieces.bangle("dark", "silver"),
  "products/bracelet-tennis.svg": pieces.tennis("dark"),
  "products/bracelet-tennis-gold.svg": pieces.tennis("warm", "gold"),
};

for (const [rel, svg] of Object.entries(files)) {
  writeFileSync(path.join(OUT, rel), svg.replace(/\n\s+/g, "\n"));
  console.log("wrote", rel);
}
console.log(`\n${Object.keys(files).length} assets → public/media/`);
