/**
 * Moodboard items — the things, places and ideas that show a bit of personality.
 *
 * Positions are percentages of the board (x from left, y from top), so the
 * layout scales with the container. `width` is a percentage of the board
 * width (clamped to sensible px bounds in the component).
 *
 * Any item with a `description` or `href` opens a detail panel on click.
 * Drag to move; keyboard users can focus an item and use the arrow keys.
 */

export type MoodboardItemType = 'photo' | 'polaroid' | 'sticker' | 'note' | 'quote';

export interface MoodboardItem {
  id: string;
  type: MoodboardItemType;
  /** Left offset, % of board width */
  x: number;
  /** Top offset, % of board height */
  y: number;
  /** Width, % of board width */
  width: number;
  /** Tilt in degrees */
  rotate?: number;
  /** Image source (photo, polaroid, sticker) */
  src?: string;
  alt?: string;
  /** Render photo as a circle */
  round?: boolean;
  /** Emoji fallback for stickers without an image */
  emoji?: string;
  /** Caption (polaroid), heading (note), or label in the detail panel */
  title?: string;
  /** Short text shown on the card itself (note, quote) */
  body?: string;
  /** Longer text shown in the detail panel */
  description?: string;
  /** Optional link shown in the detail panel */
  href?: string;
}

export const moodboardItems: MoodboardItem[] = [
  // ---- Row-ish top ----
  {
    id: 'porto',
    type: 'photo',
    src: '/images/map.png',
    alt: 'Map of Porto, Portugal',
    title: 'Porto',
    description:
      'Home. Born and raised, studied here, still here. Bridges over the Douro, granite streets, and the best light in the evening.',
    x: 3,
    y: 6,
    width: 22,
    rotate: -3,
  },
  {
    id: 'coffee',
    type: 'sticker',
    emoji: '☕',
    title: 'Espresso, always',
    description: 'Short, strong, no sugar. The Portuguese way.',
    x: 26,
    y: 10,
    width: 7,
    rotate: 8,
  },
  {
    id: 'nyc',
    type: 'polaroid',
    src: '/images/moodboard/nyc.jpg',
    emoji: '🗽',
    alt: 'New York City',
    title: 'new york',
    description: 'New York. One of the few cities that lives up to the hype.',
    x: 35,
    y: 3,
    width: 19,
    rotate: 3,
  },
  {
    id: 'desk',
    type: 'polaroid',
    src: '/images/setup.jpg',
    alt: 'My desk setup',
    title: 'the desk, 2026',
    description:
      'Where most of the work happens. Clean desk, one screen, good keyboard, and a coffee that is usually already cold.',
    href: '/uses',
    x: 57,
    y: 6,
    width: 20,
    rotate: -2.5,
  },
  {
    id: 'fcporto',
    type: 'sticker',
    src: '/images/moodboard/fcporto.png',
    emoji: '🐉',
    alt: 'FC Porto badge',
    title: 'FC Porto',
    description: 'Dragões. Not a choice, an inheritance.',
    href: 'https://www.fcporto.pt/',
    x: 81,
    y: 8,
    width: 9,
    rotate: -8,
  },

  // ---- Middle ----
  {
    id: 'claude',
    type: 'sticker',
    src: '/images/moodboard/claude.webp',
    emoji: '✳️',
    alt: 'Claude app icon',
    title: 'Claude',
    description: 'My pair programmer these days. This site, including this board, was built alongside it.',
    href: 'https://claude.ai',
    x: 12,
    y: 42,
    width: 9,
    rotate: -7,
  },
  {
    id: 'me',
    type: 'photo',
    src: '/images/profile.png',
    alt: 'Diogo Palhais',
    round: true,
    title: 'Hi, that is me',
    x: 30,
    y: 40,
    width: 13,
    rotate: 0,
  },
  {
    id: 'bike',
    type: 'photo',
    src: '/images/moodboard/road-bike.jpg',
    emoji: '🚴',
    alt: 'Grey road bike',
    title: 'The grey road bike',
    description:
      'A Decathlon road bike, the default grey one. Nothing fancy, but it gets me out along the coast and back on Sunday mornings.',
    x: 45,
    y: 42,
    width: 21,
    rotate: 2,
  },
  {
    id: 'music',
    type: 'sticker',
    emoji: '🎧',
    title: 'Headphones on',
    description: 'Music while coding, always. Check the Now Playing card below.',
    x: 68,
    y: 40,
    width: 7,
    rotate: 12,
  },
  {
    id: 'macbook',
    type: 'sticker',
    src: '/images/moodboard/macbook.webp',
    emoji: '💻',
    alt: 'MacBook Pro',
    title: 'MacBook Pro',
    description: 'The one machine that goes everywhere with me. Full setup on the uses page.',
    href: '/uses',
    x: 84,
    y: 44,
    width: 10,
    rotate: 6,
  },

  // ---- Bottom ----
  {
    id: 'quote',
    type: 'quote',
    body: 'The technical decision is the product decision.',
    title: 'A thing I believe',
    description:
      'The kind of engineering I enjoy most is where you have to understand both the system and the business problem. Pulled me from web into blockchain, and keeps me there.',
    href: '/whoami',
    x: 5,
    y: 58,
    width: 21,
    rotate: 2,
  },
  {
    id: 'skate',
    type: 'photo',
    src: '/images/moodboard/skateboard.jpg',
    emoji: '🛹',
    alt: 'Skateboarding in front of a painted wall',
    title: 'Skateboard',
    description: 'Still rolling. Slower than I used to, but still rolling.',
    x: 26,
    y: 58,
    width: 15,
    rotate: -4,
  },
  {
    id: 'ab',
    type: 'sticker',
    src: '/images/applied-blockchain-logo.jpg',
    alt: 'Applied Blockchain',
    title: 'Applied Blockchain',
    description: 'Building DeFi tooling and onchain infrastructure here since 2021.',
    href: 'https://www.appliedblockchain.com/',
    x: 43,
    y: 78,
    width: 8,
    rotate: -6,
  },
  {
    id: 'watching',
    type: 'note',
    title: 'Currently',
    body: 'Tracking every film and show I watch. Yes, all of them.',
    href: '/watching',
    x: 52,
    y: 70,
    width: 22,
    rotate: -2,
  },
  {
    id: 'football',
    type: 'sticker',
    emoji: '⚽',
    title: 'Football',
    description: 'Spent a few years building scouting and betting analytics tools. The data side of the game is fascinating.',
    x: 80,
    y: 72,
    width: 8,
    rotate: -10,
  },
];
