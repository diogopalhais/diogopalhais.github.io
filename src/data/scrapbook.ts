/**
 * The scrapbook (/scrapbook): everything on this site in one book, stuck in by chapter (who I
 * am, my work, what I use, what I watch, and the rest), with the paper bits a scrapbook
 * collects around it (tape, tickets, notes, stickers). Scrapbook shows it as a notebook
 * whose pages turn.
 *
 * A chapter is one spread or more. A spread's title and a line under it head its left page
 * (and the right page can have its own); its things
 * fill both pages. A thing's place is in percent of the page's width, for x, y and its width
 * alike (a page is 143 of those tall). Things later in a list lie on top of earlier ones.
 *
 * The book shows small copies of the pictures, made by scripts/render-scrapbook.mjs, which
 * also measures their shapes (scrapbook-images.json). After adding a picture, run:
 *
 *   node scripts/render-scrapbook.mjs
 *
 * A picture's src is under public/ when it starts with a slash, else from the project's root
 * (the work page's photographs, in src/assets). This file is read by that script with Node's
 * own TypeScript support, so it imports nothing. Every word in the book is written by hand
 * (Reenie Beanie and Permanent Marker). Brand logos come in as stickers (data/brands.ts).
 */

/** Where a thing sits on its page, and where it leads when it's clicked */
interface Placed {
  page: 'left' | 'right';
  x: number;
  y: number;
  /** Width, in percent of the page's width; for a label or a stamp, the size of its words */
  w: number;
  /** Degrees, a few either way */
  tilt: number;
  /** A page on this site, or another site: clicking it goes there instead of turning */
  href?: string;
}

/**
 * How a picture is stuck in. print: a photo with a white border, taped on. polaroid: a white
 * frame with a wide foot, its label written on it. stamp: a postage stamp, perforated.
 * torn: torn out of a magazine. cutout: an object with its background removed. plain: a
 * cover or poster, no border, taped at a corner. sticker: a sticker, flat on the paper. button:
 * a pin badge. ink: a rubber stamp's print, in ink on the page.
 */
export type ScrapbookKind = 'print' | 'polaroid' | 'stamp' | 'torn' | 'cutout' | 'plain' | 'sticker' | 'button' | 'ink';

export interface ScrapbookPicture extends Placed {
  type: 'picture';
  /** Unique in the book; also the name of its small copy (public/images/scrapbook/<id>.webp) */
  id: string;
  src: string;
  /** Its name, read by screen readers */
  title: string;
  /** More about it, read with its name by screen readers */
  note?: string;
  kind: ScrapbookKind;
  /** A few words written next to it on the page (on a polaroid, on its foot) */
  label?: string;
  /**
   * Where the label goes: under the picture, ending at its right edge (when not set), from
   * its left edge or in its middle; or over it, the same three ways (`top-left`, `top`,
   * `top-right`). To keep clear of a picture that overlaps it.
   */
  labelAt?: 'left' | 'center' | 'top-left' | 'top' | 'top-right';
  /** The label moved from there, across and down, in the page's units (as x and y) */
  labelX?: number;
  labelY?: number;
  /**
   * How a print or a cover is held down, when not by its own strip of tape: `corners`, a strip
   * across each top corner; `none`, by nothing of its own (a strip of tape in the list
   * after it does it)
   */
  fix?: 'corners' | 'none';
}

/**
 * How a thing's words are set, when not as its kind usually is. In them, words may be marked:
 * **highlighted**, __underlined__, !!gone over in heavier ink!!, ~~crossed out~~, ((ringed))
 * or [a link](https://example.com)
 */
interface Worded {
  /** hand: the handwriting. marker: the titles' felt-tip. typed: a typewriter. print: the site's own font */
  font?: 'hand' | 'marker' | 'typed' | 'print';
  align?: 'left' | 'center' | 'right';
  /** The highlighter's colour (yellow when not set) */
  highlight?: string;
}

/** plain: masking tape. grid: see-through tape printed with squares. hazard: black and yellow
 * stripes. ruler: a tape measure's marks */
export type ScrapbookPattern = 'plain' | 'grid' | 'hazard' | 'ruler';

/** A strip of paper tape */
export interface ScrapbookTape extends Placed {
  type: 'tape';
  pattern: ScrapbookPattern;
  color: string;
}

/** A ticket: its title, a line or two, and a stub with a barcode */
export interface ScrapbookTicket extends Placed {
  type: 'ticket';
  title: string;
  lines: string[];
  color: string;
}

/** A till receipt, a list of lines and a total */
export interface ScrapbookReceipt extends Placed, Worded {
  type: 'receipt';
  title: string;
  lines: string[];
  total?: string;
  /** The words' size, in percent of the page's width: when not set, they grow with its width */
  size?: number;
}

/** A luggage tag on a string */
export interface ScrapbookTag extends Placed {
  type: 'tag';
  text: string;
  color: string;
}

/** A strip of label, a few words on it */
export interface ScrapbookLabel extends Placed, Worded {
  type: 'label';
  text: string;
  color: string;
  /** The words' size, in percent of the page's width: when not set, they grow with its width */
  size?: number;
}

/** A sticky note; its words, or a list of boxes to tick */
export interface ScrapbookNote extends Placed, Worded {
  type: 'note';
  /** A heading over the words: the writing gets smaller, and a list loses its boxes */
  title?: string;
  text?: string;
  list?: string[];
  color: string;
  /** The writing's size, for more words than the note's own size fits */
  size?: number;
  /** The room between lines, in lines (1.05 when not set) */
  spacing?: number;
}

/**
 * Doodles a developer draws in the margin of a maths notebook: sums, pi, an integral, a
 * square root, infinity, axes with a curve, a compass circle, a right triangle, a cube,
 * braces, a code tag, an arrow, a star, a bolt, a tick
 */
export type ScrapbookShape =
  | 'sigma'
  | 'pi'
  | 'integral'
  | 'sqrt'
  | 'infinity'
  | 'axes'
  | 'circle'
  | 'triangle'
  | 'cube'
  | 'braces'
  | 'code'
  | 'arrow'
  | 'star'
  | 'bolt'
  | 'check'
  | 'cross'
  // Wide lines, to divide a page: drawn on a box wider than tall
  | 'squiggle'
  | 'coil'
  | 'soundwave';

/** A doodle drawn on the page in pen or pencil: its colour is the ink's */
export interface ScrapbookDoodle extends Placed {
  type: 'doodle';
  shape: ScrapbookShape;
  color: string;
}

/**
 * A patch filled in with a marker, as in a sketchbook: strokes side by side, uneven at their
 * ends and darker where they overlap. Put before a picture in the list, it's a ground of
 * colour behind it.
 */
export interface ScrapbookMarker extends Placed {
  type: 'marker';
  color: string;
  /** How tall it is for its width (1 when not set) */
  ratio?: number;
  /** How many strokes (9 when not set), and which way they run (down when not set) */
  strokes?: number;
  across?: boolean;
  /** Picks the strokes' unevenness: the same number draws the same patch */
  seed?: number;
}

/**
 * A small drawing in marker and pencil, as in a sketchbook: pencil lines to set it out, a
 * marker fill, then its outline in ink.
 */
export interface ScrapbookDrawing extends Placed {
  type: 'drawing';
  shape: 'skateboard';
  /** The marker's colour, and a second for its details */
  color: string;
  accent: string;
}

/**
 * A disc, after the circles on a poster (Japanese Wine Day, by E. Richter): rings of flat
 * colour round a dot, outside in, now and then on a square of colour
 */
export interface ScrapbookDisc extends Placed {
  type: 'disc';
  rings: string[];
  square?: string;
}

/**
 * A brand's logo as a die-cut sticker, in the brand's colour: `brand` is a key in
 * data/brands.ts or a Simple Icons slug, `name` what screen readers say
 */
export interface ScrapbookLogo extends Placed {
  type: 'logo';
  brand: string;
  name: string;
  /**
   * What kind of sticker: a disc (when not set), a rounded square, the mark alone cut
   * round its edge, or a rubber stamp in the brand's ink
   */
  look?: 'round' | 'square' | 'cut' | 'stamp';
}

/** A rubber stamp, in ink */
export interface ScrapbookMark extends Placed {
  type: 'mark';
  text: string;
  color: string;
}

/**
 * Words written on the page: a heading in marker over them, if it has one. Without a y they flow
 * under the spread's title, one under another, on its left page (x, w and tilt unused)
 */
export interface ScrapbookText extends Omit<Placed, 'y'>, Worded {
  type: 'text';
  y?: number;
  heading?: string;
  /** (none for a heading on its own) */
  text?: string;
  /** The words' size, in percent of the page's width (6 when not set) */
  size?: number;
  /** The room between lines, in lines (1.08 when not set) */
  spacing?: number;
  /** Written lighter, for a note in the margin */
  quiet?: boolean;
  /** Its ink, when not the usual pen's */
  color?: string;
  /** Under a title: the room above it, in percent of the page's width, to leave space for stickers */
  gap?: number;
}

/**
 * The latest films, shows or games, read from Seen when the page comes near, as posters
 * taped in a grid of `cols` columns
 */
export interface ScrapbookLive extends Placed {
  type: 'live';
  feed: 'movie' | 'tv' | 'game';
  count: number;
  cols: number;
  heading?: string;
  /** Whether each poster has its title written under it (it has, when not set) */
  titles?: boolean;
}

export type ScrapbookItem =
  | ScrapbookPicture
  | ScrapbookTape
  | ScrapbookTicket
  | ScrapbookReceipt
  | ScrapbookTag
  | ScrapbookLabel
  | ScrapbookNote
  | ScrapbookDoodle
  | ScrapbookMarker
  | ScrapbookDrawing
  | ScrapbookDisc
  | ScrapbookMark
  | ScrapbookLogo
  | ScrapbookText
  | ScrapbookLive;

/** One spread: its slug, the heading of its left page, its things */
export interface ScrapbookSpread {
  slug: string;
  title: string;
  /** Written by hand under the title; also the page's description */
  subtitle: string;
  /** Whether the left page carries on the part before it rather than starting one: it says
      so in a line, not a title */
  continued?: boolean;
  /** How far the left page's heading is moved from its place, in page units (the scrapbook
      editor sets it when the heading is dragged); the right page's is in `right` */
  titleAt?: { x: number; y: number };
  /** The right page's own title, when it's about something else than the left; `continued`
      when it carries on the left's part */
  /** slug: the right page's own name in the address (#scrapbook/<slug>), for a link to it
      alone: on a phone it opens on that page rather than on the left one */
  right?: { title: string; subtitle?: string; continued?: boolean; slug?: string; titleAt?: { x: number; y: number } };
  items: ScrapbookItem[];
}

export interface ScrapbookChapter {
  slug: string;
  /** Its name in the index */
  title: string;
  /** Its index tab, sticking out of the book's edge: a word or two and a colour (none: no tab) */
  tab?: { label: string; color: string };
  spreads: ScrapbookSpread[];
}

