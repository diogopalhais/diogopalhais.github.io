/**
 * The scrapbook ready for the home page (Scrapbook.jsx): each logo sticker gets its brand's mark here, on the server, so the logo
 * library stays off the page. The build fails when a logo has no mark.
 */
import { scrapbook } from './scrapbook';
import { markFor } from './brands';

const withMark = (item: { type: string; brand?: string }) =>
  item.type === 'logo' && item.brand ? { ...item, mark: markFor(item.brand) } : item;

export const scrapbookVolume = {
  ...scrapbook,
  chapters: scrapbook.chapters.map((chapter) => ({
    ...chapter,
    spreads: chapter.spreads.map((spread) => ({ ...spread, items: spread.items.map(withMark) })),
  })),
};

const missing = scrapbookVolume.chapters
  .flatMap((chapter) => chapter.spreads.flatMap((spread) => spread.items))
  .filter((item) => item.type === 'logo' && !('mark' in item && item.mark));
if (missing.length) throw new Error(`scrapbook: no logo for ${missing.map((item) => ('brand' in item ? item.brand : '')).join(', ')}`);
