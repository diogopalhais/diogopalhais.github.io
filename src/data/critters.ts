/**
 * The critters who take turns beside the homepage's scrapbook note (Critter): pixel
 * drawings, each with something to say. To add one, draw it here: a row of text is a row of
 * pixels, 12 across and up to 12 down, a letter a colour (INKS) and a dot nothing. It
 * stands on its last row. Its dark outline is added for it.
 */
export interface Critter {
  id: string;
  /** Its name, for screen readers */
  name: string;
  /** What it says, a line at a time, in turn: a joke about me, made from what's on the
      site (the scrapbook, /work), never a plain fact. Short: the tooltip is one line, two on
      a phone */
  lines: string[];
  pixels: string[];
}

/** The colours the drawings use */
export const INKS: Record<string, string> = {
  k: '#17131f',
  w: '#fbf4e8',
  g: '#b9bccb',
  s: '#7d829b',
  y: '#ffd24a',
  a: '#f29b2e',
  o: '#e8602c',
  b: '#9a5a2c',
  p: '#ff9fc0',
  c: '#7fe0d4',
  n: '#3e9fc4',
  v: '#a58bf5',
  d: '#6f55cf',
};

export const critters: Critter[] = [
  {
    id: 'robot',
    name: 'Robot',
    lines: [
      'I built this site. Diogo just said “smaller”',
      "You're absolutely right, Diogo!",
    ],
    pixels: [
      '.....oo.....',
      '.....ss.....',
      '..gggggggg..',
      '..gkkkkkkg..',
      '.sgkckkckgs.',
      '.sgkkcckkgs.',
      '..gggggggg..',
      '....ssss....',
      '.gggggggggg.',
      '.g.ggoogg.g.',
      '...gggggg...',
      '...ss..ss...',
    ],
  },
  {
    id: 'controller',
    name: 'Game controller',
    lines: [
      'Plays like a faker, not like Faker',
      'I replaced a whole gaming PC. No pressure',
    ],
    pixels: [
      '..ww....ww..',
      '.wwwwwwwwww.',
      'wwkwwwwwwnww',
      'wkkkwsswowyw',
      'wwkwwwwwwcww',
      'wwwwkwwkwwww',
      'wwwwwkkwwwww',
      'www......www',
      'ww........ww',
    ],
  },
  {
    id: 'tv',
    name: 'Television',
    lines: [
      'Trakt sent a bill. Diogo sent a commit',
      "Are you still watching? It's being logged",
    ],
    pixels: [
      '..g.....g...',
      '...g...g....',
      '....g.g.....',
      'bbbbbbbbbbbb',
      'bkkkkkkkkbbb',
      'bkcckcckkbyb',
      'bkckkckkkbbb',
      'bkkkkkkkkbab',
      'bkkccckkkbbb',
      'bbbbbbbbbbbb',
      '.bb......bb.',
    ],
  },
  {
    id: 'ghost',
    name: 'Ghost',
    lines: ['I was a startup once', 'I also do pull requests from 2017'],
    pixels: [
      '....wwww....',
      '..wwwwwwww..',
      '.wwwwwwwwww.',
      '.wwkkwwkkww.',
      '.wwkkwwkkww.',
      '.wpwwwwwwpw.',
      '.wwwwkkwwww.',
      '.wwwwkkwwww.',
      '.wwwwwwwwww.',
      '.wwwwwwwwww.',
      '.ww.wwww.ww.',
      '.g...gg...g.',
    ],
  },
  {
    id: 'block',
    name: 'Block from a blockchain',
    lines: ["I'd tell you about work, but I'm a private chain"],
    pixels: [
      '.....ww.....',
      '...wwvvww...',
      '.wwvvvvvvww.',
      '.vvwwvvwwdd.',
      '.vvvvwwdddd.',
      '.vkvkvddddd.',
      '.vkvkvddddd.',
      '.vvvvvddddd.',
      '.vvkvvddddd.',
      '...vvvddd...',
      '.....vd.....',
    ],
  },
  {
    id: 'camera',
    name: 'Camera',
    lines: ['Say queijo!', '24M views and nobody tagged me'],
    pixels: [
      '...gggg.....',
      '.sssssssss..',
      'bbbbbbbbbbbb',
      'gggggggggogg',
      'ggggkkkkgggg',
      'bbbknnnnkbbb',
      'bbbknwcnkbbb',
      'bbbknccnkbbb',
      'bbbknnnnkbbb',
      'ggggkkkkgggg',
    ],
  },
  {
    id: 'skateboard',
    name: 'Skateboard',
    lines: ['I only fall in production'],
    pixels: [
      'oo........oo',
      '.oo......oo.',
      '..oooooooo..',
      '..aaaaaaaa..',
      '..ss....ss..',
      '.wwww..wwww.',
      '.wkkw..wkkw.',
      '.wwww..wwww.',
    ],
  },
  {
    id: 'plane',
    name: 'Plane',
    lines: ['Japan is still in the backlog'],
    pixels: [
      'ww..........',
      'wnw...ww....',
      'wnnw...ww...',
      'wwwwwwwwwww.',
      'wwncwcwcwwkw',
      '.wwwwwwwwwww',
      '...gggwwwg..',
      '....ggg.....',
      '...ggg......',
      '..gg........',
    ],
  },
  {
    id: 'cassette',
    name: 'Cassette tape',
    lines: ['Side B is also Don Toliver'],
    pixels: [
      'oooooooooooo',
      'owwwwwwwwwwo',
      'owsssssssswo',
      'owwwwwwwwwwo',
      'oakkaaaakkao',
      'okwkkaakwkko',
      'oakkaaaakkao',
      'oooooooooooo',
      'oogkggggkgoo',
    ],
  },
  {
    id: 'dragon',
    name: 'Dragon',
    lines: ["I'm not sad, I'm just blue. It's a Porto thing"],
    pixels: [
      '..c......c..',
      '..cn....nc..',
      '..nnnnnnnn..',
      '.nnwknnwknn.',
      '.nnkknnkknn.',
      '.nnnnnnnnnn.',
      '.nwnnnnnnwn.',
      '..nnkkkknn..',
      'a..nnnnnn..a',
      'aannwwwwnnaa',
      '.annwwwwnna.',
      '...nn..nn...',
    ],
  },
];
