/**
 * Dresses a page in a sky theme (data/sky-themes.ts): the theme's mark on <html>, which the
 * sky's colours follow (GrainSky's styles) and its cloud pictures. Used when a visitor picks a theme (GrainSky), and on the way to every page
 * a click leads to (BaseLayout), as a client-side navigation brings in the new page without
 * the theme the visitor picked.
 */
import { skyFolder } from '@/data/sky-themes';

export function applySkyTheme(doc: Document, theme: string) {
  doc.documentElement.dataset.skyTheme = theme;
  const folder = skyFolder(theme);
  doc.querySelectorAll<HTMLImageElement>('img[data-sky-bank]').forEach((img) => {
    const base = `${folder}${img.dataset.skyBank}-`;
    const width = Number(img.dataset.skyWidth);
    img.srcset = `${base}${width}.webp ${width}w, ${base}${width * 2}.webp ${width * 2}w`;
    img.src = `${base}${width}.webp`;
  });
}
