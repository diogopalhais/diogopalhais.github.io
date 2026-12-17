/**
 * Turns a photo of a device into a mockup any screenshot can be put in
 * (components/mockup/PhotoMockup.astro). Run it once per photo:
 *
 *   node scripts/prepare-mockup.mjs iphone
 *   node scripts/prepare-mockup.mjs macbook
 *
 * It finds the screen's four edges, fitting a line along the straight middle of each side
 * (clear of any rounded corners), meets them at the corners, and then:
 *   - saves the photo with the screen blacked out (src/assets/mockups/<name>-blank.jpg, or
 *     .png when the device is cut out of its background),
 *     so whatever is laid over it, nothing of the old screen shows round its edges;
 *   - saves where the corners are (src/data/mockups/<name>.json), for the component to
 *     map a screenshot onto them in perspective.
 *
 * Three ways to find the edges, one per kind of photo:
 *   - `lit`: the screen shows a light, flat colour (the iPhone's cream ticket): an edge is
 *     where that colour starts, looking in from outside;
 *   - `bezel`: the screen shows anything, framed in a black bezel (the MacBook's): an edge is
 *     where the bezel starts, looking out from the screen's middle;
 *   - `refine`: the screen at any angle, and the bezel barely darker than it (the iPad's):
 *     from rough corners read off the photo, an edge is where the light steps down most,
 *     looking across the rough edge, before the device's bright rim. Or, with the screen off
 *     and as black as its bezel (`edge: 'rim'`), the glass's own edge, where the rim's light
 *     starts, and the screen inside it by the bezel's width (`outline`, the glass in the
 *     screen's points), carried in perspective.
 */
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { homography, invert } from '../src/lib/homography.ts';

/**
 * The photos. `screen` is the device's screen in points (its corners' radius too); `bands`
 * where along each side to fit its line: shares of the lit area's rows or columns (`lit`), or
 * pixel rows and columns (`bezel`), each side's left and right a band of rows, its top and
 * bottom a band of columns. `bezel` is the colour the screen is blacked out in
 */
