/**
 * Photographs a web page on a 14-inch MacBook Pro, or an app's screenshot on an iPhone lying
 * on the desk: a real-looking screen in a real room, through a real lens (after the
 * photographing-software skill).
 *
 *   node scripts/photograph/photograph.mjs                       # convencionados.xyz, straight on
 *   node scripts/photograph/photograph.mjs --url https://… --out src/assets/photos/x.jpg
 *   node scripts/photograph/photograph.mjs --device iphone       # Seen's Library, 3000 × 3000
 *
 * For the iPhone, the screen is a screenshot (1290 × 2796, a 6.7-inch Pro Max), not a capture.
 *
 * Steps: capture the page at the laptop's page viewport (1512 × 893 points, 2×) → compose
 * the screen (menu bar, Safari toolbar, the capture) → render the lid in three.js, lit and
 * reflected by a Poly Haven HDRI (CC0), on an oak desk (Poly Haven texture, CC0), with
 * depth of field from the lens → save.
 * Runs everything in Playwright's Chromium (WebGL through SwiftShader); no dev server.
 * The capture and the HDRI are kept in node_modules/.cache/photograph/.
 */
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const CACHE = join(ROOT, 'node_modules/.cache/photograph');
const THREE_DIR = join(ROOT, 'node_modules/three');

const { values: args } = parseArgs({
  options: {
    device: { type: 'string', default: 'macbook' }, // macbook | iphone | browser (the Safari window alone) | windows (a Windows laptop) | monitor (a desktop display); for the last two --screenshot is the whole screen
    backdrop: { type: 'string', default: 'dither' }, // plain set: dither (the orange gradient) | signal | leak | corner (the textures board) | solid (one flat colour)
    colour: { type: 'string', default: '#1a1a1a' }, // the solid backdrop's colour
    page: { type: 'string' }, // a screenshot of the page to show, in place of capturing --url (drawn at the window's width, from the top)
    domain: { type: 'string' }, // with --page: the address shown in the toolbar (none by default)
    transparent: { type: 'boolean', default: false }, // plain set: no background, only the device and its shadow (write a .png or .webp)
    straight: { type: 'boolean', default: false }, // plain set: the device faces the camera square on, with no lean or turn
    set: { type: 'string', default: 'room' }, // room (an HDRI and the oak desk) | studio (the slatted cabinet) | plain (a dithered gradient); the last two iPhone only
    url: { type: 'string', default: 'https://convencionados.xyz/' },
    screenshot: { type: 'string', default: 'src/assets/posters/seen-iphone.jpg' }, // the iPhone's screen
    out: { type: 'string' }, // src/assets: Astro serves it resized
    focus: { type: 'string', default: 'h1' }, // the element the lens focuses on
    hdri: { type: 'string', default: 'photo_studio_loft_hall' },
    turn: { type: 'string' }, // degrees the room is turned behind the device
    distance: { type: 'string' }, // camera to screen, in screen heights
    width: { type: 'string' },
    height: { type: 'string' },
    recapture: { type: 'boolean', default: false },
    dark: { type: 'boolean', default: false }, // the page in dark mode (and Safari, unless --chrome says otherwise)
    chrome: { type: 'string' }, // Safari's toolbar: light | dark (the browser alone defaults to dark)
  },
});

/** Newest full Chromium in Playwright's cache (WebGL needs it, not the headless shell) */
function chromiumPath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = `${homedir()}/Library/Caches/ms-playwright`;
  const dir = readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().pop();
  const mac = readdirSync(`${cache}/${dir}`).find((d) => d.startsWith('chrome-mac'));
  const app = readdirSync(`${cache}/${dir}/${mac}`).find((d) => d.endsWith('.app'));
  return `${cache}/${dir}/${mac}/${app}/Contents/MacOS/${app.replace('.app', '')}`;
}

