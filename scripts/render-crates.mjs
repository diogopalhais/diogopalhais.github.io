/**
 * Pre-renders the 3D crates to transparent WebP images for the web page.
 *
 *   pnpm dev                       # in one terminal
 *   node scripts/render-crates.mjs # in another
 *
 * Writes public/images/crates/<id>.webp, and the 600px copies the sandbox loads
 * (public/images/crates/600/). Uses Playwright's Chromium; set CHROME_PATH to use a
 * different Chrome/Chromium binary.
 *
 * Each render is then printed the way the homepage's clouds are (print-crate.mjs):
 * flat tones with speckled borders, an off-register blue rim and the clouds' grain, so the
 * crates and the sky read as one picture. PRINT=0 saves the render as it is. The crates
 * rendered are the ones the site shows (shownCrates in src/data/crates.ts).
 */
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { printCrate } from './print-crate.mjs';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';

const URL = process.env.RENDER_URL ?? 'http://localhost:4321/dev/render-crates/';
const OUT = new globalThis.URL('../public/images/crates/', import.meta.url);

/** Newest Chromium already in Playwright's cache, if any (macOS layout) */
function cachedChromium() {
  const cache = `${homedir()}/Library/Caches/ms-playwright`;
  if (!existsSync(cache)) return undefined;
  const dir = readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().pop();
  if (!dir) return undefined;
  const mac = readdirSync(`${cache}/${dir}`).find((d) => d.startsWith('chrome-mac'));
  const app = mac && readdirSync(`${cache}/${dir}/${mac}`).find((d) => d.endsWith('.app'));
  return app ? `${cache}/${dir}/${mac}/${app}/Contents/MacOS/${app.replace('.app', '')}` : undefined;
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? cachedChromium(),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
page.on('pageerror', (e) => console.error('page error:', e.message));

await page.goto(URL);
await page.waitForFunction(() => window.__crateRender, null, { timeout: 60_000 });
const ids = await page.evaluate(() => window.__crateRender.ids);

mkdirSync(OUT, { recursive: true });
mkdirSync(new globalThis.URL('600/', OUT), { recursive: true });
for (const id of ids) {
  const dataUrl = await page.evaluate((crate) => window.__crateRender.render(crate), id);
  const raw = Buffer.from(dataUrl.split(',')[1], 'base64');
  const grained = process.env.PRINT === '0' ? raw : await printCrate(raw, 5);
  const image = await sharp(grained).webp({ quality: 92, alphaQuality: 100 }).toBuffer();
  writeFileSync(new globalThis.URL(`${id}.webp`, OUT), image);
  await sharp(image).resize({ width: 600 }).webp({ quality: 85, alphaQuality: 100 }).toFile(new globalThis.URL(`600/${id}.webp`, OUT).pathname);
  console.log(`rendered ${id}`);
}

await browser.close();