const DEVICES = {
  iphone: {
    photo: 'src/assets/mockups/iphone-photo.jpg',
    // An iPhone 15, upright and turned a little: 393×852, in points, its screen showing
    // anything inside a thin black bezel
    screen: { width: 393, height: 852, radius: 55 },
    find: 'bezel',
    middle: [840, 640],
    black: 12,
    run: 5,
    // The top edge either side of the Dynamic Island (as black as the bezel)
    bands: { left: [260, 1000], right: [260, 1000], top: [[690, 760], [920, 990]], bottom: [690, 990] },
    bezel: [2, 2, 2],
    // Shot on a plain light grey (246): cut out of it
    cutout: { background: 246, light: 140 },
  },
  macbook: {
    photo: 'src/assets/mockups/macbook-photo.jpg',
    // A 14-inch MacBook Pro: 3024×1964, in points; the screen's top corners rounded, its
    // bottom ones square, and a notch in its top edge (measured, below)
    screen: { width: 1512, height: 982, radius: 10, bottomRadius: 0 },
    find: 'bezel',
    middle: [745, 420],
    // The bezel is thin and not quite black: a short run, up to 12 bright. The top edge on
    // either side of the notch
    black: 12,
    run: 6,
    bands: { left: [280, 600], right: [220, 580], top: [[440, 670], [840, 1060]], bottom: [440, 1050] },
    notch: true,
    bezel: [2, 2, 2],
  },
  ipad: {
    photo: 'src/assets/mockups/ipad-photo.jpg',
    // An 11-inch iPad Pro, on its side: 1194×834, in points
    screen: { width: 1194, height: 834, radius: 18 },
    find: 'refine',
    // Lying at an angle: its screen's top left is the top of the photo, its top edge runs
    // down to the right
    rough: { topLeft: [655, 165], topRight: [1320, 513], bottomRight: [952, 858], bottomLeft: [282, 494] },
    bezel: [6, 6, 6],
  },
  'iphone-dark': {
    photo: 'src/assets/mockups/iphone-dark-photo.jpg',
    // An iPhone 15 Pro lying turned on a dark slatted cabinet, its screen white in a black
    // bezel: 393×852, in points
    screen: { width: 393, height: 852, radius: 55 },
    find: 'refine',
    edge: 'bezel',
    black: 12,
    run: 4,
    // Its top edge runs down to the right, its long sides down to the left
    rough: { topLeft: [890, 290], topRight: [1205, 440], bottomRight: [770, 1005], bottomLeft: [455, 850] },
    bezel: [2, 2, 2],
  },
  'macbook-dark': {
    photo: 'src/assets/mockups/macbook-dark-photo.jpg',
    // A 15-inch MacBook Air, open on a dark cabinet, its screen dark grey (30) in a black
    // bezel: 1440×932, in points; its top corners rounded, its bottom ones square, a notch
    screen: { width: 1440, height: 932, radius: 10, bottomRadius: 0 },
    find: 'refine',
    edge: 'bezel',
    black: 12,
    run: 4,
    // Past the bezel, anything: the lid's lit rim, the slats, the keyboard
    frame: 256,
    rough: { topLeft: [282, 322], topRight: [1005, 108], bottomRight: [1072, 660], bottomLeft: [372, 860] },
    notch: true,
    // The screen's as dark as most notches are: only the bezel's black is the notch
    notchDark: 12,
    bezel: [1, 1, 1],
  },
  imac: {
    photo: 'src/assets/mockups/imac-photo.jpg',
    // A 24-inch iMac, from below and to the left, its screen bright yellow in a black
    // bezel: in a 1920×1080 screen's points (its 4.5K at the scale most people use it)
    screen: { width: 1920, height: 1080, radius: 0 },
    find: 'refine',
    edge: 'bezel',
    black: 12,
    run: 4,
    // Past the bezel, its aluminium edge
    frame: 256,
    // The photo's own screen has big black type close to its left edge and a black box at
    // its bottom right: the line most points agree on is the bezel's
    rough: { topLeft: [333, 283], topRight: [1335, 178], bottomRight: [1337, 851], bottomLeft: [332, 915] },
    bezel: [2, 2, 2],
  },
  'studio-display': {
    photo: 'src/assets/mockups/studio-display-photo.jpg',
    // A Studio Display from below and to the left, its screen black, as black as its bezel:
    // so the glass's edge is found, the first light past it, and the screen set inside it.
    // Its screen is 597.9×336.3mm, its glass about 621×361mm: in a 1920×1080 screen's
    // points, 1994×1159
    screen: { width: 1920, height: 1080, radius: 0 },
    outline: { width: 1994, height: 1159 },
    find: 'refine',
    edge: 'rim',
    // The wall above its top right is barely lighter than the glass
    rise: 6,
    consensus: true,
    rough: { topLeft: [335, 390], topRight: [1365, 180], bottomRight: [1383, 898], bottomLeft: [325, 1062] },
    bezel: [0, 0, 0],
  },
  monitor: {
    photo: 'src/assets/mockups/monitor-photo.jpg',
    // A 27-inch 16:9 monitor on a stand, seen from above and to the left; its screen white,
    // framed in a black bezel. In a 1366×768 screen's points, so a Windows app's window
    // opens on it at the size it would on a laptop
    screen: { width: 1366, height: 768, radius: 0 },
    find: 'bezel',
    middle: [830, 560],
    black: 12,
    run: 5,
    // Clear of the photo's own screen's black text: its headline at the top left, its small
    // print at the bottom left
    bands: { left: [480, 680], right: [400, 840], top: [780, 1240], bottom: [800, 1280] },
    bezel: [1, 1, 1],
  },
  'ipad-dark': {
    photo: 'src/assets/mockups/ipad-dark-photo.jpg',
    // An 11-inch iPad Pro (M4), lying flat, its screen off: 1210×834, in points. Its glass,
    // 249.7×177.5mm, is 1298×923 in the same points: a bezel of 44 all round
    screen: { width: 1210, height: 834, radius: 18 },
    outline: { width: 1298, height: 923 },
    find: 'refine',
    edge: 'rim',
    // The glass's corners: its top edge (the camera's) is the long one up to the right
    rough: { topLeft: [172, 530], topRight: [960, 85], bottomRight: [1412, 462], bottomLeft: [625, 965] },
    // The glass, screen and bezel alike
    bezel: [1, 1, 1],
  },
};

