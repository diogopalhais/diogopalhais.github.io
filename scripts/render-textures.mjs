/**
 * Makes the paper texture in public/textures, a seamless tile. (The grain beside it,
 * grain.webp, is orbit.linear.app's: 512px, white with about 14% punched out. Used as a
 * mask, --grain and --grain-fine in global.css, it takes specks out of text and lines, the
 * way ink breaks up on paper.)
 *
 * - paper.webp: the sheet. A fine, even mottle around the page's own #171717, with a few
 *   lighter specks. Laid over the page with `lighten`, it only shows where the page
 *   is darker than it, so it textures the dark paper and leaves pictures alone.
 *
 * Seeded, so every run makes the same files. Run: node scripts/render-textures.mjs
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const OUT = new URL('../public/textures/', import.meta.url);
mkdirSync(OUT, { recursive: true });

function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const noise = (size, random) => Float32Array.from({ length: size * size }, random);

// A box blur that wraps around the edges, so the tile stays seamless
function blur(src, size, r) {
  const pass = (a, dx, dy) => {
    const out = new Float32Array(a.length);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        let sum = 0;
        for (let k = -r; k <= r; k++) {
          const xx = (x + k * dx + size) % size;
          const yy = (y + k * dy + size) % size;
          sum += a[yy * size + xx];
        }
        out[y * size + x] = sum / (2 * r + 1);
      }
    return out;
  };
  return pass(pass(src, 1, 0), 0, 1);
}

// The value below which `share` of the samples fall
const quantile = (a, share) => Float32Array.from(a).sort()[Math.floor(a.length * share)];

// ---------- Paper ----------
// Fine and even, with nothing big in it: on a dark ground, anything larger than a few pixels
// (blotches, fibres) shows the tile repeating, as a pattern. So a fine mottle a few levels
// either side of the page's #171717 (23), and a scattering of single specks
{
  const size = 256;
  const random = rng(11);
  const mottle = blur(noise(size, random), size, 1);
  const lo = quantile(mottle, 0.01);
  const hi = quantile(mottle, 0.99);
  const lum = mottle.map((v) => 21 + Math.min(1, Math.max(0, (v - lo) / (hi - lo))) * 6);
  for (let n = 0; n < 260; n++) {
    const i = Math.floor(random() * lum.length);
    lum[i] += 4 + random() * 6;
  }

  const rgb = Buffer.alloc(size * size * 3);
  for (let i = 0; i < lum.length; i++) {
    const v = Math.round(Math.min(255, lum[i]));
    rgb[i * 3] = v + 1; // a hint of warmth, like the site's cream ink
    rgb[i * 3 + 1] = v;
    rgb[i * 3 + 2] = Math.max(0, v - 1);
  }
  await sharp(rgb, { raw: { width: size, height: size, channels: 3 } })
    .webp({ lossless: true })
    .toFile(new URL('paper.webp', OUT).pathname);
}

console.log('textures written to public/textures');
