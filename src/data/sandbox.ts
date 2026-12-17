/**
 * The sandbox's pieces (pages/sandbox.astro): parts of this site, each shown once as it is,
 * with a few words about it and a prompt a visitor copies and gives to their coding agent to
 * build their own. Each slug has its example in pages/sandbox.astro.
 */
export interface Experiment {
  /** Its anchor on the page, and which example it shows */
  slug: string;
  title: string;
  /** A few words about it, over the example */
  text: string;
  /** What the copy button puts on the clipboard: a brief for a coding agent */
  prompt: string;
}

export const experiments: Experiment[] = [
  {
    slug: 'crate',
    title: 'the crate',
    text: 'The storage crates on my homepage. Each one is a link to a part of the site, with a hand-written sticker that says what is inside. Point at it and it rocks on its base.',
    prompt: `Build a storage crate component for my website: a plastic crate seen from the front, with a paper sticker on it that names a part of the site. The whole crate is a link to that part.

The crate
- A stackable plastic storage crate: slanted slots in its walls, a hand hole in each end, a thick rim along the top and a moulded band round the base. Matte plastic, a little worn and faded in patches, so no two crates look the same.
- Model it once in 3D (for example with Three.js), light it softly from the top left, and save it as a transparent image, one per colour. The page shows only the images: no WebGL on the page.
- Proportions: about 4 wide, 2.6 deep and 1.9 tall. Seen from the front and a little above.
- Crates can stand in stacks of two or three. Shift each crate a few pixels to one side, so a stack never lines up perfectly.

The sticker
- Two blocks of cream paper (#eee6d2), each only as wide as its words: the name in a marker font (Permanent Marker, lowercase), and under it a short note in a handwriting font (Reenie Beanie). The name's block starts a little to the right of the note's, so the two step like a stack.
- Stuck on at a slight angle, between -4 and 4 degrees, with one soft shadow round both blocks so they read as one label.
- It sits on the crate's front panel; take its position as a percentage of the crate.

Behaviour
- On hover the top crate rises 2px and rocks on its base for half a second: -0.4 degrees, 0.4 degrees, then level. Crates lower in a stack rock half as much and only get a little brighter.
- It presses in a little when clicked, and shows a clear focus ring for keyboard users.
- If my site uses view transitions, give the sticker a view-transition name, so it moves across to become the title of the page it links to.
- With prefers-reduced-motion, no rocking.

Make it a reusable component that takes the name, the note, the colour, the link, the tilt and the sticker's position. Use my site's existing framework and styles.`,
  },
  {
    slug: 'scrapbook',
    title: 'the scrapbook',
    text: 'The notebook on my homepage that holds everything on this site, here with blank pages so you see just the book. Click a page to turn it, drag its corner, or swipe on a phone.',
    prompt: `Build a scrapbook component for my website: a notebook whose pages turn in 3D, with things stuck on its pages by hand. The content comes from a data file, so I can add pages without touching the component.

The book
- A notebook with rounded corners and dotted paper, a cloth cover in a colour I choose, and a label on the cover: a name in a marker font (Permanent Marker) and a short note under it in a handwriting font (Reenie Beanie), each on its own block of cream paper.
- Pages are 0.7 as wide as they are tall. The book is a stack of leaves, each a sheet with a page on each face, turning round the spine with CSS 3D transforms (no WebGL). The leaves lie on top of each other, so the closed book has a real thickness that shows at its edges.
- Chapters, each one spread or more. A chapter's first page is covered by a sheet of coloured card, cut a little crooked and taped down, and it has an index tab sticking out of the book's edge in the same colour; clicking a tab turns to that chapter.
- Each spread has a handwritten title and a line under it on its left page. The right page can have its own.

Things to stick in
- Every thing has a place in percent of the page's width (x, y and width; a page is 100 wide and 143 tall), a tilt of a few degrees and which page it's on. Later things lie on top of earlier ones. Make the kinds: words (with highlighted, underlined and heavier-ink parts), masking tape, a ticket with a barcode stub, a till receipt, a strip of label, a sticky note with a list, pen doodles (a star, an arrow, a squiggle), a patch of marker, and pictures stuck in as a print with a white border, a cut-out, a flat sticker or a rubber-stamp print.
- Everything casts a thin, soft shadow from the top left, except tape and ink. Seed any randomness by the thing's id, so a page looks the same on every visit. Place things so they look stuck in by hand: varied tilts, sizes and overlaps, never a tidy grid.
- Load each picture only when its page is near, and give each one its size before it loads.

Turning
- Click a page, swipe, drag a corner, use the arrow keys (only while the book has focus) or the words under the book (back, next, close) to turn. A jump of several pages turns the leaves one after another, a little apart.
- On a phone the book shows one page at a time: the view slides from the left page to the right one, then the leaf turns.
- Pinch or Ctrl and scroll zooms in. Tell screen readers which pages are open. With prefers-reduced-motion, pages change without turning.

Make it a reusable component that takes the book's data, with a small example book of two chapters. Use my site's existing framework and styles.`,
  },
  {
    slug: 'poster',
    title: 'the poster maker',
    text: 'The posters on my work page: a project’s screen in a phone or a laptop, both drawn in code, on a wall in the project’s colour. Point at it and the device leans towards you.',
    prompt: `Build a poster component that shows one of my projects: its screenshot in a phone or a laptop, on a wall of colour, with the project's name, a short eyebrow over it and a line about it.

The devices
- Draw both devices in HTML and CSS only, no device images. The phone: a modern iPhone, rounded corners, a dynamic island, a body colour I choose, and a side made of thin stacked layers so it has depth when it leans. The laptop: a MacBook, its lid with a thin black bezel and its base seen from the front.
- My screenshot fills the device's screen (object-fit: cover). Show the phone, the laptop or both side by side.

The poster
- Designed at 1080 by 1350 (4:5). Make every size a multiple of one unit (the poster's width divided by 1080, with a container query), so the poster scales to any width and stays sharp.
- A flat background colour and an ink colour for the words, both mine to set. The name is large and bold, and gets smaller as it gets longer.
- Three looks: flat (the device straight on), tilted (the device turned a little in 3D), and studio (the phone standing on the floor, leaning on the wall, with soft shadows, like a product photo, its details on a label down the side).

Behaviour
- The background, the device and its shadow are separate layers. While the pointer is over the poster, the background drifts away from it, and the device drifts towards it, leans a few degrees and lifts off the wall, its shadow growing. Pass the pointer's place as two CSS variables from -1 to 1, at most once a frame, and let CSS transitions ease each step. Everything eases back when the pointer leaves.
- Mouse and pen only, and nothing moves with prefers-reduced-motion.

Make it a reusable component that takes the name, eyebrow, line, colours, device, look and screenshots. Add a page or a script that saves a poster as a 1080 by 1350 image. Use my site's existing framework and styles.`,
  },
  {
    slug: 'lighthouse',
    title: 'the lighthouse',
    text: 'A tiny pixel lighthouse that stood in the clouds on my homepage. Its beam sweeps out to one side, then the other, and the lamp flashes as it turns to face you. Click it.',
    prompt: `Build a small pixel-art lighthouse for my website, as an easter egg: it stands behind a bank of clouds in the page's background, its lamp and top above them, and its beam sweeps across the sky.

The lighthouse
- An SVG on an 11 by 36 grid, drawn with rects and shape-rendering="crispEdges" so the pixels stay sharp. Each entry is x, y, width, height and its part:
  [5,0,1,1,dark] [4,1,3,1,dark] [3,2,5,1,dark] [3,3,5,3,dark] [4,3,3,3,lamp] [2,6,7,1,dark]
  [3,7,5,4,cream] [3,11,5,4,band] [3,15,5,2,cream] [2,17,7,2,cream] [2,19,7,4,band]
  [2,23,7,4,cream] [2,27,7,4,band] [2,31,7,5,cream] [5,8,1,2,dark] [5,24,1,2,dark]
  [7,7,1,10,shade] [8,17,1,19,shade]
- Colours: lamp a warm yellow (#ffe7a3), cream an off-white (#f6ecdf), the bands in my site's accent colour, dark a dark grey-violet, and shade black at 28% for the tower's shadowed side.
- About 16px wide on a phone and 6.5% of the cloud bank's width on larger screens, placed so its foot is hidden behind the clouds (the clouds are a separate layer in front of it).

The beam and the flash
- Two beams start at the lamp, an eighth of the way down the tower: wedges of warm light, narrow at the lamp and wider at the far end, fading out (a linear gradient, rgba(255, 231, 163, 0.5) to transparent, cut to shape with clip-path). One points right, one points left. Up to 260px long, or 40% of the screen's width.
- Each beam grows out from the lamp and back over the first 44% of a 9-second loop: opacity and horizontal scale from 0 to 1 at 22%, and back to 0 at 44%. The left beam runs half a loop behind the right one.
- A soft round glow sits on the lamp at 35% opacity. Between the beams, as the light turns to face you, it flashes: up to full opacity and 1.5 times its size at 47% of the loop, then back by 52%.

Behaviour
- It's a button, with a larger invisible hit area round the small lamp. When it's clicked the glow flares to 2.2 times its size and fades back over 1.2 seconds. Use the click to open something hidden, if I want one.
- Give it an accessible name and a clear focus ring.
- With prefers-reduced-motion, no beams and no flashing: the lighthouse just stands there.

Make it a reusable component that takes its colours and what the click does. Use my site's existing framework and styles.`,
  },
];