const name = process.argv[2] ?? 'iphone';
const device = DEVICES[name];
if (!device) throw new Error(`No photo called "${name}": one of ${Object.keys(DEVICES).join(', ')}`);
const { photo, screen: SCREEN } = device;
const root = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

const { data, info } = await sharp(root(photo)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;

const luma = (x, y) => {
  const i = (y * W + x) * 3;
  return 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2];
};

/** v = a·u + b through the points, refitted without any more than 1.5px off the line */
function fitLine(points) {
  const solve = (pts) => {
    let su = 0, sv = 0, suu = 0, suv = 0;
    for (const [u, v] of pts) { su += u; sv += v; suu += u * u; suv += u * v; }
    const n = pts.length;
    const a = (n * suv - su * sv) / (n * suu - su * su);
    return [a, (sv - a * su) / n];
  };
  const [a, b] = solve(points);
  return solve(points.filter(([u, v]) => Math.abs(v - (a * u + b)) < 1.5));
}

/**
 * The points most of a side's agree on, when some are off it together (the bezel finder,
 * where a Dynamic Island close to the edge can look like it; or a rim, where the screen's
 * own light can): of the lines through pairs of
 * them, the one the most points lie near, and those points
 */
function consensus(points) {
  const step = Math.max(1, Math.floor(points.length / 40));
  let best = [];
  for (let i = 0; i < points.length; i += step) {
    for (let j = i + step; j < points.length; j += step) {
      const [[u1, v1], [u2, v2]] = [points[i], points[j]];
      if (u2 === u1) continue;
      const a = (v2 - v1) / (u2 - u1);
      const near = points.filter(([u, v]) => Math.abs(v - (v1 + a * (u - u1))) < 1.5);
      if (near.length > best.length) best = near;
    }
  }
  return best;
}

/** Points along a side: over a band [from, to], or several, skipping where none's found */
const sample = (band, edge) => {
  const bands = Array.isArray(band[0]) ? band : [band];
  const out = [];
  for (const [from, to] of bands) {
    for (let k = from; k <= to; k++) {
      const v = edge(k);
      if (v >= 0) out.push([k, v]);
    }
  }
  return out;
};

/** The first k from `from` to `to` where `at(k)` holds, or -1 */
const first = (from, to, at) => {
  const step = to >= from ? 1 : -1;
  for (let k = from; step > 0 ? k <= to : k >= to; k += step) if (at(k)) return k;
  return -1;
};

/** Each side's line: the left and right ones x = a·y + b, the top and bottom y = a·x + b */
function findLit() {
  // The screen's light: bright and a little warm. The frame's highlights are as bright but
  // neutral, so they're left out
  const lit = (x, y) => {
    const i = (y * W + x) * 3;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    return r > 170 && g > 170 && b > 140 && r - b > 8 && r - b < 45;
  };
  // The bands are shares of where the light reaches
  const rows = [];
  for (let y = 0; y < H; y++) if (first(0, W - 1, (x) => lit(x, y)) >= 0) rows.push(y);
  const cols = [];
  for (let x = 0; x < W; x++) if (first(0, H - 1, (y) => lit(x, y)) >= 0) cols.push(x);
  const span = (list, [from, to]) => {
    const [lo, hi] = [list[0], list[list.length - 1]];
    return [Math.round(lo + (hi - lo) * from), Math.round(lo + (hi - lo) * to)];
  };
  const { bands } = device;
  return {
    left: fitLine(sample(span(rows, bands.left), (y) => first(0, W - 1, (x) => lit(x, y)))),
    right: fitLine(sample(span(rows, bands.right), (y) => first(W - 1, 0, (x) => lit(x, y)))),
    top: fitLine(sample(span(cols, bands.top), (x) => first(0, H - 1, (y) => lit(x, y)))),
    bottom: fitLine(sample(span(cols, bands.bottom), (x) => first(H - 1, 0, (y) => lit(x, y)))),
  };
}

