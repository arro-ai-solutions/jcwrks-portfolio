// Rebuilds public/og-image.jpg, the 1200x630 preview card shown when the site
// is linked in texts/socials. Run from the repo root: node scripts/make-og-image.mjs
// It mirrors the homepage hero: Jacob's B&W cutout on white with the soft purple
// glow, the "Freelance Photographer" kicker, his name and signature.
// Text is drawn as vector paths from Inter Tight (scripts/assets, OFL font) so the
// card looks the same on any machine.
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { create } from "fontkitten";

const ROOT = process.cwd();
const W = 1200, H = 630;
const font = create(readFileSync(`${ROOT}/scripts/assets/InterTight-500.ttf`));

// Text -> SVG paths, with optional extra letter spacing (in em).
function textPath(str, size, x, baseline, fill, tracking = 0) {
  const scale = size / font.unitsPerEm;
  let pen = 0, d = "";
  for (const g of font.glyphsForString(str)) {
    const gx = x + pen * scale;
    d += `<path transform="translate(${gx.toFixed(2)} ${baseline}) scale(${scale} ${-scale})" d="${g.path.toSVG()}"/>`;
    pen += g.advanceWidth + tracking * font.unitsPerEm;
  }
  return `<g fill="${fill}">${d}</g>`;
}

// Jacob: tall enough that the card shows head to chest, like the homepage.
const ME_H = 860;
const me = await sharp(`${ROOT}/public/jacob-hero-bw.png`).resize({ height: ME_H }).png().toBuffer();
const meW = (await sharp(me).metadata()).width;
const meLeft = W - meW - 40, meTop = 26;
const meVisible = await sharp(me).extract({ left: 0, top: 0, width: meW, height: H - meTop }).toBuffer();

const glow = await sharp(Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs><radialGradient id="r"><stop offset="0" stop-color="#8b5cf6" stop-opacity="0.26"/><stop offset="0.68" stop-color="#8b5cf6" stop-opacity="0"/></radialGradient></defs>
  <circle cx="${meLeft + meW / 2}" cy="300" r="380" fill="url(#r)"/></svg>`)).blur(40).png().toBuffer();

const overlay = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="b" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0" stop-color="#fff"/><stop offset="0.22" stop-color="#fff"/>
    <stop offset="0.42" stop-color="#fff" stop-opacity="0.78"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <rect x="0" y="${H - 260}" width="${W}" height="260" fill="url(#b)"/>
  <rect x="68" y="412" width="44" height="2" fill="#7c3aed"/>
  ${textPath("FREELANCE PHOTOGRAPHER", 21, 128, 420, "#7c3aed", 0.28)}
  ${textPath("Jacob Combs", 112, 62, 530, "#131316", -0.02)}
</svg>`;

const sig = await sharp(`${ROOT}/public/jacob-signature.png`).resize({ height: 118 }).png().toBuffer();

await sharp({ create: { width: W, height: H, channels: 3, background: "#ffffff" } })
  .composite([
    { input: glow, left: 0, top: 0 },
    { input: meVisible, left: meLeft, top: meTop },
    { input: Buffer.from(overlay), left: 0, top: 0 },
    { input: sig, left: 250, top: 492 },
  ])
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile(`${ROOT}/public/og-image.jpg`);

const m = await sharp(`${ROOT}/public/og-image.jpg`).metadata();
console.log(`og-image.jpg rebuilt: ${m.width}x${m.height}`);
