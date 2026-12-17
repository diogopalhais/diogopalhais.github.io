/**
 * The grain shared by the pre-rendered pictures that sit in the grain sky: the clouds
 * (scripts/render-sky.mjs) and the crates (scripts/render-crates.mjs), so they read as
 * printed on the same paper. Grey noise round mid-grey, laid over the picture in soft
 * light; the picture's transparency is kept, so the clear ground gets none.
 */
import sharp from 'sharp';

/** How strong the grain is: the spread of the noise round mid-grey, in levels of 255 */
export const GRAIN = 44;

/** A repeatable random series, so every run makes the same grain */
export function series(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

/** The picture (any format sharp reads) with grain over its ink, as a PNG buffer */
export async function printGrain(input, seed, strength = GRAIN) {
  const { width, height } = await sharp(input).metadata();
  const alpha = await sharp(input).ensureAlpha().extractChannel('alpha').toBuffer();
  const rand = series(seed);
  const noise = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    const v = Math.max(0, Math.min(255, Math.round(128 + (rand() + rand() + rand() - 1.5) * strength)));
    noise[i * 3] = noise[i * 3 + 1] = noise[i * 3 + 2] = v;
  }
  const inked = await sharp(input)
    .removeAlpha()
    .composite([{ input: noise, raw: { width, height, channels: 3 }, blend: 'soft-light' }])
    .removeAlpha()
    .toBuffer();
  return sharp(inked).joinChannel(alpha).png().toBuffer();
}