function findBezel() {
  // The bezel: black for a good few px running. The screen can be as dark for a pixel or
  // two, rarely for that many, and where it is the fit leaves the point out
  const RUN = device.run ?? 16;
  const black = (x, y) => luma(x, y) <= (device.black ?? 2);
  const bezelAlongRow = (y, dir) => (x) => {
    for (let k = 0; k < RUN; k++) if (!black(x + dir * k, y)) return false;
    return true;
  };
  const bezelAlongCol = (x, dir) => (y) => {
    for (let k = 0; k < RUN; k++) if (!black(x, y + dir * k)) return false;
    return true;
  };
  // The last pixel of the screen before it, looking out from the middle
  const edge = (start, to, isBezel, dir) => {
    const k = first(start, to, isBezel);
    return k < 0 ? -1 : k - dir;
  };
  const [mx, my] = device.middle;
  const { bands } = device;
  return {
    left: fitLine(sample(bands.left, (y) => edge(mx, RUN, bezelAlongRow(y, -1), -1))),
    right: fitLine(sample(bands.right, (y) => edge(mx, W - RUN, bezelAlongRow(y, 1), 1))),
    top: fitLine(sample(bands.top, (x) => edge(my, RUN, bezelAlongCol(x, -1), -1))),
    bottom: fitLine(sample(bands.bottom, (x) => edge(my, H - RUN, bezelAlongCol(x, 1), 1))),
  };
}

function findCorners() {
  const { left, right, top, bottom } = device.find === 'lit' ? findLit() : findBezel();
  // A side is x = a·y + b, an end y = c·x + d: where they meet
  const meet = ([a, b], [c, d]) => {
    const x = (a * d + b) / (1 - a * c);
    return [x, c * x + d];
  };
  return {
    topLeft: meet(left, top),
    topRight: meet(right, top),
    bottomRight: meet(right, bottom),
    bottomLeft: meet(left, bottom),
  };
}

/**
 * From rough corners: across each rough edge (its straight middle), from 30px inside to 30px
 * out, the point where the light steps down most, short of the rim (the first sharp rise);
 * a line fitted through them, along the rough edge (its offset across it, against how far
 * along it is), and the lines met at the corners
 */
