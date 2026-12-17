/**
 * A blank scrapbook for the sandbox: the same book as the homepage's (Scrapbook.jsx, plain),
 * with nothing in it, to show the book itself and how its pages turn. A bare cover (no label)
 * and four spreads of bare paper (no titles, so no headings, cards or tabs).
 */
import type { ScrapbookSpread, ScrapbookVolume } from './scrapbook';

const blank = (slug: string): ScrapbookSpread => ({ slug, title: '', subtitle: '', items: [] });

export const scrapbookDemo: ScrapbookVolume = {
  name: '',
  label: false,
  cover: '#1d3b6b',
  updated: '',
  chapters: [
    {
      slug: 'pages',
      title: '',
      spreads: [blank('one'), blank('two'), blank('three'), blank('four')],
    },
  ],
  extras: { cover: [], contents: [], intro: [] },
};
