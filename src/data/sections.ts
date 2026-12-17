import { crateColours, type CrateImage } from './crates';

export type Hue = 'orange' | 'red' | 'green' | 'cobalt' | 'aluminium' | 'yellow';

/** The crate a section is kept in, shown as its page's lid (SectionLid) */
export interface SectionCrate {
  /** Pre-rendered crate (public/images/crates/<image>.webp), which also sets its colour */
  image: CrateImage;
  description: string;
  /** Sticker rotation, so no two labels sit quite straight */
  tilt: number;
  /** Where the sticker was slapped on, as % of the crate (centre point) */
  spot: [number, number];
}

export interface Section {
  slug: string;
  label: string;
  hue: Hue;
  crate?: SectionCrate;
}

export const sections: Section[] = [
  { slug: '', label: '~', hue: 'orange' },
  {
    slug: 'work',
    label: 'work',
    hue: 'cobalt',
    crate: { image: 'work', description: "things I've shipped", tilt: -3, spot: [48, 76] },
  },
  {
    slug: 'sandbox',
    label: 'sandbox',
    hue: 'yellow',
    crate: { image: 'gear', description: 'half-built ideas', tilt: 1.5, spot: [51, 76] },
  },
];

/** The hue for a pathname: its top-level section, falling back to the home hue. */
export function hueForPath(pathname: string): Hue {
  const slug = pathname.split('/').filter(Boolean)[0] ?? '';
  return sections.find((s) => s.slug === slug)?.hue ?? 'orange';
}

/**
 * A section's crate, ready for the shelf or a page lid. Both ends share the id, so
 * Astro's view transitions carry the crate (and its sticker) from one to the other.
 */
export function sectionCrate(slug: string) {
  const section = sections.find((s) => s.slug === slug);
  if (!section?.crate) return undefined;
  const { image, description, tilt, spot } = section.crate;
  return {
    id: `home-${slug}`,
    label: section.label,
    href: `/${slug}/`,
    image,
    colour: crateColours[image],
    hue: section.hue,
    description,
    tilt,
    spot,
  };
}
