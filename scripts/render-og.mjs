/**
 * Saves the picture shown when the site is shared (public/og-image.png) from /dev/og.
 *
 *   pnpm dev                   # in one terminal
 *   node scripts/render-og.mjs # in another
 *
 * Uses Playwright's Chromium headless shell; set CHROME_PATH to use a different
 * Chrome/Chromium binary.
 */
import { chromium } from 'playwright-core';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const URL = process.env.RENDER_URL ?? 'http://localhost:4321/dev/og/';
const OUT = fileURLToPath(new globalThis.URL('../public/og-image.png', import.meta.url));

/** Newest headless shell already in Playwright's cache, if any (macOS layout) */
function cachedShell() {
  const cache = `${homedir()}/Library/Caches/ms-playwright`;
  if (!existsSync(cache)) return undefined;
  const dir = readdirSync(cache).filter((d) => /^chromium_headless_shell-\d+$/.test(d)).sort().pop();
  if (!dir) return undefined;
  const mac = readdirSync(`${cache}/${dir}`).find((d) => d.startsWith('chrome-headless-shell-mac'));
  return mac ? `${cache}/${dir}/${mac}/chrome-headless-shell` : undefined;
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? cachedShell() });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
page.on('pageerror', (e) => console.error('page error:', e.message));

await page.goto(URL, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
// Astro's dev toolbar isn't part of the picture
await page.addStyleTag({ content: 'astro-dev-toolbar { display: none !important; }' });
// Let the scrapbook open and its pictures load, and the sky's clouds rise into place
await page.waitForTimeout(3500);
await page.screenshot({ path: OUT });
console.log(`saved ${OUT}`);

await browser.close();