const PHONE = args.device === 'iphone';
const STUDIO = PHONE && args.set === 'studio';
const PLAIN = args.set === 'plain';
const BROWSER = args.device === 'browser';
const WINDOWS = args.device === 'windows';
const MONITOR = args.device === 'monitor';
// The devices whose screen is a saved image of the whole screen, as it is
const WHOLE_SCREEN = WINDOWS || MONITOR;
// A generic 13.3-inch Windows laptop, in mm: a 16:9 screen (1366 × 768 points), square-cornered,
// in a matte black bezel with the camera at the top, on a base a little thicker than the
// MacBook's. Approximate hardware, no maker's: no logo, no notch
const WINDOWS_LAPTOP = {
  lid: { w: 312, h: 194.2, depth: 5, rTop: 5, rBottom: 2 },
  edge: 0.8,
  bezel: { side: 8, top: 11, bottom: 16 },
  screen: { w: 294.4, h: 165.6, rTop: 0 },
  notch: null,
  camera: 2,
  base: { w: 312, d: 214, t: 14, r: 8 },
  trackpad: { w: 110, d: 68 },
};
const DARK = !PHONE && args.dark;
// Safari's own look, apart from the page's: the browser alone is dark by default
const CHROME_DARK = (args.chrome ?? (BROWSER || DARK ? 'dark' : 'light')) === 'dark';
// Each device's defaults: the iPhone's photo is square
const DEFAULTS = PLAIN && MONITOR
  ? { out: `src/assets/photos/monitor-${args.backdrop}${args.straight ? '-straight' : ''}.jpg`, turn: '0', distance: '3.4', width: '3000', height: '3000' }
  : PLAIN && WINDOWS
  ? { out: `src/assets/photos/windows-laptop-${args.backdrop}${args.straight ? '-straight' : ''}.jpg`, turn: '0', distance: '4.6', width: '3000', height: '3000' }
  : PLAIN && BROWSER
  ? { out: `src/assets/photos/convencionados-browser-${args.backdrop}${args.straight ? '-straight' : ''}.jpg`, turn: '0', distance: '3.15', width: '3000', height: '3000' }
  : PLAIN && !PHONE
  ? { out: `src/assets/photos/convencionados-macbook-${args.backdrop}${DARK ? '-dark' : ''}.jpg`, turn: '0', distance: '5.2', width: '3000', height: '3000' }
  : PLAIN
  ? { out: `src/assets/photos/seen-iphone-${{ signal: 'signal', leak: 'leak', solid: 'solid' }[args.backdrop] ?? 'plain'}${args.straight ? '-straight' : ''}.jpg`, turn: '0', distance: ['leak', 'solid'].includes(args.backdrop) ? '1.85' : '2.25', width: '3000', height: '3000' }
  : STUDIO
  ? { out: 'src/assets/photos/seen-iphone-studio.jpg', turn: '0', distance: '2.2', width: '3000', height: '2250' }
  : PHONE
  ? { out: 'src/assets/photos/seen-iphone.jpg', turn: '-60', distance: '1.75', width: '3000', height: '3000' }
  : { out: 'src/assets/photos/convencionados-macbook.jpg', turn: '-60', distance: '1.7', width: '3000', height: '2000' };
for (const [key, value] of Object.entries(DEFAULTS)) args[key] ??= value;

const dataUrlToBuffer = (url) => Buffer.from(url.split(',')[1], 'base64');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg', '.hdr': 'application/octet-stream' };