function refineCorners() {
  const { rough } = device;
  const order = ['topLeft', 'topRight', 'bottomRight', 'bottomLeft'];
  const R = 30;
  const lines = order.map((from, i) => {
    const [x0, y0] = rough[from];
    const [x1, y1] = rough[order[(i + 1) % 4]];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const t = [(x1 - x0) / len, (y1 - y0) / len];
    // Outward: round the corners clockwise (y down), it's to the left of the way along
    const n = [t[1], -t[0]];
    const at = (k, s) => luma(Math.round(x0 + t[0] * k + n[0] * s), Math.round(y0 + t[1] * k + n[1] * s));
    const points = [];
    for (let k = Math.round(len * 0.15); k <= len * 0.85; k++) {
      const profile = [];
      for (let s = -R; s <= R; s++) profile.push(at(k, s));
      // The rim: the first sharp rise, looking out
      let end = profile.length - 4;
      for (let j = 4; j < profile.length; j++) if (profile[j] - profile[j - 1] > 20) { end = j - 2; break; }
      // The screen's edge: where the black bezel starts, a run of it, looking out (the
      // screen can show thin dark lines, never that much black running), with the frame
      // past it, not more screen (as past a Dynamic Island, as black)
      if (device.edge === 'bezel') {
        const run = device.run ?? 5;
        const black = (j) => profile[j] <= (device.black ?? 12);
        const start = first(1, profile.length - run, (j) => {
          if (black(j - 1)) return false;
          for (let m = 0; m < run; m++) if (!black(j + m)) return false;
          let end = j + run;
          while (end < profile.length && black(end)) end++;
          return end === profile.length || profile[end] < (device.frame ?? 80);
        });
        if (start > 0) points.push([k, start - 0.5 - R]);
        continue;
      }
      // The glass's edge: just before its rim
      if (device.edge === 'rim') {
        const rise = first(1, profile.length - 1, (j) => profile[j] - profile[j - 1] > (device.rise ?? 15));
        if (rise > 0) points.push([k, rise - 0.5 - R]);
        continue;
      }
      let best = 0;
      let edge = -1;
      for (let j = 3; j < end; j++) {
        const drop = (profile[j - 3] + profile[j - 2] + profile[j - 1]) / 3 - (profile[j + 1] + profile[j + 2] + profile[j + 3]) / 3;
        if (drop > best) [best, edge] = [drop, j];
      }
      if (edge >= 0 && best >= 3) points.push([k, edge - R]);
    }
    // s = a·k + b across the edge; as a line in the photo, every p with n·p = c + offset
    const [a, b] = fitLine(device.edge === 'bezel' || device.consensus ? consensus(points) : points);
    const point = (k) => [x0 + t[0] * k + n[0] * (a * k + b), y0 + t[1] * k + n[1] * (a * k + b)];
    return [point(0), point(len)];
  });
  // Where two lines through two points each meet
  const meet = ([[x1, y1], [x2, y2]], [[x3, y3], [x4, y4]]) => {
    const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    const p = x1 * y2 - y1 * x2;
    const q = x3 * y4 - y3 * x4;
    return [(p * (x3 - x4) - (x1 - x2) * q) / d, (p * (y3 - y4) - (y1 - y2) * q) / d];
  };
  const [top, right, bottom, left] = lines;
  return {
    topLeft: meet(left, top),
    topRight: meet(top, right),
    bottomRight: meet(right, bottom),
    bottomLeft: meet(bottom, left),
  };
}

/** The screen inside the glass, by the bezel's width all round, in perspective */
function insideOutline(glass) {
  const map = homography(glass);
  const to = (u, v) => {
    const [a, b, c, d, e, f, g, h, i] = map;
    const z = g * u + h * v + i;
    return [(a * u + b * v + c) / z, (d * u + e * v + f) / z];
  };
  const { outline } = device;
  const du = (outline.width - SCREEN.width) / 2 / outline.width;
  const dv = (outline.height - SCREEN.height) / 2 / outline.height;
  return {
    topLeft: to(du, dv),
    topRight: to(1 - du, dv),
    bottomRight: to(1 - du, 1 - dv),
    bottomLeft: to(du, 1 - dv),
  };
}

const found = device.find === 'refine' ? refineCorners() : findCorners();
const corners = device.outline ? insideOutline(found) : found;

const forward = homography(corners);
const back = invert(forward);

/** A point of the screen, (u, v) from 0 to 1 across it, in the photo, to the pixel */
const at = (u, v) => {
  const [a, b, c, d, e, f, g, h, i] = forward;
  const z = g * u + h * v + i;
  return luma(Math.round((a * u + b * v + c) / z), Math.round((d * u + e * v + f) / z));
};

// The notch, if it has one: dark in the middle of the screen's top edge. Its width, a few
// points down; its depth, down its middle. In points
let notch;
if (device.notch) {
  const dark = (u, v) => at(u, v) < (device.notchDark ?? 60);
  const v = 6 / SCREEN.height;
  const step = 0.25 / SCREEN.width;
  let u0 = 0.5;
  while (dark(u0 - step, v)) u0 -= step;
  let u1 = 0.5;
  while (dark(u1 + step, v)) u1 += step;
  let v1 = 0;
  while (dark(0.5, v1 + 0.25 / SCREEN.height)) v1 += 0.25 / SCREEN.height;
  notch = { width: Math.round((u1 - u0) * SCREEN.width), height: Math.round(v1 * SCREEN.height) };
}

