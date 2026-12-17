/**
 * A colour for each section, taken from the homepage's night sky (GrainSky,
 * scripts/render-sky.mjs): the clouds' coral, pink, violet and blue rim, the cream of the
 * stars, and the deep violet of the clouds' shaded undersides. The posters use them as
 * their walls. The crates themselves are dark grey (CRATE_PLASTIC, below).
 */
export const crateColours = {
  work: '#ff6b3d', // coral
  stack: '#ff62b6', // pink
  dev: '#1f62ff', // blue, the clouds' rim
  ai: '#6a50d2', // violet
  web3: '#f6ecdf', // cream, the stars
  gear: '#3d2e8f', // deep violet, the clouds' undersides
} as const;

/**
 * The crates' moulded plastic, in the pre-rendered crates (public/images/crates/<id>.webp):
 * one dark grey, so their stickers do the telling apart. Re-render with
 * scripts/render-crates.mjs after changing it.
 */
export const CRATE_PLASTIC = '#3c3e43';

export type CrateImage = keyof typeof crateColours;

/** The crates the site shows (the sandbox's), the ones scripts/render-crates.mjs renders */
export const shownCrates: CrateImage[] = ['web3'];