mkdirSync(CACHE, { recursive: true });
const browser = await chromium.launch({
  executablePath: chromiumPath(),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

// ---------- 1. Capture: the page area of a 1512 × 982 screen under the menu bar (37) and toolbar (52) ----------
const captureName = args.page ? `capture-${basename(args.page, extname(args.page))}` : DARK ? 'capture-dark' : 'capture';
const capturePath = join(CACHE, `${captureName}.png`);
const captureInfoPath = join(CACHE, `${captureName}.json`);
if (!PHONE && !WHOLE_SCREEN && args.page) {
  // A saved screenshot as the page: scaled to the viewport's width at 2x (never stretched),
  // cut at the viewport's height, or filled below with the page's own colour where it's short
  const sharp = (await import('sharp')).default;
  const scaled = sharp(resolve(ROOT, args.page)).resize({ width: 1512 * 2 });
  const { data, info } = await scaled.clone().raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => { const i = (y * info.width + x) * info.channels; return [data[i], data[i + 1], data[i + 2]]; };
  const [r, g, b] = at(8, Math.min(info.height - 1, 300));
  const background = `rgb(${r}, ${g}, ${b})`;
  const page = await scaled.png().toBuffer();
  const height = 893 * 2;
  const fitted = info.height >= height
    ? await sharp(page).extract({ left: 0, top: 0, width: info.width, height }).png().toBuffer()
    : await sharp(page).extend({ bottom: height - info.height, background: { r, g, b } }).png().toBuffer();
  writeFileSync(capturePath, fitted);
  writeFileSync(captureInfoPath, JSON.stringify({ url: null, domain: args.domain ?? '', focus: null, background, overflow: false }, null, 1));
} else if (!PHONE && !WHOLE_SCREEN && (args.recapture || !existsSync(capturePath))) {
  const context = await browser.newContext({ viewport: { width: 1512, height: 893 }, deviceScaleFactor: 2, colorScheme: DARK ? 'dark' : 'light' });
  const page = await context.newPage();
  await page.goto(args.url, { waitUntil: 'networkidle', timeout: 60_000 });
  await page.waitForTimeout(3000); // fonts, images, entrance animations
  await page.screenshot({ path: capturePath });
  const info = await page.evaluate((selector) => {
    const el = document.querySelector(selector);
    const b = el?.getBoundingClientRect();
    return {
      focus: b ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null,
      background: getComputedStyle(document.body).backgroundColor,
      overflow: document.documentElement.scrollWidth > 1512,
    };
  }, args.focus);
  writeFileSync(captureInfoPath, JSON.stringify({ url: args.url, ...info }, null, 1));
  await context.close();
}
const capture = PHONE || WHOLE_SCREEN ? null : JSON.parse(readFileSync(captureInfoPath, 'utf8'));
if (capture?.overflow) console.warn('warning: the page is wider than the viewport');

// ---------- 2. The room, and the desk ----------
const hdriPath = join(CACHE, `${args.hdri}_4k.hdr`);
if (!existsSync(hdriPath)) {
  const files = await (await fetch(`https://api.polyhaven.com/files/${args.hdri}`)).json();
  const res = await fetch(files.hdri['4k'].hdr.url);
  writeFileSync(hdriPath, Buffer.from(await res.arrayBuffer()));
}
for (const map of ['diff', 'rough', 'nor_gl']) {
  const file = join(CACHE, `oak_veneer_01_${map}_2k.jpg`);
  if (existsSync(file)) continue;
  const res = await fetch(`https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/oak_veneer_01/oak_veneer_01_${map}_2k.jpg`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

// Pages are served from a made-up origin, straight from disk
async function openPage(context, html) {
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && console.error('page:', m.text()));
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.route('http://photo.local/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    const file = path.startsWith('/three/')
      ? join(THREE_DIR, path.slice('/three/'.length))
      : path.startsWith('/cache/')
        ? join(CACHE, path.slice('/cache/'.length))
        : path === '/page.html'
          ? null
          : join(HERE, path.slice(1));
    if (file === null) return route.fulfill({ contentType: 'text/html', body: html });
    if (!existsSync(file)) return route.fulfill({ status: 404 });
    return route.fulfill({ contentType: TYPES[extname(file)] ?? 'application/octet-stream', body: readFileSync(file) });
  });
  return page;
}

const shell = (script) => `<!doctype html><html><head><meta charset="utf-8">
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
</head><body style="margin:0;background:#000"><canvas></canvas><script type="module" src="/${script}"></script></body></html>`;

const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });

