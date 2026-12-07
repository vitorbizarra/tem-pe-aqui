// Renders the PWA and Apple icons from assets/icon.svg.
// Run after changing the SVG: `npm run icons`. The PNGs are committed.
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const svg = await readFile(new URL("../assets/icon.svg", import.meta.url));

const outputs = [
  { file: "../public/icons/icon-192.png", size: 192 },
  { file: "../public/icons/icon-512.png", size: 512 },
  { file: "../public/icons/maskable-512.png", size: 512 },
  { file: "../src/app/apple-icon.png", size: 180 },
];

for (const { file, size } of outputs) {
  const png = await sharp(svg, { density: 384 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();
  await writeFile(new URL(file, import.meta.url), png);
  console.log(`wrote ${file} (${size}x${size}, ${png.length} bytes)`);
}

// Favicon: same artwork as SVG, served by Next.js from src/app/icon.svg.
await writeFile(new URL("../src/app/icon.svg", import.meta.url), svg);
console.log("wrote ../src/app/icon.svg");
