/*
 * SPIDEYPOT — make-icons.cjs
 * ------------------------------------------------------------------
 * One drawing (build/icon.svg) is turned into every icon size the
 * game needs: a Windows .ico, a 512px desktop icon, and small web
 * icons for phones and browser tabs.
 *
 * Run it with:  npm run icons
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const root = path.join(__dirname, '..');
const svgPath = path.join(root, 'build', 'icon.svg');
const svg = fs.readFileSync(svgPath);

async function png(size, outputPath) {
  await sharp(svg, { density: 384 })
    .resize(size, size)
    .png()
    .toFile(outputPath);
}

async function main() {
  const iconDir = path.join(root, 'web', 'assets', 'icons');
  fs.mkdirSync(iconDir, { recursive: true });

  // Desktop + store icons.
  await png(512, path.join(root, 'build', 'icon.png'));

  // Web app icons (PWA + Apple touch icon).
  await png(192, path.join(iconDir, 'icon-192.png'));
  await png(512, path.join(iconDir, 'icon-512.png'));
  await png(180, path.join(iconDir, 'apple-touch-icon.png'));

  // A maskable icon needs its important art inside the centre 80%.
  const inner = await sharp(svg, { density: 384 }).resize(360, 360).png().toBuffer();
  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 10, g: 17, b: 48, alpha: 1 }
    }
  })
    .composite([{ input: inner, top: 76, left: 76 }])
    .png()
    .toFile(path.join(iconDir, 'icon-maskable-512.png'));

  // Windows .ico (multi-size) built from PNG buffers.
  const { default: pngToIco } = await import('png-to-ico');
  const sizes = [256, 128, 64, 48, 32, 24, 16];
  const buffers = [];
  for (const size of sizes) {
    buffers.push(await sharp(svg, { density: 384 }).resize(size, size).png().toBuffer());
  }
  const ico = await pngToIco(buffers);
  fs.writeFileSync(path.join(root, 'build', 'icon.ico'), ico);

  console.log('Icons created: build/icon.png, build/icon.ico, web/assets/icons/*');
}

main().catch(function (error) {
  console.error(error);
  process.exit(1);
});