// ---------- 3. The screen: composed for the laptop; the screenshot as it is for the phone ----------
let screenFile = `screen${BROWSER ? '-window' : ''}${DARK ? '-dark' : ''}${CHROME_DARK ? '-darkchrome' : ''}.png`;
if (PHONE) {
  screenFile = 'screen-phone.jpg';
  writeFileSync(join(CACHE, screenFile), readFileSync(resolve(ROOT, args.screenshot)));
} else if (WHOLE_SCREEN) {
  // The whole screen as it is: the desktop, the app's window and the taskbar (saved from
  // /dev/desktop/<slug>), 16:9 like the screen
  screenFile = 'screen-whole.png';
  writeFileSync(join(CACHE, screenFile), readFileSync(resolve(ROOT, args.screenshot)));
} else {
  const now = new Date();
  const clock = `${now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')}  ${now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  const screenPage = await openPage(context, shell('screen.js'));
  await screenPage.addInitScript((c) => (window.__screenConfig = c), {
    capture: `/cache/${captureName}.png`,
    dark: CHROME_DARK,
    windowOnly: BROWSER,
    domain: capture.url ? new URL(capture.url).hostname.replace(/^www\./, '') : capture.domain,
    // Safari tints its toolbar to the page; a dark browser over a light page keeps its own
    toolbar: CHROME_DARK && !DARK ? '#232325' : capture.background,
    clock,
  });
  await screenPage.goto('http://photo.local/page.html');
  await screenPage.waitForFunction(() => window.__screen?.done, null, { timeout: 60_000 });
  const screen = await screenPage.evaluate(() => window.__screen);
  if (screen.error) throw new Error(screen.error);
  writeFileSync(join(CACHE, screenFile), dataUrlToBuffer(screen.image));
  await screenPage.close();
}

// ---------- 4. The photo ----------
// The laptop: the skill's "straight on" shot, focused on the page's headline (its centre
// as UV, v from the bottom; the page sits under 89 points). The phone: the whole phone
// lying on the desk, seen from above at three-quarters, focused on the first card of the
// Library
const focus = capture?.focus ?? { x: 756, y: 300 };
const shot = PHONE
  ? {
      device: 'iphone',
      phoneColour: '#c4581f', // deep orange, as on Seen's poster
      phoneTurn: -32, // degrees it lies turned on the desk
      orbit: { azimuth: -6, elevation: 34 },
      // 1290 × 2796 on a 72.86 × 158.31 mm screen: fitted by height, 0.12% off each side
      screenCrop: [0.00122, 0.99878],
      aim: [0.5, 0.44],
      focus: [0.31, 0.696],
      aperture: 5.6, // a full-device shot: the skill's f/5.6–8
      maxCoc: 120,
    }
  : { device: 'macbook', lidTilt: 6, yaw: -16, aim: [0.5, 0.5], focus: [focus.x / 1512, 1 - (89 + focus.y) / 982], aperture: 2.8 };
// The studio: the phone in space black across the cabinet's slats near its right edge,
// seen from above and to the right, the soft box overhead to the left
if (STUDIO) {
  Object.assign(shot, {
    set: 'studio',
    phoneColour: '#2b2b2d',
    phoneTurn: Number(args.phoneTurn ?? 8),
    orbit: { azimuth: 30, elevation: 40 },
    aim: [0.5, 0.68],
    focus: [0.31, 0.62],
    aperture: 16, // a studio product shot: the whole phone sharp
    studio: {
      phoneAt: [-0.1, -0.31], // x from the right edge, z from the front, metres
      key: 7,
      keyAt: [-1.4, 2.4, -1.1],
      strip: 3,
      stripAt: [1.6, 0.7, 0.4],
      bounce: 0.015,
      keyLight: 2.2,
      glow: 1,
      glassDim: 0.05,
      backdropCentre: [0.55, 1.08],
      backdropTop: 0.06,
    },
  });
}
// Plain: the device alone (the phone upright and turned a little, or the laptop open and
// turned), lit by the studio's soft box, over a drawn background: by default a gradient
// glowing up from the bottom (orange into navy), dithered in visible cells
if (PLAIN) {
  Object.assign(shot, {
    set: 'plain',
    phoneColour: '#232325',
    // degrees: the phone leaning back, turned, rolled; the laptop turned on its hinge's axis
    plainPose: args.straight ? [0, 0, 0] : PHONE ? [4, -22, 0] : BROWSER ? [5, -18, 0] : [0, 24, 0],
    // The laptop opened wider than for work, seen from a little above, in silver (it reads
    // against the black and the leak; space black sank into the dark studio)
    ...(PHONE || BROWSER ? {} : { lidTilt: 16 }),
    ...(BROWSER ? { device: 'browser', window: { width: 1512, height: 52 + 893, radius: 12, border: '#4a4a4e' } } : {}),
    orbit: { azimuth: 0, elevation: PHONE || BROWSER ? 0 : 24 },
    aim: PHONE || BROWSER ? [0.5, 0.5] : [0.56, 0.1],
    focus: PHONE ? [0.5, 0.6] : BROWSER ? [focus.x / 1512, 1 - (52 + focus.y) / 945] : [focus.x / 1512, 1 - (89 + focus.y) / 982],
    aperture: 11,
    studio: {
      key: 4,
      keyAt: [-1.6, 2.0, 1.6],
      strip: 2.5,
      stripAt: [1.8, 0.3, 0.8],
      bounce: 0.03,
      glassDim: 0.05,
      backdropCentre: [0.5, 1],
      backdropTop: 0.02,
      ...(PHONE ? {} : { top: 1.1, topAt: [0.4, 2.6, -2.2] }),
    },
    plainBackground: {
      glow: '#f26a1b',
      deep: '#0b1020',
      centre: [0.5, -0.12], // where the glow rises from (UV, y up)
      reach: 1.3,
      steps: 6, // levels the gradient is dithered between
      cell: 6, // px per dither cell in a 1000 px wide image (scaled with the size), so the pattern reads
      shadowOffset: [-0.014, 0.03],
      shadowStrength: 0.6,
      shadowSoftness: 46, // px
    },
  });
}
// The textures board's look in place of the gradient: analogue light on black, a broken
// colour field, a red light leak, streaks, dust, scan lines and grain (backdrops.js)
if (PLAIN && args.backdrop === 'leak') {
  shot.plainBackground = {
    style: 'lightLeak',
    colours: {
      base: '#070506',
      ember: '#3a0604',
      red: '#d4200c',
      orange: '#ff6a1a',
      yellow: '#ffc457',
      hot: '#fff3dc',
      cool: '#5a1450',
      coolHot: '#ff6fae',
    },
    seed: 2.7,
    grain: 0.075,
    cell: 3,
    shadowOffset: [-0.014, 0.03],
    shadowStrength: 0.7,
    shadowSoftness: 46,
  };
}
// A second light leak: a blotchy bloom from the top-left corner and a hard red strip along
// the bottom; warm colours, as stray light on colour negative is
if (PLAIN && args.backdrop === 'corner') {
  shot.plainBackground = {
    style: 'cornerLeak',
    colours: { base: '#070506', ember: '#3d0510', red: '#cf1f12', orange: '#ff6a1c', yellow: '#ffc65a', hot: '#fff4e0' },
    seed: 3.3,
    grain: 0.075,
    cell: 3,
    shadowOffset: [-0.012, 0.022],
    shadowStrength: 0.75,
    shadowSoftness: 40,
  };
}
// One flat colour (the card's own, by default), with only the phone's shadow on it
if (PLAIN && args.backdrop === 'solid') {
  shot.plainBackground = {
    style: 'solid',
    colours: { base: args.colour },
    seed: 0,
    grain: 0,
    cell: 3,
    shadowOffset: [-0.014, 0.03],
    shadowStrength: 0.45,
    shadowSoftness: 46,
  };
}
if (PLAIN && args.backdrop === 'signal') {
  shot.plainBackground = {
    style: 'brokenSignal',
    colours: { base: '#060507', blue: '#1d27b8', violet: '#6424c8', magenta: '#d92a78', leak: '#ff3418' },
    seed: 4.2,
    grain: 0.09,
    cell: 3,
    shadowOffset: [-0.014, 0.03],
    shadowStrength: 0.7,
    shadowSoftness: 46,
  };
}
// The Windows laptop: its own lid and base, in silver; on the plain set, facing the camera,
// its lid leaning back a little, seen from just above so the keyboard shows under the screen
if (WINDOWS) {
  Object.assign(shot, { laptop: WINDOWS_LAPTOP, laptopColour: '#b4b6ba', focus: [0.5, 0.5] });
  if (PLAIN) Object.assign(shot, { lidTilt: 12, orbit: { azimuth: 0, elevation: 6 }, aim: [0.5, 0.3] });
}
// The monitor: straight on, seen from a little above, the stand's base showing under it;
// an office display in matte black plastic on a dark satin-metal stand, its anti-glare
// panel reflecting little
if (MONITOR) {
  Object.assign(shot, { device: 'monitor', monitorColour: '#1b1c1f', standColour: '#4a4c52', glare: 0.05, focus: [0.5, 0.5] });
  if (PLAIN) Object.assign(shot, { orbit: { azimuth: 0, elevation: 7 }, aim: [0.5, 0.25] });
}
const width = Number(args.width);
const height = Number(args.height);
const photoPage = await openPage(context, shell('scene.js'));
await photoPage.addInitScript((c) => (window.__photoConfig = c), {
  width,
  height,
  hdri: `/cache/${args.hdri}_4k.hdr`,
  screenTexture: `/cache/${screenFile}`,
  transparent: args.transparent,
  desk: {
    diffuse: '/cache/oak_veneer_01_diff_2k.jpg',
    roughness: '/cache/oak_veneer_01_rough_2k.jpg',
    normal: '/cache/oak_veneer_01_nor_gl_2k.jpg',
    size: 1.83, // metres the texture covers
    turn: 90, // grain running left to right
  },
  roomTurn: Number(args.turn),
  roomIntensity: 0.85,
  roomDistance: 3, // metres from the camera to the wall behind
  screenBrightness: 1,
  glare: 0.2, // how much of the room the screen's glass reflects (it rises at grazing angles)
  bezelReflection: 0.3,
  reflectionCap: 1.5, // the brightest the room gets in the glass (linear)
  ...shot,
  distanceH: Number(args.distance),
  fov: 36,
  msaa: 4,
  roomDownsample: 4,
  exposure: 0.95,
  toe: 0.18,
  warmth: 0.12,
  vignette: 0.3,
  fringe: 1.2,
  lift: 0.0008, // linear: about 1% in the final image
  grain: 0.035,
});
const started = Date.now();
await photoPage.goto('http://photo.local/page.html');
await photoPage.waitForFunction(() => window.__photo?.done, null, { timeout: 600_000, polling: 1000 });
const photo = await photoPage.evaluate(() => window.__photo);
if (photo.error) throw new Error(photo.error);
await browser.close();

const png = join(CACHE, 'photo.png');
writeFileSync(png, dataUrlToBuffer(photo.image));
const out = resolve(ROOT, args.out);
mkdirSync(dirname(out), { recursive: true });
if (extname(out) === '.webp' || extname(out) === '.png') {
  // Kept with its alpha: a WebP (smaller) or the PNG as rendered
  const sharp = (await import('sharp')).default;
  if (extname(out) === '.webp') await sharp(png).webp({ quality: 92, alphaQuality: 100 }).toFile(out);
  else writeFileSync(out, readFileSync(png));
} else {
  if (args.transparent) console.warn('warning: a JPEG has no transparency; write a .webp or .png');
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '92', png, '--out', out], { stdio: 'ignore' });
}
console.log(JSON.stringify({ out, seconds: Math.round((Date.now() - started) / 1000), ...photo.report, capture }, null, 1));
