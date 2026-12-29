import fs from "node:fs";
import path from "node:path";

import sharp from "sharp";

/**
 * Renders the mascot artwork into every icon asset the app uses:
 *   public/mascot/sidekick.svg -> public/mascot/sidekick.png (512px, transparent)
 *   mascot on a violet tile    -> src/app/icon.png (256px), src/app/favicon.ico
 *   full-bleed tile            -> src/app/apple-icon.png (180px)
 *   installable PWA icons      -> public/icons/icon-192.png, icon-512.png,
 *                                 icon-maskable-512.png
 *
 * Usage: npm run mascot:build
 */
const root = process.cwd();
const svgPath = path.join(root, "public/mascot/sidekick.svg");
const pngPath = path.join(root, "public/mascot/sidekick.png");
const iconPath = path.join(root, "src/app/icon.png");
const appleIconPath = path.join(root, "src/app/apple-icon.png");
const iconsDir = path.join(root, "public/icons");

const svg = fs.readFileSync(svgPath, "utf8");
const mascotPng = await sharp(Buffer.from(svg), { density: 144 })
  .resize(512, 512, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();
fs.writeFileSync(pngPath, mascotPng);

const tileDefs = `<defs>
    <linearGradient id="bg" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%" stop-color="#D7C2FF"/>
      <stop offset="45%" stop-color="#A680FA"/>
      <stop offset="100%" stop-color="#6A3FD3"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="34%" r="60%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
  </defs>`;

// The favicon is the mascot on a rounded violet tile, echoing the reference icons.
const roundedTileSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  ${tileDefs}
  <rect x="8" y="8" width="240" height="240" rx="62" fill="url(#bg)"/>
  <rect x="8" y="8" width="240" height="240" rx="62" fill="url(#glow)"/>
  <rect x="10" y="10" width="236" height="236" rx="60" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="2"/>
</svg>`;

// Full-bleed tile for installable icons: the platform applies its own mask, so
// there are no transparent corners. The mascot sits safely inside the maskable
// safe zone (the central 80% circle).
const fullTileSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  ${tileDefs}
  <rect width="256" height="256" fill="url(#bg)"/>
  <rect width="256" height="256" fill="url(#glow)"/>
</svg>`;

async function composeIcon(tileSvg, mascotSize, top) {
  const tile = await sharp(Buffer.from(tileSvg)).png().toBuffer();
  const mascot = await sharp(mascotPng)
    .resize(mascotSize, mascotSize, { fit: "contain" })
    .png()
    .toBuffer();
  const left = Math.round((256 - mascotSize) / 2);
  return sharp(tile)
    .composite([{ input: mascot, left, top }])
    .png()
    .toBuffer();
}

const roundedIcon = await composeIcon(roundedTileSvg, 224, 22);
fs.writeFileSync(iconPath, roundedIcon);

// Opaque, full-bleed variants for home-screen / PWA installation.
const fullIcon = await composeIcon(fullTileSvg, 184, 38);
const maskableIcon = await composeIcon(fullTileSvg, 160, 48);

fs.mkdirSync(iconsDir, { recursive: true });

async function writePng(source, target, size) {
  const buffer = size
    ? await sharp(source).resize(size, size).png().toBuffer()
    : source;
  fs.writeFileSync(target, buffer);
  return buffer.length;
}

const written = [];
written.push([
  "public/icons/icon-192.png",
  await writePng(fullIcon, path.join(iconsDir, "icon-192.png"), 192),
]);
written.push([
  "public/icons/icon-512.png",
  await writePng(fullIcon, path.join(iconsDir, "icon-512.png"), 512),
]);
written.push([
  "public/icons/icon-maskable-512.png",
  await writePng(maskableIcon, path.join(iconsDir, "icon-maskable-512.png"), 512),
]);
written.push([
  "src/app/apple-icon.png",
  await writePng(maskableIcon, appleIconPath, 180),
]);

// Also replace the legacy favicon.ico with the same artwork (PNG-in-ICO).
const icoSizes = [16, 32, 48];
const icoPngs = await Promise.all(
  icoSizes.map((size) => sharp(roundedIcon).resize(size, size).png().toBuffer()),
);
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(icoPngs.length, 4);
const entries = [];
let offset = 6 + 16 * icoPngs.length;
icoPngs.forEach((png, index) => {
  const entry = Buffer.alloc(16);
  entry.writeUInt8(icoSizes[index], 0);
  entry.writeUInt8(icoSizes[index], 1);
  entry.writeUInt8(0, 2);
  entry.writeUInt8(0, 3);
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(offset, 12);
  entries.push(entry);
  offset += png.length;
});
const faviconPath = path.join(root, "src/app/favicon.ico");
try {
  fs.writeFileSync(faviconPath, Buffer.concat([header, ...entries, ...icoPngs]));
  console.log(`Wrote ${path.relative(root, faviconPath)}`);
} catch (error) {
  console.warn(`Could not update favicon.ico (${error.code}); icon.png still applies.`);
}

console.log(`Wrote ${path.relative(root, pngPath)} (${mascotPng.length} bytes)`);
console.log(`Wrote ${path.relative(root, iconPath)} (${roundedIcon.length} bytes)`);
for (const [file, bytes] of written) {
  console.log(`Wrote ${file} (${bytes} bytes)`);
}