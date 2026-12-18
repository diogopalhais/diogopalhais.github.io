/**
 * Paints the clouds of the grain sky (src/components/GrainSky.astro) once, as transparent
 * WebP images, so the page only has to show pictures: no filters or drawing at run time.
 *
 *   node scripts/render-sky.mjs                       every theme
 *   SKY_THEMES=porto,aurora node scripts/render-sky.mjs   only these
 *
 * Writes public/images/sky/ (a bank of cloud for each bottom corner and a low one for the
 * bottom middle, each at two widths) and the grain tile the sky lays over everything. The
 * default theme (night) goes in sky/ itself, each other theme in sky/<theme>/; GrainSky
 * shows the one the page's data-sky-theme names. The four inks below are what a theme
 * changes: the names say the night theme's colours, and each theme gives its own. Needs no dev server. Uses Playwright's Chromium;
 * set CHROME_PATH to use a different Chrome/Chromium binary.
 *
 * A bank is a heap of puffs, back to front. Each puff is a few circles (a round body with
 * lumps along its top) in violet, with a smaller pink copy higher up and a smaller coral one
 * higher still, so it reads lit from above. The pink and coral break into specks at their
 * edges, like ink on a cheap print, the whole bank gets rough edges, and a blue rim sits a
 * little off register behind it.
 */
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { printGrain, series } from './print-grain.mjs';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';

const OUT = new URL('../public/images/sky/', import.meta.url).pathname;

// Each theme's inks: the rim off register behind, the body, the wide lit band (pink in the
// night theme) and the narrow lit top inside it (coral). Keep in step with
// src/data/sky-themes.ts and GrainSky's skies.
const THEMES = {
  night: { rim: '#1f62ff', violet: '#6a50d2', pink: '#ff62b6', coral: '#ff6b3d' },
  // FC Porto: the club's blue (#00428C) and a lighter blue, lit white, with the gold of the
  // 2025-26 anniversary shirt as the print rim
  porto: { rim: '#e9b245', violet: '#00428c', pink: '#0080c6', coral: '#f4f1ea' },
  // Halo: a grainy blurred gradient, navy to electric blue, cyan and red-orange. soft
  // widens the speckled blend at each band's edge (1 as the others), so the bands fade
  // into each other; haze blurs the whole bank a little before the grain goes on, so the
  // clouds are soft and the grain stays sharp; grain sets the grain's strength (print-grain's
  // GRAIN, 44, otherwise)
  halo: { rim: '#2a2bb0', violet: '#3b3ff0', pink: '#6aaec4', coral: '#e4503a', soft: 2.4, haze: 6, grain: 90 },
  // Northern lights: deep teal, mint and lime, a violet rim
  aurora: { rim: '#8a5cff', violet: '#0f5f56', pink: '#2fd39a', coral: '#d9ff7a' },
  // A late sunset: maroon, orange and yellow, an indigo rim
  ember: { rim: '#3a2bd1', violet: '#8c1d3f', pink: '#ff6a2b', coral: '#ffcf3f' },
  // Subtle: low colour, close tones, so the clouds sit back. Dusky violet, dusty mauve,
  // peach-beige, a muted blue rim
  dusk: { rim: '#56688f', violet: '#3e3552', pink: '#86698a', coral: '#cfae98' },
};
let INK = THEMES.night;

// Puffs as [x, y, radius], back to front, in each bank's own units. The left bank fills the
// bottom-left corner and climbs the left edge; the right one is lower and shorter; the low
// one lies along the bottom between them, so the two corners meet.
const BANKS = {
  left: {
    width: 1000,
    height: 780,
    lean: 1, // highlights lean toward the middle of the sky
    puffs: [
      [40, 215, 150],
      [200, 305, 112],
      [340, 470, 104],
      [20, 470, 178],
      [240, 560, 150],
      [480, 650, 122],
      [60, 720, 205],
      [340, 765, 172],
      [610, 800, 150],
      [830, 830, 112],
    ],
  },
  right: {
    width: 760,
    height: 640,
    lean: -1,
    puffs: [
      [690, 230, 122],
      [550, 315, 98],
      [745, 380, 150],
      [500, 410, 110],
      [330, 495, 100],
      [680, 565, 172],
      [430, 600, 150],
      [200, 650, 122],
    ],
  },
  low: {
    width: 1100,
    height: 300,
    lean: 0,
    puffs: [
      [150, 262, 104],
      [420, 282, 96],
      [700, 276, 100],
      [960, 262, 104],
      [285, 330, 112],
      [560, 338, 108],
      [830, 330, 112],
    ],
  },
};