export interface ScrapbookVolume {
  /** In the heading of the first page */
  name: string;
  /** The label on the cover: a name in marker, a note in felt-tip under it ("scrapbook",
      "the long version" when not set) */
  label?: { name: string; note: string } | false;
  /** The colour of the cover */
  cover: string;
  /** When it was last added to, for the tag on the first page */
  updated: string;
  chapters: ScrapbookChapter[];
  /** More things stuck on the cover, the contents, the first page and the last */
  extras: { cover: ScrapbookItem[]; contents: ScrapbookItem[]; intro: ScrapbookItem[];  };
}

// The colours the paper bits come in: a poster's set (Japanese Wine Day, by E. Richter),
// full and flat, with kraft and cream for plain paper
// (They are also the editor's swatches, read from this file by scripts/scrapbook-editor/save.mjs,
// so a colour can be listed here before anything in the book uses it)
// The index tabs, and each chapter's cardstock with them, take the website's own hues (the
// --hue-* and --ink-* tokens in global.css); the last three are those hues mixed, for ten
const TAB = {
  yellow: '#f5c42c',
  orange: '#f26a1b',
  aluminium: '#b8bcbe',
  red: '#e2332a',
  cobalt: '#2453d6',
  green: '#86d63e',
  cream: '#eee8da',
  sand: '#f1d88c',
  oxblood: '#862621',
  pink: '#f2a7b9',
};
const RED = '#db1c1c';
const BLUE = '#185ba5';
const SKY = '#4597c9';
const GREEN = '#178437';
const TEAL = '#28a384';
const YELLOW = '#ead256';
const ORANGE = '#e26c19';
const BROWN = '#672b18';
const GREY = '#989596';
const KRAFT = '#d8b88a';
const CREAM = '#f3ead2';
const INK = '#171717';
// Masking tape, and the inks the doodles are drawn in: a red pen, a pencil
const MASKING = '#e6d6a6';
const RED_PEN = '#c8382c';
const PENCIL = '#55565a';


// The stickers that are a rubber stamp's print: lines of ink with the paper showing through
const INKED = new Set(['sigma', 'opo-jfk', 'watching', 'blockchain', 'heads-down', 'aime-leon-dore', 'player-one', 'sea-snow', 'local-gov', 'm4-pro']);

/**
 * A sticker, cut out with a see-through background (src/assets/scrapbook/stickers/<id>.png),
 * or a rubber stamp's print, pressed on the page in ink
 */
const sticker = (id: string, title: string, at: Placed): ScrapbookPicture => ({
  type: 'picture',
  id: `sticker-${id}`,
  src: `src/assets/scrapbook/stickers/${id}.png`,
  title,
  kind: INKED.has(id) ? 'ink' : 'cutout',
  ...at,
});