// How far a point of the screen (in its points) is inside its rounded outline: positive
// inside, negative outside
function inside(u, v) {
  const { width: w, height: h } = SCREEN;
  const r = v < 0.5 ? SCREEN.radius : (SCREEN.bottomRadius ?? SCREEN.radius);
  const x = Math.min(u * w, w - u * w);
  const y = Math.min(v * h, h - v * h);
  if (r === 0) return Math.min(x, y);
  if (x >= r || y >= r) return Math.min(x, y);
  return r - Math.hypot(r - x, r - y);
}

// Black out the screen, a little past its outline, so its light doesn't show round a
// screenshot's edges; softened over a couple of pixels into the bezel
const BEZEL = device.bezel;
const GROW = 3; // points past the outline
const out = Buffer.from(data);
const xs = Object.values(corners).map(([x]) => x);
const ys = Object.values(corners).map(([, y]) => y);
const pointsPerPixel = SCREEN.width / Math.hypot(corners.topRight[0] - corners.topLeft[0], corners.topRight[1] - corners.topLeft[1]);
for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
  for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const [a, b, c, d, e, f, g, h, i] = back;
    const z = g * x + h * y + i;
    const u = (a * x + b * y + c) / z;
    const v = (d * x + e * y + f) / z;
    const depth = (inside(u, v) + GROW) / pointsPerPixel; // in pixels
    if (depth <= 0) continue;
    const cover = Math.min(1, depth / 1.5);
    const k = (y * W + x) * 3;
    for (let ch = 0; ch < 3; ch++) out[k + ch] = Math.round(out[k + ch] * (1 - cover) + BEZEL[ch] * cover);
  }
}

mkdirSync(root('src/assets/mockups'), { recursive: true });
mkdirSync(root('src/data/mockups'), { recursive: true });
if (device.cutout) {
  // Cut the device out of a plain, light studio background, so it stands on whatever the
  // page puts under it: the background is everything light reached from the photo's edges,
  // and goes clear; its shading (the device's shadow) stays, as black let through by how
  // much darker it is than the background
  const { background, light } = device.cutout;
  const outside = new Uint8Array(W * H);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const p = y * W + x;
    if (outside[p] || luma(x, y) < light) return;
    outside[p] = 1;
    stack.push(p);
  };
  for (let x = 0; x < W; x++) push(x, 0), push(x, H - 1);
  for (let y = 0; y < H; y++) push(0, y), push(W - 1, y);
  while (stack.length) {
    const p = stack.pop();
    const x = p % W;
    const y = (p - x) / W;
    push(x + 1, y), push(x - 1, y), push(x, y + 1), push(x, y - 1);
  }
  const rgba = Buffer.alloc(W * H * 4);
  for (let p = 0; p < W * H; p++) {
    if (outside[p]) {
      const shade = (background - luma(p % W, Math.floor(p / W))) / background;
      rgba[p * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, shade)));
    } else {
      for (let ch = 0; ch < 3; ch++) rgba[p * 4 + ch] = out[p * 3 + ch];
      rgba[p * 4 + 3] = 255;
    }
  }
  await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(root(`src/assets/mockups/${name}-blank.png`));
} else {
  await sharp(out, { raw: { width: W, height: H, channels: 3 } })
    .jpeg({ quality: 90, mozjpeg: true })
    .toFile(root(`src/assets/mockups/${name}-blank.jpg`));
}

const round = ([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
const meta = {
  photo: { width: W, height: H },
  screen: notch ? { ...SCREEN, notch } : SCREEN,
  corners: Object.fromEntries(Object.entries(corners).map(([k, p]) => [k, round(p)])),
};
writeFileSync(root(`src/data/mockups/${name}.json`), `${JSON.stringify(meta, null, 2)}\n`);
console.log(meta);
