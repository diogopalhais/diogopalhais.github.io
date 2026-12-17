/**
 * Prints a rendered crate the way the homepage's clouds are printed (render-sky.mjs), so
 * the two read as one picture: the clouds' off-register blue rim behind it, then their
 * grain (print-grain.mjs). The render's own shading stays (flattening it into tones turned
 * the slots and shadows into noise at the size the crates are shown).
 */
import sharp from 'sharp';
import { printGrain } from './print-grain.mjs';

/** The clouds' rim */
const RIM = [0x1f, 0x62, 0xff];

/** The crate (PNG or WebP buffer) printed, as a PNG buffer */
export async function printCrate(input, seed = 5, { rim = 10, offset = [6, -4], strength = 0.5 } = {}) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const raw = { width, height, channels: 4 };
  const crate = await sharp(data, { raw }).png().toBuffer();

  // The rim: the crate's shape, grown and nudged off register, in the clouds' blue
  const alpha = await sharp(data, { raw }).extractChannel(3).raw().toBuffer();
  const grown = await sharp(alpha, { raw: { width, height, channels: 1 } })
    .blur(rim * 0.6)
    .threshold(10)
    .extractChannel(0)
    .raw()
    .toBuffer();
  const [dx, dy] = offset;
  // Two passes, as sharp crops before it pads within one
  const padded = await sharp(grown, { raw: { width, height, channels: 1 } })
    .extend({ left: Math.max(0, dx), right: Math.max(0, -dx), top: Math.max(0, dy), bottom: Math.max(0, -dy), background: { r: 0, g: 0, b: 0 } })
    .extractChannel(0)
    .raw()
    .toBuffer();
  const shifted = await sharp(padded, { raw: { width: width + Math.abs(dx), height: height + Math.abs(dy), channels: 1 } })
    .extract({ left: Math.max(0, -dx), top: Math.max(0, -dy), width, height })
    .extractChannel(0)
    .raw()
    .toBuffer();
  // Thinner and fainter than the clouds' rim, so it reads as a print edge, not a glow
  for (let i = 0; i < shifted.length; i++) shifted[i] = Math.round(shifted[i] * strength);
  const blue = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i++) blue.set(RIM, i * 3);
  const rimLayer = await sharp(blue, { raw: { width, height, channels: 3 } }).joinChannel(shifted, { raw: { width, height, channels: 1 } }).png().toBuffer();

  const printed = await sharp(rimLayer).composite([{ input: crate }]).png().toBuffer();
  return printGrain(printed, seed * 13);
}
