/**
 * Project posters: a project's screen in a device, on its own background, with its name
 * and a line about it. ProjectPoster draws them live: on /work (once a project in
 * projects.ts names its poster) and in the sandbox, where their layers follow the cursor,
 * and at full size on /dev/poster/<slug> (dev only), which scripts/render-posters.mjs saves
 * as an image (public/images/posters/<slug>.jpg) for anywhere a picture is needed.
 *
 * To make one: drop the screenshot(s) in src/assets/posters/, add an entry here, run
 * `pnpm dev`, check /dev/poster/<slug> (try ?bg=…&title=… to experiment), then
 * `node scripts/render-posters.mjs`.
 */

// With the extension, so scripts/render-posters.mjs can load this file in Node too
import { crateColours } from './crates.ts';

export type PosterDevice = 'iphone' | 'macbook' | 'both';

/**
 * How the devices are shown: `flat` stands them up straight and centred under the words;
 * `tilted` leans a big, coloured phone into the poster in 3D, its side catching the light,
 * casting a shadow on a bright wall, with the words small in a corner (or none at all);
 * `studio` stands that phone on the floor of a bright room, leaning back against the wall,
 * lit from the upper left: its shadow falls on the wall to its right and runs on across
 * the floor, like a product photo. In the studio, `background` is the wall's colour
 */
export type PosterLook = 'flat' | 'tilted' | 'studio';

export interface PosterConfig {
  /** The project's slug in projects.ts; also the poster's file name */
  slug: string;
  /** Large, at the top */
  title: string;
  /** A short line over the title */
  eyebrow?: string;
  /** A line under the title */
  tagline?: string;
  /**
   * Any CSS background: a colour, gradient, or url(...). In the studio it's the wall's
   * colour: one of the crates' (crateColours), so the posters match the homepage
   */
  background: string;
  /** Text colour; defaults to near-white. In the studio, the label's ink: black on light walls, cream on dark */
  ink?: string;
  /** Which device(s) hold the screen */
  device: PosterDevice;
  /** Phone screenshot, a file in src/assets/posters/ (portrait, any iPhone size) */
  phone?: string;
  /**
   * Laptop screenshot, a file in src/assets/posters/ (landscape, about 16:10): the web
   * page, shown in a browser window on the MacBook's screen. With `os: 'windows'`, a
   * screenshot of one app's window instead, any size, which is shown open on a Windows desktop
   */
  laptop?: string;
  /** MacBook: the address in the browser's bar (a domain), when the site has a public one */
  site?: string;
  /**
   * The laptop: a MacBook Pro (the default), or `windows`, a Windows laptop: no notch, a
   * graphite body, and the screen a Windows desktop with the app's window open on it
   */
  os?: 'macos' | 'windows';
  /** `flat` (the default), `tilted` or `studio` */
  look?: PosterLook;
  /** Tilted and studio: the phone's body colour (a coloured aluminium frame); defaults to graphite */
  frame?: string;
  /** Tilted: how far the phone turns in the poster's plane, in degrees (default 10) */
  angle?: number;
  /** Set to false for no words at all, only the device */
  text?: boolean;
  /** Studio: the label's specs, as [name, value], a few short ones */
  specs?: [string, string][];
  /** Studio: where its source is available, e.g. 'GitHub' (printed "Source available, on GitHub") */
  source?: string;
  /**
   * Studio: which way the shadows turn from the wall's hue. 1 (the default) turns them
   * towards red, as in a real warm room; 0 keeps the wall's own hue, for cool walls (sage,
   * sky, lilac), where turning goes muddy
   */
  shadeTurn?: number;
}

