/**
 * The screenshots posters are made from (src/assets/posters), as URLs. They go through
 * Astro's image pipeline: pages that ship (the work page, the sandbox) get a WebP sized for
 * how large the screen is drawn there, not the full screenshot; /dev/poster, which saves
 * posters at 2x, gets the original.
 */
import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/posters/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
});
const meta = (file: string) => files[`/src/assets/posters/${file}`]?.default;

/** Every screenshot's file name */
export const posterScreenFiles = () => Object.keys(files).map((path) => path.split('/').pop()!);

/**
 * A screenshot's URL: as a WebP no wider than `width` (px), or the original when no width
 * is asked for (only /dev/poster does that, and it never ships)
 */
export async function posterScreen(file: string | undefined, width?: number): Promise<string | undefined> {
  const image = file ? meta(file) : undefined;
  if (!image) return undefined;
  if (!width) return image.src;
  const out = await getImage({ src: image, width: Math.min(width, image.width), format: 'webp', quality: 82 });
  return out.src;
}