export const scrapbook: ScrapbookVolume = {
  name: 'things I keep',
  // Black, like a pocket notebook: a deep black card, its sheen and grain keep it apart from the sky
  cover: '#0f0f0f',
  updated: 'Dec 2026',
  chapters: [
    {
      slug: 'whoami',
      title: 'whoami',
      tab: { label: 'whoami', color: TAB.yellow },
      spreads: [
        {
          slug: 'whoami',
          title: 'whoami',
          subtitle: 'a full-stack developer in Porto',
          right: { title: 'Education', subtitle: 'and certifications' },
          items: [
            { type: 'text', text: "I like owning a problem __end to end__: the architecture, the code, the reviews, and helping the engineers around me get better.", page: 'left', x: 0, w: 0, tilt: 0, size: 5.6 },
            { type: 'text', text: "It started at ISEP, with a degree and a Master's in Computer Engineering. My final project became !!Edugraal!!, a startup I co-founded.", page: 'left', x: 0, w: 0, tilt: 0, size: 5.6 },
            { type: 'text', text: "Today I'm at !!Applied Blockchain!!, building web3 and web apps for enterprise clients. Lately: **agentic workflows**, getting AI agents to do __real work I can trust__.", page: 'left', x: 0, w: 0, tilt: 0, size: 5.6 },

            // The photo, where it always was
            { type: 'picture', id: 'me', src: '/images/photos/me.webp', title: 'Me', kind: 'print', page: 'right', x: 8.5, y: 32.5, w: 46, tilt: -3, fix: 'none' },
            { type: 'tape', pattern: 'plain', color: YELLOW, page: 'right', x: 18, y: 29, w: 24, tilt: -8 },
            // The degrees beside it, written out in full, not on a ticket
            { type: 'picture', id: 'isep', src: 'src/assets/scrapbook/badges/isep.webp', title: 'ISEP', note: 'Instituto Superior de Engenharia do Porto', kind: 'sticker', page: 'right', x: 44, y: 27, w: 18, tilt: 8 },
            { type: 'text', text: "!!MSc in Computer Engineering!!, ISEP, 2015", page: 'right', x: 58, y: 52, w: 36, tilt: 1, size: 5.6 },
            { type: 'text', text: "!!BSc in Computer Engineering!!, ISEP, 2013", page: 'right', x: 58, y: 76, w: 36, tilt: 1, size: 5.6 },
            // Under the photo, the certification, with its year beside it
            { type: 'text', text: "!!Claude Certified Architect!!, Foundations, Anthropic, __2026__", page: 'right', x: 10, y: 113.5, w: 48, tilt: -1, size: 5.6 },
            { type: 'picture', id: 'claude-badge', src: 'src/assets/scrapbook/badges/claude-certified-architect-foundations.png', title: 'Claude Certified Architect, Foundations', note: 'Anthropic, 2026', kind: 'sticker', page: 'right', x: 56, y: 105, w: 27.5, tilt: 6, href: 'https://www.credly.com/badges/c21eb4a8-0dbb-4e35-9129-1d2027bd2f15/public_url' },
          ],
        },
        {
          slug: 'stack',
          // Awards on the left, the stack on the right
          title: 'Recognition',
          subtitle: 'a few firsts',
          right: { title: 'Tech stack', subtitle: 'what I build with' },
          items: [
            { type: 'text', heading: 'web', text: '!!TypeScript!!, JavaScript, Node.js, !!React!!, Laravel, REST', page: 'right', x: 0, w: 0, tilt: 0, size: 5.4 },
            { type: 'text', heading: 'blockchain', text: 'EVM, !!Solidity!!, Hardhat, Ethers.js', page: 'right', x: 0, w: 0, tilt: 0, size: 5.4, gap: 7 },
            { type: 'text', heading: 'data & infra', text: 'PostgreSQL, Redis, Docker, CircleCI', page: 'right', x: 0, w: 0, tilt: 0, size: 5.4, gap: 7 },
            { type: 'text', heading: 'testing', text: 'Jest, Cypress', page: 'right', x: 0, w: 0, tilt: 0, size: 5.4, gap: 11 },
            { type: 'text', heading: 'AI', text: '__Claude Code__, the Claude Agent SDK, the Claude API, MCP', page: 'right', x: 0, w: 0, tilt: 0, size: 5.4, gap: 7 },
            // Each group's logos straight after the names, as if written on in the same line
            // (data & infra's line is full, so theirs go on the next)
            { type: 'logo', brand: 'react', name: 'React', look: 'round', page: 'right', x: 40, y: 38, w: 7, tilt: -4 },
            { type: 'logo', brand: 'typescript', name: 'TypeScript', look: 'square', page: 'right', x: 48, y: 38, w: 7, tilt: 5 },
            { type: 'logo', brand: 'javascript', name: 'JavaScript', look: 'square', page: 'right', x: 56, y: 38, w: 7, tilt: -6 },
            { type: 'logo', brand: 'solidity', name: 'Solidity', look: 'square', page: 'right', x: 74, y: 57.7, w: 7, tilt: 6 },
            { type: 'logo', brand: 'ethereum', name: 'Ethereum', look: 'cut', page: 'right', x: 82, y: 57.7, w: 7, tilt: -5 },
            { type: 'logo', brand: 'postgresql', name: 'PostgreSQL', look: 'round', page: 'right', x: 9, y: 82.2, w: 7, tilt: -5 },
            { type: 'logo', brand: 'redis', name: 'Redis', look: 'stamp', page: 'right', x: 17, y: 82.2, w: 7, tilt: 6 },
            { type: 'logo', brand: 'docker', name: 'Docker', look: 'cut', page: 'right', x: 25, y: 82.2, w: 7, tilt: -4 },
            { type: 'logo', brand: 'jest', name: 'Jest', look: 'square', page: 'right', x: 38, y: 99.3, w: 7, tilt: 5 },
            { type: 'logo', brand: 'cypress', name: 'Cypress', look: 'stamp', page: 'right', x: 46, y: 99.3, w: 7, tilt: -6 },
            { type: 'logo', brand: 'claude', name: 'Claude', look: 'round', page: 'right', x: 55, y: 124.3, w: 7, tilt: 6 },

            { type: 'picture', id: 'award', src: 'src/assets/photos/easy2rec-award.jpg', title: 'The Entrepreneur Award', note: 'ISEP and Caixa Geral de Depósitos, 2015', kind: 'print', page: 'left', x: 12, y: 72.5, w: 76.5, tilt: 2, label: 'Entrepreneur Award, 2015', fix: 'corners' },
            { type: 'receipt', title: 'hackathons', lines: ['AB AI Exploration Workshop, !!1st!!, 2025', 'Entrepreneur Award, 2015', 'Imagine Camps, !!1st!!, 2014'], page: 'left', x: 6.5, y: 37.5, w: 82, tilt: -2, size: 5.2 },
            sticker('diogo-palhais-porto', 'Diogo Palhais, Porto', { page: 'left', x: 69.5, y: 19, w: 22, tilt: 7 }),
          ],
        },
      ],
    },
    {
      slug: 'work',
      title: 'work',
      tab: { label: 'work', color: TAB.orange },
      spreads: [
        // The chapter's own page (every job at a glance) and Applied Blockchain, now
        {
          slug: 'work',
          title: 'Work',
          subtitle: "where I've built, 2014\u00a0–\u00a0now",
          right: { title: 'Applied Blockchain', subtitle: 'Senior Software Engineer, 2021\u00a0–\u00a0now' },
          items: [
            { type: 'text', text: '!!10+ years!! of shipping: a startup I co-founded, a software house for local government and its agency, and now **enterprise blockchain**. Plus __side projects__ of my own, after hours.', page: 'left', x: 0, w: 0, tilt: 0, size: 5.6 },
            { type: 'marker', color: ORANGE, page: 'left', x: 3, y: 80, w: 68, ratio: 0.6, strokes: 7, seed: 11, tilt: 2, across: true },
            { type: 'receipt', title: 'so far', lines: ['Applied Blockchain, 2021\u00a0–\u00a0now', 'Medidata, 2017\u00a0–\u00a02021', 'Red Adviser, 2017\u00a0–\u00a02021', 'Edugraal, 2014\u00a0–\u00a02017'], page: 'left', x: 6, y: 84, w: 60, tilt: -2, size: 5 },
            // The side projects, by name, on a sticky note
            { type: 'note', title: 'side projects', list: ['Convencionados', 'Seen', 'MatchFind'], color: TAB.pink, page: 'left', x: 63, y: 90, w: 29, tilt: 6 },
            sticker('remote', 'Remote', { page: 'left', x: 68, y: 116.5, w: 26, tilt: 6 }),
            sticker('ship-it', 'Ship it', { page: 'left', x: 12, y: 69, w: 22, tilt: -8 }),
            { type: 'picture', id: 'cursor', src: 'src/assets/scrapbook/stuck/cursor.webp', title: 'A pixel mouse pointer', kind: 'cutout', page: 'left', x: 50, y: 118, w: 8, tilt: -6 },

            { type: 'text', text: 'Full-stack work on **blockchain, web3 and regular web apps** for !!enterprise clients!!, mostly __financial platforms__: smart contracts on EVM networks, the services around them, and the front ends on top.', page: 'right', x: 0, w: 0, tilt: 0, size: 5.6 },
            sticker('blockchain', 'Blockchain', { page: 'right', x: 68, y: 70.5, w: 19.5, tilt: 6 }),
            { type: 'receipt', title: 'client projects', lines: ['CCToken', 'XSY', 'Toqen', 'Travel Ledger'], page: 'right', x: 8, y: 99, w: 42, tilt: -3 },
            { type: 'receipt', title: 'internal products', lines: ['Silent Data', 'Giano'], page: 'right', x: 48, y: 95.5, w: 42, tilt: 4 },
            { type: 'text', text: 'undisclosed client work.', page: 'right', x: 54, y: 134, w: 36, tilt: -2, size: 4, quiet: true },
            { type: 'picture', id: 'applied-blockchain-logo', src: '/images/applied-blockchain-logo.jpg', title: 'Applied blockchain logo', kind: 'print', page: 'right', x: 37.5, y: 69.5, w: 26, tilt: 5 },
          ],
        },
        {
          slug: 'medidata',
          title: 'Medidata',
          subtitle: 'Senior Software Engineer, 2017\u00a0–\u00a02021',
          right: { title: 'Red Adviser', subtitle: 'Lead Software Engineer, 2017\u00a0–\u00a02021' },
          items: [
            { type: 'text', text: 'A software company for local government, in the market for !!30 years!!. I led the move to a **modern tech stack**, and built __a new product__ to manage every school a local government runs, from concept to pilot rollout.', page: 'left', x: 0, w: 0, tilt: 0, size: 5.6 },
            { type: 'picture', id: 'wseduca', src: 'src/assets/photos/wseduca-browser-transparent.webp', title: 'WSEduca', note: 'school management system', kind: 'cutout', page: 'left', x: 6.5, y: 75.5, w: 84, tilt: -2, label: 'WSEduca', href: '/work/wseduca/' },

            { type: 'text', text: "Medidata's agency for __fast delivery__. I built **MVPs and full products** for clients, many of them !!in football!!, advised on technology choices, and mentored junior developers.", page: 'right', x: 0, w: 0, tilt: 0, size: 5.6 },
            { type: 'picture', id: 'scouting', src: 'src/assets/photos/scouting-iphone-transparent.webp', title: 'Scouting', note: 'scouting intelligence platform', kind: 'cutout', page: 'right', x: 15, y: 61, w: 29, tilt: -4, label: 'Scouting', labelAt: 'left', href: '/work/scouting/' },
            { type: 'picture', id: 'sporttransfers', src: 'src/assets/photos/sporttransfers-iphone-transparent.webp', title: 'SportTransfers', note: 'a transfer market for football', kind: 'cutout', page: 'right', x: 51, y: 61.5, w: 29, tilt: 4, label: 'SportTransfers', href: '/work/sporttransfers/' },
            // One line on each app, under its name
            { type: 'text', text: 'private scouting data platform.', page: 'right', x: 9, y: 129.5, w: 40, tilt: -1, size: 3.8 },
            { type: 'text', text: 'front display for players and coaches.', page: 'right', x: 52.5, y: 129.5, w: 40, tilt: 1, size: 3.8 },
            sticker('made-for-football', 'Made for football', { page: 'right', x: 79, y: 54.5, w: 16, tilt: -8 }),
          ],
        },
        {
          slug: 'red-adviser',
          title: 'Red Adviser',
          subtitle: 'Lead Software Engineer, 2017\u00a0–\u00a02021',
          continued: true,
          right: { title: 'Edugraal', subtitle: 'Co-founder and developer, 2014\u00a0–\u00a02017' },
          items: [
            { type: 'picture', id: 'framie', src: 'src/assets/photos/framie-iphone-transparent.webp', title: 'Framie', note: 'collections of places to visit', kind: 'cutout', page: 'left', x: 8, y: 22, w: 38, tilt: -3, label: 'Framie', href: '/work/framie/' },
            { type: 'picture', id: 'bigodds', src: 'src/assets/photos/bigodds-iphone-transparent.webp', title: 'BigOdds', note: 'football matches read for betting', kind: 'cutout', page: 'left', x: 54, y: 30, w: 38, tilt: 5, label: 'BigOdds', href: '/work/bigodds/' },
            // A line on each app, under its name
            { type: 'text', text: "a city's __must-sees__ and other places worth going to, in collections to save and visit.", page: 'left', x: 8, y: 110, w: 40, tilt: -1, size: 4.6 },
            { type: 'text', text: 'football matches read for betting: __live scores__, the odds and predictions.', page: 'left', x: 52, y: 120, w: 42, tilt: 1, size: 4.6 },
            sticker('mvp', 'MVP', { page: 'left', x: 78, y: 10, w: 13, tilt: 8 }),
            { type: 'mark', text: 'sunset', color: RED, page: 'left', x: 58, y: 17, w: 18, tilt: -8 },

            { type: 'text', text: 'A **VC-backed startup** that grew out of my final project at ISEP. Its product was !!Easy2rec!!, for recording lessons. I led __product development__ and __business strategy__.', page: 'right', x: 0, w: 0, tilt: 0, size: 5.6 },
            // The launch, big, behind; the app itself, a screenshot, stuck over it
            { type: 'picture', id: 'launch-demo', src: 'src/assets/photos/easy2rec-launch-demo.jpg', title: 'Showing Easy2rec at its launch, at ISEP', kind: 'print', page: 'right', x: 4, y: 64, w: 78, tilt: -3, label: 'the launch, at ISEP', labelAt: 'left', fix: 'corners' },
            { type: 'picture', id: 'easy2rec-app', src: 'src/assets/scrapbook/photos/easy2rec-app.jpg', title: 'Easy2rec', note: 'a Windows app for recording lessons', kind: 'plain', page: 'right', x: 52, y: 106, w: 45, tilt: 4, href: '/work/easy2rec/' },
          ],
        },
        {
          slug: 'side-projects',
          title: 'Side projects',
          subtitle: 'my own, built after hours',
          right: { title: 'Side projects', continued: true },
          items: [
            { type: 'picture', id: 'convencionados', src: 'src/assets/photos/convencionados-browser-transparent.webp', title: 'Convencionados', note: 'SNS provider search', kind: 'cutout', page: 'left', x: 6.5, y: 28, w: 59, tilt: -2, label: 'v1', href: '/work/convencionados/', labelAt: 'left' },
            { type: 'text', text: "find where to get exams covered by the !!SNS!!, Portugal's national health service, __near you__.", page: 'left', x: 14.5, y: 117.5, w: 80.5, tilt: 0, size: 4.8 },

            { type: 'picture', id: 'seen', src: 'src/assets/photos/seen-iphone-transparent.webp', title: 'Seen', note: 'media tracker', kind: 'cutout', page: 'right', x: 20, y: 21.5, w: 25, tilt: -3, href: '/work/seen/' },
            { type: 'text', text: 'logs __every__ film, show and game I watch or play. It feeds the !!media pages!!.', page: 'right', x: 48, y: 29, w: 44.5, tilt: 0, size: 5.4 },
            { type: 'picture', id: 'pasted-2026-12-22', src: 'src/assets/scrapbook/pasted-2026-12-22.webp', title: 'Pasted 2026 12 22', kind: 'print', page: 'left', x: 15.5, y: 60, w: 75.5, tilt: -5, label: 'v2 - current' },
            { type: 'text', text: '**!!SEEN!!**', page: 'right', x: 47, y: 24, w: 10.5, tilt: -2, size: 6.1, highlight: '#f2a7b9', font: 'print', spacing: 0.8, quiet: true },
            { type: 'text', text: '!!**CONVENCIONADOS**!!', color: BLUE, page: 'left', x: 7.5, y: 112, w: 40, tilt: -2, size: 6, font: 'typed', highlight: '#e6d6a6', quiet: true },
            { type: 'picture', id: 'pasted-2026-12-22-2', src: 'src/assets/scrapbook/pasted-2026-12-22-2.webp', title: 'Pasted 2026 12 22 2', kind: 'print', page: 'right', x: 7, y: 77, w: 26.5, tilt: 0 },
            { type: 'picture', id: 'pasted-2026-12-22-3', src: 'src/assets/scrapbook/pasted-2026-12-22-3.webp', title: 'Pasted 2026 12 22 3', kind: 'print', page: 'right', x: 35.5, y: 81, w: 26.5, tilt: 0 },
            { type: 'picture', id: 'pasted-2026-12-22-4', src: 'src/assets/scrapbook/pasted-2026-12-22-4.webp', title: 'Pasted 2026 12 22 4', kind: 'print', page: 'right', x: 65, y: 76.5, w: 26, tilt: 0 },
          ],
        },
        {
          slug: 'more-side-projects',
          title: 'Side projects',
          subtitle: 'more of my own',
          continued: true,
          right: { title: 'Side projects', continued: true },
          items: [
            { type: 'picture', id: 'pasted-2026-12-22-9', src: 'src/assets/scrapbook/pasted-2026-12-22-9.webp', title: 'Pasted 2026 12 22 9', kind: 'cutout', page: 'left', x: 5, y: 26.5, w: 69.5, tilt: -2 },
            { type: 'picture', id: 'pasted-2026-12-22-7', src: 'src/assets/scrapbook/pasted-2026-12-22-7.webp', title: 'Pasted 2026 12 22 7', kind: 'print', page: 'left', x: 61, y: 91, w: 33.5, tilt: 7 },
            { type: 'picture', id: 'pasted-2026-12-22-6', src: 'src/assets/scrapbook/pasted-2026-12-22-6.webp', title: 'Pasted 2026 12 22 6', kind: 'cutout', page: 'left', x: 74.5, y: 61.5, w: 18, tilt: -7 },
            { type: 'text', text: 'Control panel companion for Claude Code on your laptop. It sits beside your terminal and shows where every session stands,', page: 'left', x: 7.5, y: 112.5, w: 82.5, tilt: 2, size: 4.5 },
            { type: 'picture', id: 'pasted-2026-12-22-10', src: 'src/assets/scrapbook/pasted-2026-12-22-10.webp', title: 'Pasted 2026 12 22 10', kind: 'print', page: 'right', x: 9.5, y: 79, w: 83.5, tilt: -5 },
            { type: 'picture', id: 'pasted-2026-12-22-11', src: 'src/assets/scrapbook/pasted-2026-12-22-11.webp', title: 'Pasted 2026 12 22 11', kind: 'print', page: 'right', x: 11, y: 26, w: 34, tilt: -4 },
            { type: 'text', text: 'Crop, film looks and compression for photos, in your browser', page: 'right', x: 48.5, y: 36, w: 40, tilt: -2, size: 5.6 },
            { type: 'text', text: '**photo-editor**', color: ORANGE, page: 'right', x: 53.5, y: 30.5, w: 40, tilt: -2, size: 5.6, font: 'typed' },],
        },
      ],
    },
    {
      slug: 'uses',
      title: 'uses',
      tab: { label: 'uses', color: TAB.aluminium },
      spreads: [
        {
          slug: 'hardware',
          title: 'Uses',
          subtitle: 'what I work with, and on',
          right: { title: 'Hardware', subtitle: 'for work, and in my bag', titleAt: { x: 0.5, y: -3 } },
          items: [
            { type: 'marker', color: GREEN, page: 'left', x: 8.5, y: 47.5, w: 100, ratio: 0.74, strokes: 13, seed: 12, tilt: 89 },

            { type: 'picture', id: 'macbook', src: '/images/macbook-pro.webp', title: 'MacBook Pro 16"', note: 'M4 Pro, 24GB, for work', kind: 'cutout', page: 'right', x: 7, y: 37, w: 48, tilt: -3, label: 'MacBook Pro, M4 Pro', labelAt: 'left', labelX: 3.5, labelY: 1 },
            { type: 'picture', id: 'iphone', src: '/images/iphone-16-plus.webp', title: 'iPhone 16 Plus', kind: 'cutout', page: 'right', x: 48.5, y: 33.5, w: 13, tilt: 8, label: 'iPhone 16 Plus', labelAt: 'top-right', labelX: -1, labelY: -1 },
            { type: 'picture', id: 'xm5', src: '/images/sony-wh-1000xm5.webp', title: 'Sony WH-1000XM5', kind: 'cutout', page: 'right', x: 75, y: 34.5, w: 21.5, tilt: 6, label: 'Sony WH-1000XM5' },
            { type: 'picture', id: 'x-t100', src: '/images/fujifilm-x-t100-front.webp', title: 'Fujifilm X-T100', kind: 'cutout', page: 'right', x: 56, y: 87, w: 35, tilt: 5, label: 'Fujifilm X-T100' },
            { type: 'receipt', title: 'on the go', lines: ['iPhone 16 Plus', 'Apple Watch SE', 'LG Tone Free FP5'], page: 'right', x: 6, y: 92, w: 43, tilt: -3, size: 5.2 },
            { type: 'picture', id: 'img-4150-edited', src: 'src/assets/scrapbook/img-4150-edited.webp', title: 'The home desk, with two monitors and a PS5', kind: 'print', page: 'left', x: 6, y: 37, w: 81, tilt: -5, label: 'workspace', labelAt: 'center', labelX: -5.5, labelY: 1 },
            { type: 'picture', id: 'duck', src: 'src/assets/scrapbook/stuck/duck.webp', title: 'A rubber duck', kind: 'cutout', page: 'left', x: 68.5, y: 113.5, w: 20.5, tilt: 6 },
            { type: 'text', text: 'new dual monitor setup', color: BLUE, page: 'left', x: 9, y: 47, w: 55, tilt: -2, size: 5.6 },
          ],
        },
        {
          slug: 'desk',
          title: 'Desk',
          subtitle: 'new oled monitor',
          right: { title: 'Play', subtitle: 'gaming', slug: 'play' },
          items: [
            { type: 'picture', id: 'omen-27q', src: 'src/assets/scrapbook/hyperx-omen-27q.webp', title: 'HyperX OMEN OLED 27q', note: '27", QHD, 240Hz', kind: 'cutout', page: 'left', x: 9, y: 30, w: 74, tilt: -2.5, label: 'HyperX OMEN OLED 27q', labelAt: 'left' },
            { type: 'picture', id: 'mx-master-4', src: 'src/assets/scrapbook/mx-master-4.webp', title: 'Logitech MX Master 4', kind: 'cutout', page: 'left', x: 67.5, y: 93.5, w: 22, tilt: 9, label: 'MX Master 4', labelX: 2 },
            { type: 'receipt', title: 'home setup', lines: ['**OMEN OLED 27q, 240Hz**', 'Philips 27" monitor', '**Logitech MX Master 4**', 'SteelSeries Apex 3 TKL', 'Sony WH-1000XM5'], page: 'left', x: 5, y: 91.5, w: 54, tilt: 2, size: 5.2 },

            { type: 'marker', color: SKY, page: 'right', x: 12, y: 46, w: 76, ratio: 0.82, strokes: 11, seed: 7, tilt: -3 },
            { type: 'picture', id: 'ps5', src: 'src/assets/scrapbook/ps5-slim-transparent.webp', title: 'PlayStation 5 Slim', note: 'with its DualSense controller', kind: 'cutout', page: 'right', x: 14.5, y: 42.5, w: 75, tilt: 2, label: 'PlayStation 5', labelAt: 'left' },
            { type: 'text', text: 'gaming pc out ps5 in', color: BLUE, page: 'right', x: 18.5, y: 37, w: 48.5, tilt: -2, size: 5.7 },
            { type: 'text', text: 'NEW', color: RED, page: 'left', x: 13.5, y: 76, w: 11.5, tilt: -19, size: 6.4 },
            { type: 'text', text: 'NEW', color: RED, page: 'left', x: 64, y: 95.5, w: 11.5, tilt: -47, size: 6.4 },
          ],
        },
        {
          slug: 'software',
          title: 'Software',
          subtitle: 'what I open every day',
          right: { title: 'AI', subtitle: 'what I build with now' },
          items: [
            { type: 'text', heading: 'development', text: '!!VS Code!!, iTerm2, Zsh + Oh My Zsh', page: 'left', x: 0, w: 0, tilt: 0, size: 5.6 },
            { type: 'text', heading: 'every day', text: 'Helium, Spotify, Spark, Google Calendar, Apple Notes, Notable, NordPass, NordVPN, Seen, Strava', page: 'left', x: 0, w: 0, tilt: 0, size: 5.6, gap: 6 },
            { type: 'text', heading: 'at work', text: 'Slack, Notion, Jira, Zoom, Postman, 1Password', page: 'left', x: 0, w: 0, tilt: 0, size: 5.6, gap: 6 },
            { type: 'text', heading: 'web & hosting', text: 'Cloudflare, GitHub Pages, Namecheap', page: 'left', x: 0, w: 0, tilt: 0, size: 5.6, gap: 6 },
            { type: 'text', heading: 'web3', text: 'Hardhat, Ethers.js / Viem, OpenZeppelin, MetaMask, Ledger', page: 'left', x: 0, w: 0, tilt: 0, size: 5.6, gap: 6 },
            // Each logo by the line that names it, most as their app icons
            { type: 'logo', brand: 'vscode', name: 'Visual Studio Code', look: 'square', page: 'left', x: 44, y: 24, w: 7, tilt: -6 },
            { type: 'logo', brand: 'iterm2', name: 'iTerm2', look: 'square', page: 'left', x: 54, y: 24.5, w: 7, tilt: 7 },
            { type: 'logo', brand: 'zsh', name: 'Zsh', look: 'square', page: 'left', x: 64, y: 24, w: 7, tilt: -10 },
            { type: 'logo', brand: 'spotify', name: 'Spotify', look: 'round', page: 'left', x: 36, y: 42.5, w: 7, tilt: 5 },
            { type: 'logo', brand: 'googlecalendar', name: 'Google Calendar', look: 'square', page: 'left', x: 46, y: 42, w: 7, tilt: 8 },
            { type: 'logo', brand: 'nordvpn', name: 'NordVPN', look: 'cut', page: 'left', x: 56, y: 43, w: 7, tilt: -6 },
            { type: 'logo', brand: 'strava', name: 'Strava', look: 'square', page: 'left', x: 66, y: 42, w: 7, tilt: -7 },
            { type: 'logo', brand: 'notion', name: 'Notion', look: 'square', page: 'left', x: 30, y: 74, w: 7, tilt: -6 },
            { type: 'logo', brand: 'jira', name: 'Jira', look: 'cut', page: 'left', x: 40, y: 74.5, w: 7, tilt: 8 },
            { type: 'logo', brand: 'zoom', name: 'Zoom', look: 'round', page: 'left', x: 50, y: 74, w: 7, tilt: 5 },
            { type: 'logo', brand: 'postman', name: 'Postman', look: 'round', page: 'left', x: 60, y: 74.5, w: 7, tilt: -8 },
            { type: 'logo', brand: '1password', name: '1Password', look: 'square', page: 'left', x: 70, y: 74, w: 7, tilt: 6 },
            { type: 'logo', brand: 'cloudflare', name: 'Cloudflare', look: 'cut', page: 'left', x: 46, y: 99, w: 8, tilt: -5 },
            { type: 'logo', brand: 'github', name: 'GitHub', look: 'round', page: 'left', x: 57, y: 99.5, w: 7, tilt: 7 },
            { type: 'logo', brand: 'namecheap', name: 'Namecheap', look: 'square', page: 'left', x: 67, y: 99, w: 7, tilt: -9 },
            // Trakt, crossed out in red: the tracker Seen took the place of
            { type: 'logo', brand: 'trakt', name: 'Trakt', look: 'round', page: 'left', x: 64, y: 116, w: 8, tilt: -6 },
            { type: 'doodle', shape: 'cross', color: RED_PEN, page: 'left', x: 62, y: 114, w: 12, tilt: 0 },
            { type: 'text', text: 'retired', color: RED_PEN, page: 'left', x: 75, y: 117, w: 16, tilt: -8, size: 5.4 },

            { type: 'text', heading: 'every day', text: '!!Claude Code!!, for agentic coding in the terminal. __This site is built with it.__', page: 'right', x: 8, y: 26, w: 84, tilt: 0, size: 5.6 },
            { type: 'text', heading: 'to plan', text: '__OpenSpec__, for spec-driven development', href: 'https://openspec.dev/', page: 'right', x: 8, y: 48, w: 84, tilt: 0, size: 5.6 },
            { type: 'text', heading: 'to think and research', text: 'Claude, ChatGPT, Perplexity', page: 'right', x: 8, y: 65.5, w: 60, tilt: 0, size: 5.6 },
            { type: 'text', heading: 'in the editor', text: 'GitHub Copilot', page: 'right', x: 8, y: 82, w: 60, tilt: 0, size: 5.6 },
            { type: 'text', heading: 'for images', text: 'Nano Banana Pro', page: 'right', x: 8, y: 97, w: 44, tilt: 0, size: 5.6 },
            { type: 'logo', brand: 'ethers', name: 'Ethers.js', look: 'square', page: 'left', x: 24, y: 117, w: 7, tilt: -6 },
            { type: 'logo', brand: 'openzeppelin', name: 'OpenZeppelin', look: 'cut', page: 'left', x: 34, y: 117.5, w: 7, tilt: 8 },
            { type: 'logo', brand: 'claude', name: 'Claude', look: 'round', page: 'right', x: 31.5, y: 23.5, w: 8, tilt: 6 },
            { type: 'logo', brand: 'githubcopilot', name: 'GitHub Copilot', look: 'square', page: 'right', x: 40, y: 80, w: 8, tilt: -8 },
            { type: 'logo', brand: 'perplexity', name: 'Perplexity', look: 'cut', page: 'right', x: 67.5, y: 65, w: 7, tilt: 10 },
            { type: 'logo', brand: 'googlegemini', name: 'Gemini', look: 'round', page: 'right', x: 36, y: 96, w: 7, tilt: -5 },
            sticker('built-with-claude-code', 'Built with Claude Code', { page: 'right', x: 75.5, y: 6.5, w: 14, tilt: -6 }),
            { type: 'picture', id: 'zoom-background', src: '/images/zoom-background.webp', title: 'Zoom background', note: 'take it, it’s yours', kind: 'print', page: 'right', x: 13, y: 112, w: 41.5, tilt: 3, label: 'zoom calls', labelAt: 'left' },
            { type: 'picture', id: 'slop-kermit', src: 'src/assets/scrapbook/slop-kermit.webp', title: 'A Slack emoji of Kermit sipping tea next to the Claude logo, named :hey-no-offense-but-this-is-slop:', kind: 'print', page: 'right', x: 54, y: 91.5, w: 40.5, tilt: 12, fix: 'none' },
            { type: 'tape', pattern: 'plain', color: YELLOW, page: 'right', x: 70, y: 89.5, w: 17.5, tilt: 22 },
          ],
        },
      ],
    },
    {
      // What I watch, listen to and play: a first page of it all, then a page a kind
      slug: 'media',
      title: 'media',
      tab: { label: 'media', color: TAB.red },
      spreads: [
        {
          slug: 'media',
          title: 'Media',
          subtitle: 'what I watch, listen to and play',
          right: { title: 'Films', subtitle: 'the last ones I watched', slug: 'films' },
          items: [
            { type: 'text', text: "I've been logging everything I watch **since 2020**, starting on !!Trakt!!. When Trakt put its API behind a subscription, I took my history back and __built my own app__, !!Seen!!, to keep it.", page: 'left', x: 0, w: 0, tilt: 0, size: 5.6 },
            sticker('films-shows-games', 'Films, shows, games', { page: 'left', x: 51.5, y: 73, w: 26.5, tilt: 3 }),
            sticker('eyes', 'Eyes, watching', { page: 'left', x: 21, y: 78.5, w: 24.5, tilt: 12 }),
            sticker('faces', 'Two faces', { page: 'left', x: 45.5, y: 99, w: 41, tilt: -3 }),
            { type: 'text', text: 'Posters from TMDB, covers from IGDB. This uses the TMDB API but is not endorsed or certified by TMDB.', page: 'left', x: 15, y: 127.5, w: 79.5, tilt: 0, size: 4.2, quiet: true },

            { type: 'live', feed: 'movie', count: 9, cols: 3, titles: false, page: 'right', x: 8.5, y: 25.5, w: 75, tilt: 0 },
          ],
        },
        {
          slug: 'shows',
          title: 'TV shows',
          subtitle: "what's on",
          right: { title: 'YouTube', subtitle: 'the channels I keep up with', slug: 'youtube' },
          items: [
            { type: 'live', feed: 'tv', count: 9, cols: 3, titles: false, page: 'left', x: 17.5, y: 25, w: 75, tilt: 0 },

            { type: 'logo', brand: 'youtube', name: 'YouTube', look: 'cut', page: 'right', x: 71.5, y: 8.5, w: 13, tilt: -8 },
            { type: 'text', text: 'Vlogs, tech, photography and comedy. !!Casey Neistat!! is my go-to: I don\u2019t miss a video, and it\u2019s __always amazing__.', page: 'right', x: 0, w: 0, tilt: 0, size: 5.6 },
            // The channels as pin badges, in two groups, pinned by hand: a click opens the channel
            { type: 'text', heading: 'international', page: 'right', x: 10, y: 49, w: 60, tilt: -3 },
            { type: 'picture', id: 'yt-casey', src: 'src/assets/scrapbook/youtube/casey.jpg', title: 'Casey Neistat', kind: 'button', page: 'right', x: 9, y: 57, w: 17, tilt: -8, label: 'Casey', href: 'https://www.youtube.com/@casey' },
            { type: 'picture', id: 'yt-mkbhd', src: 'src/assets/scrapbook/youtube/mkbhd.jpg', title: 'Marques Brownlee', kind: 'button', page: 'right', x: 33, y: 60, w: 14, tilt: 6, label: 'MKBHD', href: 'https://www.youtube.com/@mkbhd' },
            { type: 'picture', id: 'yt-petermckinnon', src: 'src/assets/scrapbook/youtube/petermckinnon.jpg', title: 'Peter McKinnon', kind: 'button', page: 'right', x: 53, y: 56, w: 15, tilt: -4, label: 'Peter', href: 'https://www.youtube.com/@PeterMcKinnon' },
            { type: 'picture', id: 'yt-urmomashley', src: 'src/assets/scrapbook/youtube/urmomashley.jpg', title: 'urmomashley', kind: 'button', page: 'right', x: 77, y: 58.5, w: 13, tilt: 9, label: 'Ashley', href: 'https://www.youtube.com/@urmomashley' },
            { type: 'picture', id: 'yt-pewdiepie', src: 'src/assets/scrapbook/youtube/pewdiepie.jpg', title: 'PewDiePie', kind: 'button', page: 'right', x: 22, y: 81, w: 14, tilt: 5, label: 'PewDiePie', href: 'https://www.youtube.com/@PewDiePie' },
            { type: 'picture', id: 'yt-kellywakasa', src: 'src/assets/scrapbook/youtube/kellywakasa.jpg', title: 'Kelly Wakasa', kind: 'button', page: 'right', x: 43.5, y: 81.5, w: 13, tilt: -7, label: 'Kelly', href: 'https://www.youtube.com/@KellyWakasa' },
            { type: 'picture', id: 'yt-lukeeich', src: 'src/assets/scrapbook/youtube/lukeeich.jpg', title: 'Luke Eich', kind: 'button', page: 'right', x: 63.5, y: 79.5, w: 14, tilt: 4, label: 'Luke', href: 'https://www.youtube.com/channel/UCUnOjJ0SRzmN7pD8UPugsMA' },
            { type: 'doodle', shape: 'squiggle', color: RED_PEN, page: 'right', x: 35.5, y: 103.5, w: 40.5, tilt: -2 },
            { type: 'text', heading: 'portuguese', page: 'right', x: 28.5, y: 113, w: 50, tilt: 2, color: TAB.yellow },
            { type: 'picture', id: 'yt-pedroteixeiradamota', src: 'src/assets/scrapbook/youtube/pedroteixeiradamota.jpg', title: 'Pedro Teixeira da Mota', kind: 'button', page: 'right', x: 13, y: 119, w: 13, tilt: -5, label: 'Pedro', href: 'https://www.youtube.com/@PedroTeixeiraDaMota' },
            { type: 'picture', id: 'yt-guilhermegeirinhas', src: 'src/assets/scrapbook/youtube/guilhermegeirinhas.jpg', title: 'Guilherme Geirinhas', kind: 'button', page: 'right', x: 34.5, y: 121, w: 13, tilt: 7, label: 'Guilherme', href: 'https://www.youtube.com/@GuilhermeGeirinhas' },
            { type: 'picture', id: 'yt-pratadacasa', src: 'src/assets/scrapbook/youtube/pratadacasa.jpg', title: 'Prata da Casa, a podcast on the Betclic Portugal channel', kind: 'button', page: 'right', x: 59, y: 118, w: 15, tilt: -6, label: 'Prata da Casa', href: 'https://www.youtube.com/playlist?list=PLxc23cjp5JFqTGX4oNKxKJwt93N6nGo3-' },
          ],
        },
        {
          slug: 'music',
          title: 'Music',
          subtitle: 'what I listen to',
          right: { title: 'Games', subtitle: "what I'm playing", slug: 'games' },
          items: [
            { type: 'picture', id: 'cassette', src: 'src/assets/scrapbook/records/cassette.webp', title: 'A Denon DX1/90 cassette tape', kind: 'cutout', page: 'left', x: 71, y: 7.5, w: 19, tilt: 8 },
            // All-time favourites, the albums I keep returning to
            { type: 'text', text: 'My all-time favourites: the albums I return to, again and again.', page: 'left', x: 6.5, y: 25, w: 84, tilt: -1, size: 5.4 },
            { type: 'picture', id: 'el-madrileno', src: '/images/records/el-madrileno.webp', title: 'El Madrileño', note: 'C. Tangana', kind: 'plain', page: 'left', x: 8, y: 43.5, w: 26, tilt: -4 },
            { type: 'picture', id: 'xx', src: 'src/assets/scrapbook/records/xx.webp', title: 'xx', note: 'The xx', kind: 'plain', page: 'left', x: 36, y: 42, w: 27.5, tilt: 5 },
            { type: 'picture', id: 'currents', src: 'src/assets/scrapbook/records/currents.webp', title: 'Currents', note: 'Tame Impala', kind: 'plain', page: 'left', x: 68, y: 44, w: 24, tilt: -3 },
            { type: 'picture', id: 'love-sick', src: '/images/records/love-sick.webp', title: 'Love Sick', note: 'Don Toliver', kind: 'plain', page: 'left', x: 53, y: 67.5, w: 27.5, tilt: -2 },
            { type: 'doodle', shape: 'coil', color: GREEN, page: 'left', x: 29.5, y: 98, w: 33.5, tilt: 2 },
            // What I listen to most now
            { type: 'text', text: 'And right now, the artists I play the most.', page: 'left', x: 6, y: 107.5, w: 32, tilt: 2, size: 4.8 },
            sticker('on-repeat', 'On repeat', { page: 'left', x: 7.5, y: 75.5, w: 17, tilt: -7 }),
            { type: 'picture', id: 'don-toliver', src: 'src/assets/scrapbook/artists/don-toliver.webp', title: 'Don Toliver', kind: 'button', page: 'left', x: 36, y: 105, w: 15, tilt: -4, label: 'Don Toliver', href: 'https://open.spotify.com/artist/4Gso3d4CscCijv0lmajZWs' },
            { type: 'picture', id: 'yeat', src: 'src/assets/scrapbook/artists/yeat.webp', title: 'Yeat', kind: 'button', page: 'left', x: 55, y: 105.5, w: 13, tilt: 6, label: 'Yeat', href: 'https://open.spotify.com/artist/3qiHUAX7zY4Qnjx8TNUzVx' },
            { type: 'picture', id: 'yuri-nr5', src: 'src/assets/scrapbook/artists/yuri-nr5.webp', title: 'Yuri NR5', kind: 'button', page: 'left', x: 70.5, y: 105.5, w: 14, tilt: -7, label: 'Yuri NR5', href: 'https://open.spotify.com/artist/11eh9zJQ7VTWXgALDgGZRy' },
            // My Spotify, along the foot of the page
            { type: 'logo', brand: 'spotify', name: 'Spotify', page: 'left', x: 61.5, y: 9, w: 11.5, tilt: -8 },
            { type: 'text', text: '__check out my Spotify profile__', page: 'left', x: 26.5, y: 133.5, w: 53, tilt: -1, size: 4, href: 'https://open.spotify.com/user/1170653301' },

            // What Steam tracks, on its own; then what else I play, that it doesn't
            { type: 'text', text: 'My latest Steam games, tracked automatically from my account.', page: 'right', x: 8, y: 26, w: 75, tilt: -1, size: 5.4 },
            { type: 'logo', brand: 'steam', name: 'Steam', look: 'cut', page: 'right', x: 81, y: 6, w: 14, tilt: 8, href: 'https://store.steampowered.com/' },
            { type: 'live', feed: 'game', count: 6, cols: 3, titles: false, page: 'right', x: 8, y: 41, w: 84, tilt: 0 },
            sticker('press-start', 'Press start', { page: 'right', x: 10, y: 126.5, w: 10.5, tilt: -6 }),
            sticker('gg', 'GG', { page: 'right', x: 20.5, y: 128, w: 10, tilt: 8 }),
          ],
        },
        // The games that stayed with me after the credits; and what else I play, off Steam
        {
          slug: 'stuck-with-me',
          title: 'Stuck with me',
          subtitle: 'games I still think about',
          right: { title: 'Also playing', subtitle: 'off Steam' },
          items: [
            { type: 'picture', id: 'mixtape', src: 'src/assets/scrapbook/games/mixtape-cover.webp', title: 'Mixtape', note: 'Beethoven & Dinosaur, Annapurna Interactive', kind: 'print', page: 'left', x: 5.5, y: 32, w: 49, tilt: -3, href: 'https://www.instagram.com/mixtape.game/', fix: 'none' },
            { type: 'tape', pattern: 'plain', color: MASKING, page: 'left', x: 18, y: 27, w: 20, tilt: 4 },
            { type: 'picture', id: 'mixtape-logo', src: 'src/assets/scrapbook/games/mixtape-logo.webp', title: 'Mixtape', kind: 'sticker', page: 'left', x: 54, y: 33, w: 42, tilt: 6 },
            { type: 'text', text: "!!Mixtape!!, by Beethoven & Dinosaur: three friends, their **last night together**, and a playlist that plays back their memories.", page: 'left', x: 58, y: 55.5, w: 36, tilt: 1, size: 4.8 },

            // (Counter-Strike 2 is on Steam, so it's in the posters on the page before)
            { type: 'picture', id: 'lol', src: '/images/lol-sticker.webp', title: 'League of Legends', kind: 'sticker', page: 'right', x: 13, y: 30.5, w: 38, tilt: -4 },
            { type: 'picture', id: 'faker', src: 'src/assets/scrapbook/games/faker.webp', title: 'Faker with the Summoner’s Cup', kind: 'print', page: 'right', x: 54, y: 14.5, w: 38.5, tilt: 4, label: 'Faker', fix: 'none' },
            { type: 'tape', pattern: 'plain', color: YELLOW, page: 'right', x: 64, y: 23, w: 18, tilt: -5 },
            { type: 'text', text: 'the __greatest player__, ever.', page: 'right', x: 55.5, y: 91.5, w: 40, tilt: -2, size: 5.2 },
            { type: 'picture', id: 'ufl', src: 'src/assets/scrapbook/ufl-sticker.webp', title: 'UFL', kind: 'sticker', page: 'right', x: 10, y: 103, w: 40, tilt: 5 },
            { type: 'picture', id: 'xbox', src: '/images/xbox-controller.webp', title: 'Xbox controller', note: 'Carbon Black', kind: 'cutout', page: 'right', x: 8.5, y: 71, w: 37.5, tilt: 20 },
            { type: 'picture', id: 'dice', src: 'src/assets/scrapbook/stuck/dice.webp', title: 'A pink dice', kind: 'cutout', page: 'right', x: 54, y: 118, w: 12, tilt: -8 },
          ],
        },
      ],
    },
    {
      slug: 'porto',
      title: 'porto',
      tab: { label: 'porto', color: TAB.cobalt },
      spreads: [
        {
          slug: 'porto',
          title: 'Porto',
          subtitle: 'home, and the club',
          items: [
            { type: 'marker', color: BLUE, page: 'left', x: 6, y: 33, w: 84, ratio: 0.9, strokes: 12, seed: 14, tilt: 1 },
            { type: 'picture', id: 'porto-map', src: '/images/map.png', title: 'Porto', note: 'the map from the homepage', kind: 'cutout', page: 'left', x: 10.5, y: 39, w: 71, tilt: -2 },
            { type: 'tape', pattern: 'plain', color: MASKING, page: 'left', x: 2, y: 40, w: 26, tilt: -32 },
            { type: 'picture', id: 'porto-sign', src: 'src/assets/scrapbook/porto-sign.webp', title: 'Porto.', note: "the city's sign", kind: 'plain', page: 'left', x: 52.5, y: 92.5, w: 39.5, tilt: 3 },
            sticker('cidade-invicta', 'Cidade invicta', { page: 'left', x: 64, y: 29.5, w: 31.5, tilt: 17 }),
            sticker('porto-coordinates', 'Porto, 41.15° N, 8.61° W', { page: 'left', x: 13, y: 101, w: 28, tilt: -3 }),

            { type: 'picture', id: 'dragao-night', src: 'src/assets/scrapbook/photos/dragao-night.jpg', title: 'The Dragão at night', note: 'FC Porto and Arsenal, Champions League', kind: 'print', page: 'right', x: 3, y: 30, w: 52, tilt: -3, label: 'Estádio do Dragão', labelAt: 'left' },
            { type: 'tape', pattern: 'plain', color: MASKING, page: 'right', x: 30, y: 27, w: 17, tilt: 4 },
            { type: 'picture', id: 'porto-champions', src: 'src/assets/scrapbook/photos/porto-champions-2018.jpg', title: 'The title party on an open-top bus in the Aliados', note: 'FC Porto, champions 2017/18', kind: 'print', page: 'right', x: 46, y: 61, w: 48, tilt: 4, label: 'champions at Aliados', labelAt: 'left' },
            { type: 'picture', id: 'fcp-crest', src: 'src/assets/scrapbook/fcp-crest.webp', title: 'FC Porto crest', kind: 'stamp', page: 'right', x: 18.5, y: 14, w: 18, tilt: 10 },
            { type: 'picture', id: 'porto-80', src: '/images/Porto_80.png', title: 'FC Porto shirt', note: 'from the ’80s', kind: 'cutout', page: 'right', x: 51, y: 9, w: 43, tilt: 6 },
            sticker('azul-e-branco', 'Azul e branco, desde 1893', { page: 'right', x: 11, y: 114, w: 23, tilt: -8 }),
          ],
        },
        // The city itself: its bridges over the Douro
        {
          slug: 'porto-city',
          title: 'The city',
          subtitle: 'bridges over the Douro',
          right: { title: 'The city', continued: true },
          items: [
            { type: 'picture', id: 'porto-ribeira', src: 'src/assets/scrapbook/photos/porto-ribeira.webp', title: 'The Ribeira and the Luís I bridge', kind: 'print', page: 'left', x: 6, y: 29.5, w: 50, tilt: -3, label: 'Ribeira, Luís I', labelAt: 'left' },
            { type: 'picture', id: 'porto-arrabida', src: 'src/assets/scrapbook/photos/porto-arrabida.webp', title: 'Under the Arrábida bridge', kind: 'print', page: 'left', x: 50.5, y: 59.5, w: 44, tilt: 4, label: 'under the Arrábida', fix: 'none' },

            { type: 'picture', id: 'porto-gardens', src: 'src/assets/scrapbook/photos/porto-gardens.webp', title: 'The Arrábida bridge from the gardens above the river', kind: 'print', page: 'right', x: 18, y: 26.5, w: 59, tilt: 2, label: 'the Arrábida, from the gardens', fix: 'none' },
            { type: 'tape', pattern: 'plain', color: YELLOW, page: 'right', x: 38, y: 24, w: 22, tilt: -4 },
          ],
        },
      ],
    },
    {
      slug: 'away',
      title: 'away',
      tab: { label: 'away', color: TAB.green },
      spreads: [
        {
          slug: 'away',
          title: 'Away',
          subtitle: 'trips, and the next one',
          right: { title: 'New York' },
          items: [
            { type: 'text', text: '!!New York!!, !!London!! and !!Copenhagen!!: a few of the places I\u2019ve been that __stuck with me__. And the dream, next on the list: !!Japan!!, one day.', page: 'left', x: 8, y: 32, w: 84, tilt: -1, size: 5.6 },
            { type: 'picture', id: 'boarding', src: 'src/assets/scrapbook/photos/boarding.jpg', title: 'Walking to the plane on the tarmac, into the low sun', kind: 'print', page: 'left', x: 6, y: 66, w: 64, tilt: -3 },
            { type: 'tape', pattern: 'plain', color: MASKING, page: 'left', x: 28, y: 63.5, w: 17, tilt: 3 },
            sticker('jfk-ticket', 'A boarding pass to New York', { page: 'left', x: 71, y: 62.5, w: 20, tilt: 9 }),
            // A plane's window, drawn in pen
            { type: 'picture', id: 'plane-window', src: 'src/assets/scrapbook/plane-window.webp', title: 'A plane window, drawn in pen', kind: 'ink', page: 'left', x: 70, y: 108.5, w: 19, tilt: 6 },
            sticker('anywhere-but-here', 'Anywhere but here', { page: 'left', x: 4, y: 116.5, w: 56, tilt: -3 }),

            { type: 'picture', id: 'oculus', src: '/images/photos/oculus.webp', title: 'Oculus', note: 'New York', kind: 'print', page: 'right', x: 47.5, y: 8.5, w: 42, tilt: 3 },
            sticker('ny-apple', 'New York, the big apple', { page: 'right', x: 18, y: 118, w: 20, tilt: 8 }),
            { type: 'picture', id: 'nyc-taxi', src: '/images/photos/nyc-taxi.webp', title: 'Yellow cab', note: 'New York', kind: 'print', page: 'right', x: 5, y: 23, w: 43, tilt: -2 },
            { type: 'picture', id: 'katz', src: 'src/assets/scrapbook/photos/katz.webp', title: 'Katz’s Delicatessen in New York, its neon signs lit at night', kind: 'print', page: 'right', x: 43.5, y: 58, w: 52, tilt: -3, label: '', fix: 'none' },
            { type: 'tape', pattern: 'plain', color: YELLOW, page: 'right', x: 62, y: 67, w: 18, tilt: 4 },
            { type: 'picture', id: 'steam', src: '/images/photos/steam.webp', title: 'Steam', note: 'New York', kind: 'print', page: 'right', x: 6, y: 79, w: 53.5, tilt: 3 },
            sticker('i-love-ny', 'I love NY', { page: 'right', x: 42.5, y: 112.5, w: 20.5, tilt: 6 }),
            sticker('liberty', 'The Statue of Liberty', { page: 'right', x: 61, y: 98.5, w: 34, tilt: 5 }),
          ],
        },
        {
          slug: 'london',
          title: 'London',
          subtitle: 'the City, and the river',
          right: { title: 'Copenhagen', subtitle: 'by the harbour' },
          items: [
            { type: 'picture', id: 'london-scalpel', src: 'src/assets/scrapbook/photos/london-scalpel.webp', title: 'London: the Scalpel, with the Gherkin reflected in its glass', kind: 'print', page: 'left', x: 4.5, y: 33.5, w: 48, tilt: -3, fix: 'none' },
            { type: 'tape', pattern: 'plain', color: YELLOW, page: 'left', x: 17.5, y: 30.5, w: 16, tilt: 4 },
            { type: 'picture', id: 'london-river', src: 'src/assets/scrapbook/photos/london-river.webp', title: 'London at sunset: the Thames bending towards the Shard and the City', kind: 'print', page: 'left', x: 47.5, y: 58, w: 41, tilt: 3, label: 'from Canary Wharf', fix: 'none' },
            { type: 'picture', id: 'london', src: '/images/photos/london.webp', title: 'London', kind: 'print', page: 'left', x: 55, y: 9.5, w: 41, tilt: 4, fix: 'none' },
            sticker('mind-the-gap', 'Mind the gap', { page: 'left', x: 33.5, y: 112.5, w: 16, tilt: -8 }),

            { type: 'picture', id: 'copenhagen', src: 'src/assets/scrapbook/photos/copenhagen.webp', title: 'Copenhagen: dark flats with balconies over the harbour, at Krøyers Plads', kind: 'print', page: 'right', x: 10.5, y: 29.5, w: 65, tilt: 2, label: 'Krøyers Plads' },
          ],
        },
      ],
    },
    {
      slug: 'moving',
      title: 'moving',
      tab: { label: 'moving', color: TAB.cream },
      spreads: [
        {
          slug: 'moving',
          title: 'Moving',
          subtitle: 'water, roads, snow, courts and concrete',
          items: [
            { type: 'picture', id: 'surf', src: '/images/photos/surf.webp', title: 'Surf', kind: 'print', page: 'right', x: 11.5, y: 18, w: 66.5, tilt: -2, fix: 'none' },
            { type: 'tape', pattern: 'plain', color: YELLOW, page: 'right', x: 31.5, y: 15.5, w: 22, tilt: 6 },
            sticker('keep-moving', 'Keep moving', { page: 'left', x: 39, y: 79.5, w: 36, tilt: 5 }),
            { type: 'drawing', shape: 'skateboard', color: RED, accent: YELLOW, page: 'left', x: 19.5, y: 68, w: 24, tilt: -6 },

            { type: 'picture', id: 'snow', src: '/images/photos/snow.webp', title: 'Snow day', kind: 'print', page: 'right', x: 10.5, y: 83.5, w: 74, tilt: 3 },
          ],
        },
        // Running and riding; then the water and the court
        {
          slug: 'roads',
          title: 'Roads',
          subtitle: 'on foot and on two wheels',
          right: { title: 'Water & courts', subtitle: 'the cable park, and the court' },
          items: [
            { type: 'picture', id: 'run', src: '/images/photos/run.webp', title: 'On a run', kind: 'print', page: 'left', x: 7, y: 27.5, w: 40, tilt: -3, label: 'on a run', fix: 'none', labelAt: 'left' },
            { type: 'tape', pattern: 'plain', color: YELLOW, page: 'left', x: 14, y: 24, w: 18, tilt: 4 },
            { type: 'picture', id: 'bike', src: 'src/assets/scrapbook/photos/bike.jpg', title: 'A road bike leaning on the sea wall at the beach', kind: 'print', page: 'left', x: 50.5, y: 26.5, w: 43, tilt: -4 },
            { type: 'picture', id: 'cycling', src: 'src/assets/scrapbook/photos/cycling.webp', title: 'A blurred mirror selfie in a cycling helmet', kind: 'print', page: 'left', x: 44, y: 89.5, w: 33.5, tilt: 4, label: 'helmet on', fix: 'corners', labelAt: 'left' },
            { type: 'picture', id: 'cone', src: 'src/assets/scrapbook/stuck/cone.webp', title: 'A traffic cone', kind: 'cutout', page: 'left', x: 67.5, y: 116, w: 17.5, tilt: 7 },

            { type: 'picture', id: 'wake', src: 'src/assets/scrapbook/photos/wake.webp', title: 'Wakeboarding at a cable park', kind: 'print', page: 'right', x: 8.5, y: 38, w: 54, tilt: -3, label: 'at the cable park', labelAt: 'top-left' },
            { type: 'picture', id: 'handball', src: 'src/assets/scrapbook/photos/handball.webp', title: 'Playing handball', kind: 'print', page: 'right', x: 33.5, y: 81.5, w: 52, tilt: 8, label: 'handball', fix: 'none', labelAt: 'left' },
            { type: 'picture', id: 'goldfish', src: 'src/assets/scrapbook/stuck/goldfish.webp', title: 'A goldfish', kind: 'cutout', page: 'right', x: 52.5, y: 30, w: 17.5, tilt: -6 },
          ],
        },
        // Skating gets a spread of its own: parks by day and by night
        {
          slug: 'skate',
          title: 'Skate',
          subtitle: 'parks and ramps, day and night', titleAt: { x: -4.5, y: 0 },
          items: [
            // The three photos over both pages, bigger, no captions
            { type: 'picture', id: 'skate-night', src: 'src/assets/scrapbook/photos/skate-night.webp', title: 'Skating a bowl at night', kind: 'print', page: 'left', x: 8, y: 30, w: 58.5, tilt: -3, fix: 'none' },
            { type: 'tape', pattern: 'plain', color: YELLOW, page: 'left', x: 28, y: 27, w: 20, tilt: 5 },
            { type: 'picture', id: 'skate-leon', src: 'src/assets/scrapbook/photos/skate-leon.webp', title: 'Skating a ramp in León', kind: 'print', page: 'right', x: 7, y: 8.5, w: 56, tilt: 4 },
            { type: 'picture', id: 'skate-ollie', src: 'src/assets/scrapbook/photos/skate-ollie.webp', title: 'An ollie by the green wall', kind: 'print', page: 'right', x: 41.5, y: 67, w: 48.5, tilt: 8, fix: 'corners' },
            { type: 'text', text: '__falls__ not pictured.', page: 'left', x: 9, y: 122, w: 42.5, tilt: 2, size: 5.6 },
            { type: 'picture', id: 'gummy-bear', src: 'src/assets/scrapbook/stuck/gummy-bear.webp', title: 'Gummy bear', kind: 'cutout', page: 'right', x: 61, y: 7.5, w: 14, tilt: -3 },
            sticker('good-times', 'Good times', { page: 'right', x: 28.5, y: 81, w: 18, tilt: -2 }),
            { type: 'picture', id: 'pasted-2026-12-17-7', src: 'src/assets/scrapbook/pasted-2026-12-17-7.webp', title: 'Pasted 2026 12 17 7', kind: 'print', page: 'left', x: 50, y: 88.5, w: 47, tilt: 1 },
            { type: 'picture', id: 'pasted-2026-12-17-9', src: 'src/assets/scrapbook/pasted-2026-12-17-9.webp', title: 'Pasted 2026 12 17 9', kind: 'cutout', page: 'left', x: 57.5, y: 46.5, w: 48.5, tilt: -81 },
          ],
        },
      ],
    },
    {
      slug: 'photos',
      title: 'photos',
      tab: { label: 'photos', color: TAB.sand },
      spreads: [
        // Photos I took myself
        {
          slug: 'photos',
          title: 'Photos',
          subtitle: 'pictures that i took', titleAt: { x: -3, y: -2.5 },
          items: [
            { type: 'marker', color: RED, page: 'left', x: 1, y: 30, w: 58, ratio: 1.72, strokes: 8, seed: 16, tilt: -1 },
            { type: 'picture', id: '25-de-abril', src: 'src/assets/scrapbook/photos/25-de-abril.webp', title: '25 de Abril: a sign that reads “25 de Abril sempre, fascismo nunca mais”, and red carnations', kind: 'print', page: 'left', x: 4.5, y: 35.5, w: 50, tilt: -3 },
            // My photos on Unsplash, from its Insights (all time, Dec 2026): rounded down, so they stay true as they grow
            { type: 'text', text: 'my photos on __Unsplash__ have', page: 'left', x: 63.5, y: 34.5, w: 32, tilt: 3, size: 5.4 },
            { type: 'text', text: '!!24M+!!', page: 'left', x: 61, y: 45, w: 34, tilt: -4, size: 14, color: '#3d3d3d' },
            { type: 'text', text: '!!views!!, and 134k downloads: in the top 10% of contributors.', page: 'left', x: 62.5, y: 61, w: 32, tilt: 2, size: 5 },

            { type: 'picture', id: 'golden-hour', src: 'src/assets/scrapbook/photos/golden-hour.webp', title: 'People under the trees at sunset, the light coming through towards a bridge', kind: 'print', page: 'right', x: 6.5, y: 5.5, w: 86, tilt: 2, label: 'golden hour' },

            { type: 'picture', id: 'she-changes', src: 'src/assets/scrapbook/photos/she-changes.jpg', title: 'She Changes, the net sculpture over the roundabout in Matosinhos, in fog', kind: 'print', page: 'right', x: 6, y: 88, w: 58, tilt: 5 },
            { type: 'picture', id: 'pasted-2026-12-17-2', src: 'src/assets/scrapbook/pasted-2026-12-17-2.webp', title: 'Pasted 2026 12 17 2', kind: 'cutout', page: 'left', x: 60.5, y: 100.5, w: 23.5, tilt: 9 },
          ],
        },
      ],
    },
    {
      slug: 'brands',
      title: 'brands & things',
      tab: { label: 'brands', color: TAB.oxblood },
      spreads: [
        {
          slug: 'brands',
          title: 'Brands & things',
          subtitle: 'what I wear, ride and like',
          items: [
            // Aimé Leon Dore's name, brushed in navy
            sticker('aime-leon-dore', 'Aimé Leon Dore', { page: 'left', x: 37, y: 112.5, w: 49, tilt: 4 }),

            { type: 'picture', id: 'oakley', src: '/images/oakley-sunglasses.webp', title: 'Oakley sunglasses', kind: 'cutout', page: 'right', x: 15.5, y: 10.5, w: 60, tilt: -3 },
            { type: 'picture', id: 'boston', src: '/images/birkenstock-boston.webp', title: 'Birkenstock Boston', kind: 'cutout', page: 'right', x: 6.5, y: 45, w: 44, tilt: 3, label: 'Birkenstock Boston', labelAt: 'left' },
            { type: 'picture', id: 'carhartt-detroit', src: 'src/assets/scrapbook/carhartt-detroit.webp', title: 'Carhartt WIP Detroit jacket', kind: 'cutout', page: 'right', x: 53, y: 37.5, w: 42.5, tilt: 5, label: 'Carhartt WIP Detroit' },
            // A sketch of the Salomon XT-6, on the box's black
            { type: 'picture', id: 'salomon-xt6', src: 'src/assets/scrapbook/salomon-xt6.png', title: 'Salomon XT-6', note: 'a pencil sketch on its box', kind: 'print', page: 'right', x: 7, y: 90.5, w: 38, tilt: -4, fix: 'none', label: 'Salomon XT-6', labelAt: 'left' },
            { type: 'tape', pattern: 'plain', color: MASKING, page: 'right', x: 17, y: 89.5, w: 16, tilt: 6 },
            { type: 'picture', id: 'pasted-2026-12-17-3', src: 'src/assets/scrapbook/pasted-2026-12-17-3.webp', title: 'Pasted 2026 12 17 3', kind: 'cutout', page: 'left', x: 12.5, y: 50.5, w: 20.5, tilt: 4 },
            { type: 'picture', id: 'pasted-2026-12-17-4', src: 'src/assets/scrapbook/pasted-2026-12-17-4.webp', title: 'Pasted 2026 12 17 4', kind: 'cutout', page: 'left', x: 44, y: 74, w: 40, tilt: -6, label: 'Uniqlo bag' },
            { type: 'picture', id: 'pasted-2026-12-17-5', src: 'src/assets/scrapbook/pasted-2026-12-17-5.webp', title: 'Pasted 2026 12 17 5', kind: 'cutout', page: 'left', x: 11, y: 101, w: 18.5, tilt: -6 },
            { type: 'picture', id: 'pasted-2026-12-17-8', src: 'src/assets/scrapbook/pasted-2026-12-17-8.webp', title: 'Pasted 2026 12 17 8', kind: 'print', page: 'right', x: 52.5, y: 93.5, w: 32.5, tilt: 3, label: 'twojeys' },
          ],
        },
      ],
    },
    // The last chapter: things I like that fit in none of the others
    {
      slug: 'misc',
      title: 'odds & ends',
      tab: { label: 'misc', color: TAB.pink },
      spreads: [
        {
          slug: 'misc',
          title: 'Odds & ends',
          subtitle: "stuff that doesn't fit anywhere else",
          items: [
            { type: 'picture', id: 'felt-cats', src: 'src/assets/scrapbook/stuck/felt-cats.webp', title: 'Four felt cats: pink, yellow, blue and green', kind: 'sticker', page: 'left', x: 16.5, y: 41.5, w: 35, tilt: -5 },
            { type: 'picture', id: 'bubble-tea', src: 'src/assets/scrapbook/stuck/bubble-tea.webp', title: 'A cup of bubble tea', kind: 'cutout', page: 'left', x: 56.5, y: 54.5, w: 26, tilt: 7, labelAt: 'left' },
            { type: 'picture', id: 'plumbob', src: 'src/assets/scrapbook/stuck/plumbob.webp', title: 'A green plumbob', kind: 'cutout', page: 'right', x: 23.5, y: 25, w: 11, tilt: 3 },
            // ...and a hand in ink tapping it, as a Sim is picked
            { type: 'picture', id: 'pointing-hand', src: 'src/assets/scrapbook/stuck/pointing-hand.webp', title: 'A hand, tapping', kind: 'ink', page: 'right', x: 24.5, y: 53, w: 10, tilt: -8 },
            { type: 'picture', id: 'hv1kc4cwgaayrrk', src: 'src/assets/scrapbook/photos/this-is-fine.jpeg', title: 'this is fine', kind: 'print', page: 'right', x: 41.5, y: 13, w: 49.5, tilt: 8 },
            { type: 'picture', id: 'pasted-2026-12-17-6', src: 'src/assets/scrapbook/pasted-2026-12-17-6.webp', title: 'Pasted 2026 12 17 6', kind: 'cutout', page: 'right', x: 32.5, y: 72.5, w: 18, tilt: 5 },
            { type: 'picture', id: 'pasted-2026-12-17-10', src: 'src/assets/scrapbook/pasted-2026-12-17-10.webp', title: 'Pasted 2026 12 17 10', kind: 'cutout', page: 'left', x: 17, y: 86.5, w: 36.5, tilt: 3 },
          ],
        },
      ],
    },
  ],
  extras: {
    // Stickers on the black cover, as on a laptop: mostly pictures, a few words
    cover: [
      // Over the title
      sticker('smiley-star', 'A smiling star', { page: 'right', x: 79, y: 6, w: 14.5, tilt: 14 }),
      // (from the skate page)
      sticker('horse', 'Three riders on a horse', { page: 'right', x: 15.5, y: 65.5, w: 27, tilt: -10 }),
      sticker('ny-apple', 'A New York apple', { page: 'right', x: 57.5, y: 15.5, w: 20, tilt: -9 }),
      sticker('palm', 'A palm', { page: 'right', x: 67.5, y: 69.5, w: 26, tilt: 12 }),
      sticker('full-stack-developer', 'Full-stack developer', { page: 'right', x: 23, y: 87, w: 40, tilt: -11 }),
      sticker('flower', 'A flower', { page: 'right', x: 45.5, y: 68, w: 17.5, tilt: -20 }),
      sticker('while-alive-build', 'While alive, build', { page: 'right', x: 62.5, y: 110, w: 27.5, tilt: 16 }),
      sticker('smiley', 'A smile', { page: 'right', x: 69, y: 116, w: 15, tilt: -12 }),
      { type: 'picture', id: 'cursor', src: 'src/assets/scrapbook/stuck/cursor.webp', title: 'A pixel mouse pointer', kind: 'cutout', page: 'right', x: 18, y: 103.5, w: 12.5, tilt: -26 },
      { type: 'picture', id: 'plumbob', src: 'src/assets/scrapbook/stuck/plumbob.webp', title: 'A green plumbob', kind: 'cutout', page: 'right', x: 82, y: 35.5, w: 15, tilt: 11 },
      { type: 'picture', id: 'cone', src: 'src/assets/scrapbook/stuck/cone.webp', title: 'A traffic cone', kind: 'cutout', page: 'right', x: 14.5, y: 14, w: 16, tilt: 13 },
      sticker('liberty', 'The Statue of Liberty', { page: 'right', x: 17.5, y: 128, w: 32, tilt: -1 }),
      { type: 'picture', id: 'porto-sign', src: 'src/assets/scrapbook/porto-sign.webp', title: 'Porto.', note: "the city's sign", kind: 'plain', page: 'right', x: 30, y: 9.5, w: 26.5, tilt: -7 },
      { type: 'picture', id: 'easy2rec-icon', src: 'src/assets/photos/easy2rec-icon.png', title: 'Easy2rec icon', kind: 'cutout', page: 'right', x: 40, y: 106.5, w: 18, tilt: -4 },
    ],
    contents: [
      { type: 'tape', pattern: 'plain', color: TAB.pink, page: 'left', x: 62, y: 6, w: 28, tilt: 8 },
      { type: 'picture', id: 'pointing-hand', src: 'src/assets/scrapbook/stuck/pointing-hand.webp', title: 'A hand, tapping', kind: 'ink', page: 'left', x: 63, y: 11.5, w: 8.5, tilt: -40 },
    ],
    intro: [
      // Who keeps it: the photo on the home page, as a polaroid, at the top
      { type: 'picture', id: 'profile', src: 'src/assets/scrapbook/profile.png', title: 'Diogo Palhais', kind: 'print', page: 'right', x: 7, y: 9, w: 50, tilt: -3, fix: 'none' },
      // ...and beside it, who keeps it, in a line
      { type: 'text', text: 'a millennial and lifelong __internet citizen__, building for the web, front to back.', page: 'right', x: 61.5, y: 13, w: 34, tilt: 3, size: 5.6 },
      // What's in it, in short: the years and the rest marked, the list itself plain
      {
        type: 'text',
        text: "you can find **10+ years** of work and !!the things I like!!: tools, films, music and games, my city, trips, sports, photos and the brands I like.",
        page: 'right', x: 9, y: 70, w: 84, tilt: -1, size: 5.6,
      },
      // A few stickers: drawn ones, as on the cover
      sticker('web-web3-ai', 'Web, web3, AI', { page: 'right', x: 8, y: 106.5, w: 26, tilt: -7 }),
      { type: 'tape', pattern: 'plain', color: SKY, page: 'right', x: 22, y: 4.5, w: 22, tilt: 6 },
      { type: 'picture', id: 'cursor', src: 'src/assets/scrapbook/stuck/cursor.webp', title: 'A pixel mouse pointer', kind: 'cutout', page: 'right', x: 73.5, y: 103, w: 16, tilt: -28 },
      // (from the index page)
      sticker('smiley', 'A smile', { page: 'right', x: 77, y: 93.5, w: 15, tilt: -8 }),
      { type: 'picture', id: 'pasted-2026-12-17-6', src: 'src/assets/scrapbook/pasted-2026-12-17-6.webp', title: 'Pasted 2026 12 17 6', kind: 'cutout', page: 'right', x: 29, y: 109, w: 18, tilt: 9 },
      { type: 'text', text: 'a constant WIP', color: '#d84f6f', page: 'right', x: 49.5, y: 133.5, w: 40, tilt: -2, size: 5.6 },
    ],
  },
};

/** Every spread in the book, in order */
const scrapbookSpreads = scrapbook.chapters.flatMap((chapter) => chapter.spreads);

/** Every picture in the book: on the cover and the first pages, the chapters', the last page's */
export const scrapbookPictures = [
  ...scrapbook.extras.cover,
  ...scrapbook.extras.contents,
  ...scrapbook.extras.intro,
  ...scrapbookSpreads.flatMap((spread) => spread.items),
].filter((item): item is ScrapbookPicture => item.type === 'picture');
