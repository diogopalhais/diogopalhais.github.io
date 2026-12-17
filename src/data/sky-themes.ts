/**
 * The sky's themes (GrainSky): the colourings of its clouds, which the visitor picks at the
 * top right of the homepage (SkyThemes). Each theme's clouds are pictures painted by
 * scripts/render-sky.mjs, in public/images/sky/<id>/ (night's in public/images/sky/
 * itself); its sky colours are in GrainSky's styles. Keep the three in step.
 */
export interface SkyTheme {
  id: string;
  name: string;
  /** The clouds' body, lit band and lit top, for the picker's swatch */
  swatch: [string, string, string];
}

export const skyThemes: SkyTheme[] = [
  { id: 'halo', name: 'Halo', swatch: ['#3b3ff0', '#6aaec4', '#e4503a'] },
  { id: 'night', name: 'Night', swatch: ['#6a50d2', '#ff62b6', '#ff6b3d'] },
  { id: 'porto', name: 'Dragão', swatch: ['#00428c', '#0080c6', '#f4f1ea'] },
  { id: 'aurora', name: 'Aurora', swatch: ['#0f5f56', '#2fd39a', '#d9ff7a'] },
  { id: 'ember', name: 'Ember', swatch: ['#8c1d3f', '#ff6a2b', '#ffcf3f'] },
  { id: 'dusk', name: 'Dusk', swatch: ['#3e3552', '#86698a', '#cfae98'] },
];

/** The theme shown until a visitor picks another */
export const DEFAULT_SKY = 'halo';

/** Where a theme's cloud pictures are */
export const skyFolder = (id: string) => (id === 'night' ? '/images/sky/' : `/images/sky/${id}/`);