export const posters: PosterConfig[] = [
  {
    slug: 'matchfind',
    title: 'MatchFind',
    eyebrow: 'Matchmaking platform',
    // From the app: games with open spots, players attending, a price per player
    tagline: 'Find players for your next game.',
    // The stuff crate's green, for the pitch
    background: crateColours.stack,
    ink: '#141414',
    device: 'macbook',
    laptop: 'matchfind-laptop.png',
    look: 'studio',
    frame: '#c3c6cb',
    shadeTurn: 0,
    specs: [
      ['Year', '2020'],
      ['Sport', 'Football'],
      ['Stage', 'Beta'],
    ],
    source: 'GitHub',
  },
  {
    slug: 'convencionados',
    title: 'Convencionados',
    eyebrow: 'SNS provider search',
    tagline: 'Where to get SNS-covered exams, near you.',
    // The uses crate's sky blue, near its own brand blue
    background: crateColours.web3,
    ink: '#141414',
    device: 'macbook',
    laptop: 'convencionados-laptop.webp',
    site: 'convencionados.xyz',
    look: 'studio',
    frame: '#c3c6cb',
    shadeTurn: 0,
    // From the site: the official list, refreshed monthly, and its count of providers
    specs: [
      ['Year', '2026'],
      ['Updated', 'Monthly'],
      ['Providers', '2,979'],
    ],
  },
  {
    slug: 'wseduca',
    title: 'WSEduca',
    eyebrow: 'School management',
    // What it does for its client: every school a municipality runs, from one portal
    tagline: 'Every school in the municipality, in one portal.',
    // The watching crate's navy, near the portal's own banner, the label in the site's cream
    background: crateColours.dev,
    ink: '#f8edd9',
    device: 'macbook',
    laptop: 'wseduca-laptop.webp',
    look: 'studio',
    frame: '#c3c6cb',
    shadeTurn: 0,
    specs: [
      ['Year', '2020'],
      ['Built at', 'Medidata'],
      ['Stage', 'Pilot'],
    ],
  },
  {
    slug: 'easy2rec',
    title: 'Easy2rec',
    eyebrow: 'Lesson recorder',
    // The app's own tiles: slides, PDFs, a whiteboard and the camera, all in one recording
    tagline: 'Slides, whiteboard and camera, in one recording.',
    // The work crate's orange, against the screen's blue; the laptop in graphite
    background: crateColours.work,
    ink: '#141414',
    device: 'macbook',
    os: 'windows',
    laptop: 'easy2rec-window.png',
    look: 'studio',
    frame: '#3b3e44',
    specs: [
      ['Year', '2015'],
      ['Platform', 'Windows'],
      ['Status', 'Sunset'],
    ],
  },
  {
    slug: 'seen',
    title: 'Seen',
    eyebrow: 'Media tracker',
    // The app's own line, from its sign-in screen
    tagline: 'Your films and shows, remembered.',
    // The watching crate's navy (Seen is what feeds the media pages), the phone in deep orange,
    // the label in the site's cream
    background: crateColours.dev,
    ink: '#f8edd9',
    device: 'iphone',
    phone: 'seen-iphone.jpg',
    // Stood on the floor, leaning on the wall, like a product photo, its details on a
    // label down the side
    look: 'studio',
    frame: '#a21e05',
    shadeTurn: 0,
    specs: [
      ['Year', '2026'],
      ['Hosting', 'Self-hosted'],
      ['API', 'Public'],
    ],
    source: 'GitHub',
  },
  {
    slug: 'sporttransfers',
    title: 'SportTransfers',
    eyebrow: 'Transfer market',
    // The app's own tabs: players and clubs searching, or offering
    tagline: 'Who’s searching, who’s offering.',
    // The work crate's orange, the phone in the app's indigo
    background: crateColours.work,
    ink: '#141414',
    device: 'iphone',
    phone: 'sporttransfers-iphone.jpg',
    look: 'studio',
    frame: '#3d3ab5',
    specs: [
      ['Year', '2017'],
      ['Sport', 'Football'],
      ['Status', 'Sunset'],
    ],
  },
  {
    slug: 'framie',
    title: 'Framie',
    eyebrow: 'IRL collections',
    // The app's own tabs and button: collections of places, to get and go to
    tagline: 'Places to go, in collections.',
    // The whoami crate's cream, the phone in the red-orange of the app's icon
    background: crateColours.ai,
    ink: '#141414',
    device: 'iphone',
    phone: 'framie-iphone.jpg',
    look: 'studio',
    frame: '#e0483a',
    specs: [
      ['Year', '2018'],
      ['Built at', 'Red Adviser'],
      ['Status', 'Sunset'],
    ],
  },
  {
    slug: 'scouting',
    title: 'Scouting',
    eyebrow: 'Player scouting',
    // From the app's welcome: players, teams, squads and events, all managed in it
    tagline: 'Every player, team and event.',
    // The uses crate's greige, the phone in a deep teal, near the app's own cyan
    background: crateColours.gear,
    ink: '#141414',
    device: 'iphone',
    phone: 'scouting-iphone.jpg',
    look: 'studio',
    frame: '#1f6f7c',
    specs: [
      ['Year', '2019'],
      ['Client', 'Undisclosed'],
      ['Status', 'Private'],
    ],
  },
  {
    slug: 'bigodds',
    title: 'BigOdds',
    eyebrow: 'Sports betting',
    // The match screen's own sections: Probabilidades, Previsões, Odds
    tagline: 'Probabilities, predictions, odds.',
    // The stuff crate's green, for the pitch, the phone in the app's away-team yellow
    background: crateColours.stack,
    ink: '#141414',
    device: 'iphone',
    phone: 'bigodds-iphone.jpg',
    look: 'studio',
    frame: '#f2c044',
    shadeTurn: 0,
    specs: [
      ['Year', '2017'],
      ['Built at', 'Red Adviser'],
      ['Status', 'Sunset'],
    ],
  },
];

/**
 * The title's size for its length: 132px for a short name like "Seen", smaller for long
 * ones, so it always fits across the poster ("Convencionados" comes out at 85px)
 */
export const posterTitleSize = (title: string) => Math.round(Math.max(64, Math.min(132, (132 * 9) / Math.max(title.length, 1))));


/** The poster size, in CSS pixels: 4:5, saved at this size */
export const POSTER_SIZE = { width: 1080, height: 1350 };
