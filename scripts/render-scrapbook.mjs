/**
 * Makes the scrapbook's pictures small enough to keep a whole book on the page: a copy of
 * each picture in src/data/scrapbook.ts, 640px wide at most, as
 * public/images/scrapbook/<id>.webp (transparent ones stay transparent, their empty margins
 * cut off), and their shapes in src/data/scrapbook-images.json, which the book uses to give
 * each picture its height before it loads. The work page's device photos
 * (src/assets/photos/*-transparent) come with a soft shadow round the device, and the scrapbook
 * gives everything stuck in it the same thin shadow (ScrapbookItem.css), so theirs is taken off
 * here.
 *
 *   node scripts/render-scrapbook.mjs
 *
 * Reads scrapbook.ts with Node's own TypeScript support (Node 23.6 or later).
 *
 * The scrapbook's editor (scripts/scrapbook-editor/save.mjs, in dev) makes the small copy of
 * a picture it puts in with renderPicture(), one at a time, before it saves.
 */
import sharp from 'sharp';
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const outDir = `${root}public/images/scrapbook`;

/**
 * Takes a photo's soft shadow off: keeps what's solid (the device) and a few pixels round it
 * (its smoothed edge), and clears the rest, which is the shadow
 */
async function withoutShadow(source) {
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const EDGE = 3;
  const solid = new Uint8Array(width * height);
  for (let i = 0; i < solid.length; i++) solid[i] = data[i * 4 + 3] >= 250 ? 1 : 0;
  // Grow the solid part by EDGE pixels, across then down
  const across = new Uint8Array(solid.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let hit = 0;
      for (let d = -EDGE; d <= EDGE && !hit; d++) {
        const xx = x + d;
        if (xx >= 0 && xx < width && solid[y * width + xx]) hit = 1;
      }
      across[y * width + x] = hit;
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let hit = 0;
      for (let d = -EDGE; d <= EDGE && !hit; d++) {
        const yy = y + d;
        if (yy >= 0 && yy < height && across[yy * width + x]) hit = 1;
      }
      if (!hit) data[(y * width + x) * 4 + 3] = 0;
    }
  }
  return sharp(data, { raw: { width, height, channels: 4 } }).png().toBuffer();
}

/** One picture's small copy, as public/images/scrapbook/<id>.webp (or in `dir`): its width, height and size */
export async function renderPicture(picture, dir = outDir) {
  // From public/ when it starts with a slash, else from the project's root
  const source = picture.src.startsWith('/') ? `${root}public${picture.src}` : `${root}${picture.src}`;
  const { hasAlpha } = await sharp(source).metadata();
  const clean = /-transparent\.\w+$/.test(picture.src) ? await withoutShadow(source) : source;
  // A cut-out's transparent margin would make it look smaller than its box: trim it
  const trimmed = hasAlpha ? await sharp(clean).trim().toBuffer() : clean;
  mkdirSync(dir, { recursive: true });
  return sharp(trimmed)
    .resize({ width: 640, withoutEnlargement: true })
    .webp({ quality: 82, alphaQuality: 90 })
    .toFile(`${dir}/${picture.id}.webp`);
}

// Run as a script: every picture in the book, made again from nothing, in a folder of their
// own first; the old copies are replaced only when every one is made (a picture missing
// stops it, naming the file, and leaves the book's copies as they were)
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { scrapbookPictures } = await import('../src/data/scrapbook.ts');
  const fresh = `${outDir}.new`;
  rmSync(fresh, { recursive: true, force: true });
  const shapes = {};
  try {
    for (const picture of scrapbookPictures) {
      const info = await renderPicture(picture, fresh);
      shapes[picture.id] = { width: info.width, height: info.height };
      console.log(`${picture.id.padEnd(24)} ${info.width}x${info.height} ${Math.round(info.size / 1024)}KB`);
    }
  } catch (error) {
    rmSync(fresh, { recursive: true, force: true });
    console.error(`Stopped, nothing changed: ${error.message}`);
    process.exit(1);
  }
  rmSync(outDir, { recursive: true, force: true });
  renameSync(fresh, outDir);
  writeFileSync(`${root}src/data/scrapbook-images.json`, `${JSON.stringify(shapes, null, 2)}\n`);
  console.log(`${scrapbookPictures.length} pictures`);
}
