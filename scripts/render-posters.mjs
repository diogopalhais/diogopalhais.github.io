/**
 * Saves each project's poster (public/images/posters/<slug>.jpg) from /dev/poster/<slug>.
 * The posters are set up in src/data/posters.ts.
 *
 *   pnpm dev                              # in one terminal
 *   node scripts/render-posters.mjs       # every poster, in another
 *   node scripts/render-posters.mjs seen  # or just some
 *
 * Uses Playwright's Chromium headless shell; set CHROME_PATH to use a different
 * Chrome/Chromium binary, and RENDER_ORIGIN for a dev server elsewhere.
 */
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { posters, POSTER_SIZE } from '../src/data/posters.ts';

const ORIGIN = process.env.RENDER_ORIGIN ?? 'http://localhost:4321';
const OUT = fileURLToPath(new URL('../public/images/posters/', import.meta.url));

/** Newest headless shell already in Playwright's cache, if any (macOS layout) */
function cachedShell() {
  const cache = `${homedir()}/Library/Caches/ms-playwright`;
  if (!existsSync(cache)) return undefined;
  const dir = readdirSync(cache).filter((d) => /^chromium_headless_shell-\d+$/.test(d)).sort().pop();
  if (!dir) return undefined;
  const mac = readdirSync(`${cache}/${dir}`).find((d) => d.startsWith('chrome-headless-shell-mac'));
  return mac ? `${cache}/${dir}/${mac}/chrome-headless-shell` : undefined;
}

const wanted = process.argv.slice(2);
const list = wanted.length ? posters.filter((p) => wanted.includes(p.slug)) : posters;
if (!list.length) {
  console.error(`No posters match: ${wanted.join(', ')}`);
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? cachedShell() });
// Twice the poster's size, so it stays sharp on high-density screens
const page = await browser.newPage({ viewport: POSTER_SIZE, deviceScaleFactor: 2 });
page.on('pageerror', (e) => console.error('page error:', e.message));

for (const { slug } of list) {
  await page.goto(`${ORIGIN}/dev/poster/${slug}/`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  // Astro's dev toolbar isn't part of the picture
  await page.addStyleTag({ content: 'astro-dev-toolbar { display: none !important; }' });
  const file = `${OUT}${slug}.jpg`;
  await page.locator(`[data-poster="${slug}"]`).screenshot({ path: file, type: 'jpeg', quality: 86 });
  console.log(`saved ${file} (${Math.round(statSync(file).size / 1024)} KB)`);
}

await browser.close();