/** One puff: a round body and a row of small lumps along its top, for a bumpy edge */
function lumps([x, y, r], rand) {
  const out = [[x, y, r * 0.92]];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (-0.97 + 0.94 * (i / (n - 1))) + (rand() - 0.5) * 0.16;
    const d = r * (0.74 + rand() * 0.12);
    out.push([x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.26 + rand() * 0.14)]);
  }
  return out;
}

/** The same puff, shrunk toward its centre and moved by (dx, dy) */
function shrink(circles, [x, y], s, dx, dy) {
  return circles.map(([cx, cy, r]) => [x + (cx - x) * s + dx, y + (cy - y) * s + dy, r * s]);
}

const dots = (circles) => circles.map(([x, y, r]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/>`).join('');

function bankSvg({ width, height, lean, puffs }, seed) {
  const rand = series(seed);
  const shapes = puffs.map((p) => lumps(p, rand));
  const body = shapes
    .map((circles, i) => {
      const [x, y, r] = puffs[i];
      // Lit tops: the puff less a copy of itself moved down (and away from the light) leaves
      // a band along its top edge. Pink takes a wide band, coral a narrow one inside it.
      const band = (name, ink, shape, dx, dy, filter) => `
        <mask id="${name}${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">
          <rect width="${width}" height="${height}" fill="#fff"/>
          <g fill="#000">${dots(shrink(shape, [x, y], 1, dx, dy))}</g>
        </mask>
        <g filter="url(#${filter})"><g fill="${ink}" mask="url(#${name}${i})">${dots(shape)}</g></g>`;
      const patchy = (svg) => `<g filter="url(#patches)">${svg}</g>`;
      // Coral sits inside the pink, off the edge: a smaller copy of the puff, nudged toward
      // the light, cut the same way
      const inner = shrink(circles, [x, y], 0.68 + rand() * 0.12, lean * r * (0.05 + rand() * 0.15), r * (0.02 + rand() * 0.1));
      return `
        <clipPath id="puff${i}">${dots(circles)}</clipPath>
        <g fill="${INK.violet}">${dots(circles)}</g>
        <g clip-path="url(#puff${i})">
          ${band('pink', INK.pink, circles, -lean * r * (0.04 + rand() * 0.12), r * (0.5 + rand() * 0.2), 'specks')}
          ${patchy(band('coral', INK.coral, inner, -lean * r * 0.12, r * (0.24 + rand() * 0.14), 'specks-fine'))}
        </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <!-- Ink breaking into specks toward a shape's edge: a blurred copy of the shape, less a
           field of noise, cut hard at zero -->
      ${specks('specks', 12 * (INK.soft ?? 1), 0.55, 3)}
      ${specks('specks-fine', 7 * (INK.soft ?? 1), 0.7, 5)}
      <!-- Coral in patches, not a full band: large soft noise, cut with fine noise so the
           patches end in specks -->
      <filter id="patches" x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="2" seed="17" result="big"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="1" seed="4" result="fine"/>
        <feColorMatrix in="big" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="bigA"/>
        <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="fineA"/>
        <feComposite in="bigA" in2="fineA" operator="arithmetic" k2="3" k3="-0.7" k4="-1.05" result="edge"/>
        <feComponentTransfer in="edge" result="mask"><feFuncA type="linear" slope="40"/></feComponentTransfer>
        <feComposite in="SourceGraphic" in2="mask" operator="in"/>
      </filter>
      <filter id="rough" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="8" result="wave"/>
        <feDisplacementMap in="SourceGraphic" in2="wave" scale="9" xChannelSelector="R" yChannelSelector="G" result="wavy"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="1" seed="2" result="fray"/>
        <feDisplacementMap in="wavy" in2="fray" scale="3" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <filter id="rim" x="-5%" y="-5%" width="110%" height="110%">
        <feMorphology operator="dilate" radius="5"/>
        <feOffset dx="3" dy="-2"/>
      </filter>
    </defs>
    <g filter="url(#rough)">
      <g fill="${INK.rim}" filter="url(#rim)">${shapes.map(dots).join('')}</g>
      ${body}
    </g>
  </svg>`;
}

function specks(id, blur, frequency, seed) {
  return `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="${blur}" result="soft"/>
    <feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="2" seed="${seed}" result="noise"/>
    <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="field"/>
    <feComposite in="soft" in2="field" operator="arithmetic" k2="1.25" k3="-1" k4="-0.2" result="edge"/>
    <feComponentTransfer in="edge" result="mask"><feFuncA type="linear" slope="40"/></feComponentTransfer>
    <feComposite in="SourceGraphic" in2="mask" operator="in"/>
  </filter>`;
}

/** The moving grain over the whole sky: light and dark specks on a clear tile */
async function grainTile(size) {
  const rand = series(29);
  const px = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const v = rand();
    const light = v > 0.5;
    const strength = Math.abs(v - 0.5) * 2;
    px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = light ? 255 : 0;
    px[i * 4 + 3] = Math.round(strength ** 3 * (light ? 24 : 44));
  }
  return sharp(px, { raw: { width: size, height: size, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
}

function cachedChromium() {
  const cache = `${homedir()}/Library/Caches/ms-playwright`;
  if (!existsSync(cache)) return undefined;
  const dir = readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().pop();
  if (!dir) return undefined;
  const mac = readdirSync(`${cache}/${dir}`).find((d) => d.startsWith('chrome-mac'));
  const app = mac && readdirSync(`${cache}/${dir}/${mac}`).find((d) => d.endsWith('.app'));
  return app ? `${cache}/${dir}/${mac}/${app}/Contents/MacOS/${app.replace('.app', '')}` : undefined;
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? cachedChromium() });

const wanted = process.env.SKY_THEMES ? process.env.SKY_THEMES.split(',') : Object.keys(THEMES);
for (const theme of wanted) {
  if (!THEMES[theme]) throw new Error(`No sky theme called ${theme}`);
  INK = THEMES[theme];
  const dir = theme === 'night' ? OUT : `${OUT}${theme}/`;
  mkdirSync(dir, { recursive: true });
  // The same seeds for every theme, so the clouds keep their shapes and only change colour
  let seed = 41;
  for (const [name, bank] of Object.entries(BANKS)) {
    const page = await browser.newPage({ viewport: { width: bank.width, height: bank.height }, deviceScaleFactor: 2 });
    await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${bankSvg(bank, seed++)}`);
    const shot = await page.screenshot({ omitBackground: true });
    const hazed = INK.haze ? await sharp(shot).blur(INK.haze).png().toBuffer() : shot;
    const png = await printGrain(hazed, seed * 7, INK.grain);
    for (const width of [bank.width, bank.width * 2]) {
      await sharp(png)
        .resize({ width })
        .webp({ quality: 82, alphaQuality: 90 })
        .toFile(`${dir}${name}-${width}.webp`);
    }
    console.log(`painted ${theme} ${name}`);
    await page.close();
  }
}
// The grain is the same for every theme
if (wanted.includes('night')) {
  // Lossless WebP: the same pixels as a PNG, in about 60% of the bytes
  await sharp(await grainTile(240)).webp({ lossless: true, effort: 6 }).toFile(`${OUT}grain.webp`);
  console.log('made the grain tile');
}

await browser.close();
