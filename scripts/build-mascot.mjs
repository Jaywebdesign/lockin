import fs from "node:fs";
import path from "node:path";

import sharp from "sharp";

/**
 * Renders the mascot artwork into the PNG assets the app loads:
 *   public/mascot/sidekick.svg  -> public/mascot/sidekick.png (512px, transparent)
 *   mascot on a violet tile     -> src/app/icon.png (256px, favicon)
 *
 * Usage: npm run mascot:build
 */
const root = process.cwd();
const svgPath = path.join(root, "public/mascot/sidekick.svg");
const pngPath = path.join(root, "public/mascot/sidekick.png");
const iconPath = path.join(root, "src/app/icon.png");

const svg = fs.readFileSync(svgPath, "utf8");
const mascotPng = await sharp(Buffer.from(svg), { density: 144 })
  .resize(512, 512, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();
fs.writeFileSync(pngPath, mascotPng);

// The favicon is the mascot on a rounded violet tile, echoing the reference icons.
const tileSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <defs>
    <linearGradient id="bg" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%" stop-color="#D7C2FF"/>
      <stop offset="45%" stop-color="#A680FA"/>
      <stop offset="100%" stop-color="#6A3FD3"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="34%" r="60%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="8" y="8" width="240" height="240" rx="62" fill="url(#bg)"/>
  <rect x="8" y="8" width="240" height="240" rx="62" fill="url(#glow)"/>
  <rect x="10" y="10" width="236" height="236" rx="60" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="2"/>
</svg>`;

const tile = await sharp(Buffer.from(tileSvg)).png().toBuffer();
const mascotSmall = await sharp(mascotPng).resize(224, 224, { fit: "contain" }).png().toBuffer();
const icon = await sharp(tile)
  .composite([{ input: mascotSmall, left: 16, top: 22 }])
  .png()
  .toBuffer();
fs.writeFileSync(iconPath, icon);

// Also replace the legacy favicon.ico with the same artwork (PNG-in-ICO).
const icoSizes = [16, 32, 48];
const icoPngs = await Promise.all(
  icoSizes.map((size) => sharp(icon).resize(size, size).png().toBuffer()),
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
console.log(`Wrote ${path.relative(root, iconPath)} (${icon.length} bytes)`);
