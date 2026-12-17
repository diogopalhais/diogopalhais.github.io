/**
 * The soap film every bubble button on the homepage is made of (BubbleButton),
 * in one place so every button matches. The buttons sit on the dark night sky, so their
 * wrappers say data-theme="dark".
 *
 * Built as Bubble UI's installation asks: the catalogue's dark-page defaults (Rainbow
 * glass), with the configuration chosen in the catalogue over them. That configuration
 * wins wherever it sets a value, including its oil, lighting and reflection settings.
 */

// The catalogue's approved default material for dark pages
const darkDefaults = {
  glass: 0.95,
  iridescence: 2,
  filmScale: 4.85,
  oilOpacity: 1,
  oilCoverage: 1,
  oilEdge: 18,
  oilEdgeFade: 1,
  clearCenter: 0.73,
  thickness: 480,
  drainage: 0.35,
  swirl: 0.5,
  reflectivity: 1.3,
  refraction: 0.15,
  dispersion: 1,
  bevel: 14,
};

// The configuration chosen in the catalogue, exactly as given
const chosen = {
  iridescence: 0.25,
  filmScale: 2.5,
  oilCoverage: 0.73,
  oilEdgeFade: 2.33,
  clearCenter: 0.57,
  soapPaletteRed: '#e494dc',
  soapPaletteGold: '#e7b3d2',
  soapPaletteGreen: '#b9a8e6',
  soapPaletteCyan: '#9aafea',
  soapPaletteBlue: '#8c82eb',
  soapPaletteViolet: '#bd7ee0',
  seeThrough: 1,
  seeThroughBend: 0.04,
  opacity: 0.55,
  windowLength: 1.3,
  windowMargin: 0.85,
  windowBend: 0.75,
  windowSize: 0.75,
  windowWidth: 0.8,
  windowGradient: 0.96,
  windowHead: 0.7,
  windowTail: 0.6,
  glintSize: 1.65,
  glintIntensity: 0,
  glintDistance: -0.45,
  glintHeight: 0.65,
  windowIntensity: 0.85,
  windowTwin: false,
  bottomShade: true,
  bottomShadeColor: '#ffffff00',
  refraction: 0.2,
  glass: 1,
  wobble: 0.15,
  speed: 4,
  seed: 340,
};

// The body's colour follows the page (black on this dark sky), so opacity 0.55 above makes
// a dark, see-through body. The installed default tint is white, which on a dark page
// would fill the buttons light grey under their white text.
const tint = 'auto';

export const bubbleMaterial = { ...darkDefaults, ...chosen, tint };
