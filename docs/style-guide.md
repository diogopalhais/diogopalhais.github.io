# Style guide

The base for the design of the site. It started from the rules of the homepage of
[manikrana.dev](https://www.manikrana.dev/) (measured in a browser on 25 Nov 2026, at 1440px
and 390px wide). The tokens and shared blocks are in `global.css`. Since then the site has
moved on in places (Allo in place of Inter, 18px text, felt-tip section headings, the night
sky behind every page, arrows after links), and this guide says what it uses now. The last
design (v2) is on the `v2-styled-snapshot` branch.

In one line: **one narrow reading column, 18px text on a 29px line, two weights for text
and a rounded bold for titles, a felt-tip heading with a hairline after it for each section,
rows that light up on hover, and motion that is short and quiet.**

## 1. Fonts

| Role | Font | Notes |
| --- | --- | --- |
| Text | Allo (self-hosted, `public/fonts/allo`) | Turn on `font-feature-settings: "ss01"` (single-storey a) |
| Titles (my name, a page's name) | Allo Round, bold | One instance cut from Allo's variable font (wght 700, ROND 100) |
| Numbers, dates, labels | Allo | With `tabular-nums` for dates and counts. No monospace web font |
| Code | The system's monospace (`ui-monospace`) | Code blocks and inline code only; nothing is downloaded for it |
| Section headings, crate labels | Permanent Marker | The felt-tip; `--font-marker` |
| Handwritten notes | Reenie Beanie | The crates' notes; `--font-hand` |
| Condensed capitals | Barlow Condensed | Kept from v2: use it rarely, if at all |

Text uses two weights: **400** for text, **500** for names, titles and links. Titles in
Allo Round are **700**. No light.

## 2. Type scale

Small and flat. The headings are only 2px larger than the text; colour and weight do the
rest.

| Use | Size / line height | Weight | Colour |
| --- | --- | --- | --- |
| Body text (`body`) | 18px / 29px | 400 | foreground; muted in intros |
| Name on the homepage (h1) | 30px / 36px, Allo Round | 700 | foreground |
| Role under the name | 20px / 26px | 500 | muted |
| Section heading (h2) | 22px / 1.25, Permanent Marker | 400 | foreground |
| Note after a heading ("where I work now") | 14px | 400 | muted; wraps under the title when there is no room |
| Count after a heading ("Lab 10+") | 18px | 400 | muted |
| Row title | 16px / 22px | 500 | foreground |
| Row description | 16px / 22px | 400 | muted |
| List row (title, kind, date) | 16px / 26px | 400 | title foreground, the rest muted |
| Small label, badge, tooltip | 12px / 1 | 400 | control foreground |

Line lengths come from the column (644px), not from `max-width` on paragraphs.

## 3. Layout

### Columns

| Column | Width | Used for |
| --- | --- | --- |
| Reading | `max-width: 644px` | Every text section: intro, lists, headings |
| Wide | `max-width: 1024px` | A grid of pictures that breaks out of the reading column (the "Lab" tiles) |

Both are centred, with a 20px margin on each side on small screens:
`width: calc(100% - 40px); margin-inline: auto`.

A wide section keeps its **heading in the reading column**, so every heading on the page
starts on the same left edge. Only the grid under it is wider.

### Vertical rhythm

| Space | Phone (< 641px) | Desktop (≥ 641px) |
| --- | --- | --- |
| Top of the page to the first section | 80px | 96px |
| Between sections (`main` is a grid with this gap) | 72px | 80px |
| Heading to a list of rows | 12px | 12px |
| Heading to a grid or a table | 24px | 24px |
| Between paragraphs | 12px | 12px |
| Avatar block to the intro text | 20px | 20px |
| Last section to the footer | 64px | 104px |

All spacing is on a 4px step (Tailwind's `--spacing: 0.25rem`).

## 4. Blocks

### Intro

- An avatar, **48px, radius 12px**, with a 1px inner outline of white at 10%, then the name
  and the role stacked beside it, 12px apart, 2px between the two lines.
- Two or three short paragraphs. Names in the text are links with the brand's logo in front
  (this site already has `Brand` and `Link` with logos).
- Ways to reach me sit in the last sentence ("You can reach me on x, by email, or on
  GitHub"), not in a separate list.

### Section heading with a rule (the separator)

The only separator on the page. A heading, then a 1px line that fills the rest of the row:

```css
.heading-rule {
  display: flex;
  align-items: center;
  gap: 16px;
}

.heading-rule::after {
  content: '';
  flex: 1;
  min-width: 32px;
  /* the section's hue, faintly: a page shows which crate it came out of */
  border-top: 1px solid color-mix(in oklab, var(--hue) 45%, transparent);
}
```

There are no lines between rows, no boxes round sections and no borders on the page.

### Row link (a list of projects)

- The whole row is one link: a 48px square icon tile (radius 8px, the "plot" colour, a 1px
  inner line of white at 8%), then the title over a description, 16px between them.
- Rows are 12px top and bottom; nothing between rows.
- The row bleeds past the column so its hover fill has room: `margin-inline: -16px;
  padding-inline: 16px` (24px each from 640px up), radius 8px.
- Hover (only on devices that can hover) and keyboard focus fill the row with the card
  colour. Focus adds a 2px ring.

### Table rows (writing, talks)

- Three columns on desktop, `minmax(0, 1fr) auto auto`, 24px apart, set with `subgrid` so
  every row lines up: the title, its kind, its date. Kind and date are muted and aligned
  right.
- Rows are 16px top and bottom on desktop, 12px on phones.
- On phones the title takes the whole first line; the kind and the date go under it,
  joined by a "·".
- The same hover fill and bleed as the row link.
- A small badge can follow a title ("▶ Watch"): 20px high, 12px text, radius 6px, the
  control colour.

### Picture tiles (a grid)

- In the wide column: 1 column, 2 from 640px, 3 from 1024px; 12px gaps.
- Each tile is square (or its own `--aspect`), **radius 24px**, the card colour, and holds
  a live preview of the piece.
- The heading links to the full page and shows a count after it ("Lab 10+").
- On hover a small name pill rises into the bottom-left corner: 24px high, 12px text,
  radius 12px, the popover colour with the raised edge shadow, 12px from the corner. On a
  touch screen, which can't hover, the pill always shows.
- Pressing a tile shrinks it a little (`scale: 0.985`).

### Page title (the sticker)

Every page but the homepage is titled by a sticker, as the crates on the homepage are
labelled: the name in marker on one block, a note in felt-tip on another under it, stuck
on a little crooked (`CrateSticker`). A section's page takes its crate's sticker
(`SectionLid`); a page without a crate (the colophon) and a project's page get one of
their own, with the same look. The real heading is for screen readers; the sticker is
hidden from them.

### Written by hand

Reenie Beanie is for what reads as written on the page, not printed: a crate's note, the
remarks after a tool on /uses ("← built it myself") and a print's caption. Keep it out
of anything you read in sentences, and out of names and headings: its 3 reads as an s.

### Records (whoami)

A job, a degree or an award is an `Entry`: the name and the role on the left, the dates
on the right in tabular figures, then a paragraph about it. On a phone the dates go under
the role. The table-row rules above apply.

### Footer

No links or text: a wide, decorative line drawing (an animated area chart in SVG) across
the bottom, 224px high on phones and 288px on desktop. It is hidden from screen readers.

### Critter

Beside the homepage's scrapbook note, one pixel character at a time (`Critter`; the drawings and
their lines are in `data/critters.ts`): 12 pixels wide, with a dark outline, drawn at 24px.
Every few seconds it ducks and another comes up. Pointed at, tapped or focused, it makes
a joke about me, from what's on the site, in a tooltip: 13px text, the popover colour,
radius 8px.

### Live visitors

A row of 30px round faces, 22px apart, so they overlap (`LiveVisitors`): at the left of the
homepage's top row, at the right end of the top bar elsewhere. You come first, then the other people,
each a critter; then bots, each its maker's logo in its own colour, or the robot critter. Three show, then "+N",
which opens the rest beside them (300ms, 22ms apart); the row scrolls sideways and fades at an end
that has more. Pointed at, a face's picture grows to 1.24 inside its disc (220ms, a small
overshoot) and a card shows under it, its point on the face: 13px text, the popover colour,
radius 8px, a 1px inner edge. A click opens the page they're on; with a finger, the second tap
does. Flags of their countries rise from the row and fade. With less motion, none of it moves.

### Skip link

Fixed in the top-left corner, off screen until focused, then it slides in: foreground
colour background, 12px padding.

## 5. Colour

The page is the night sky (`--sky`, set by the theme a visitor picks), with no accent
colour: links are told apart by weight and an underline, not by hue. The surfaces are the
sky lifted a step with white (or sunk with black), so they take the theme's tint instead
of sitting on it as neutral grey. A page without the sky (v1) falls back to `#0f0f0f`.

| Token | Value | Use |
| --- | --- | --- |
| `--background` | the sky (`#0b0a11` in the default theme) | The page |
| `--card` | the sky with 6% white | Tiles, row hover fill, inputs, code |
| `--popover` | the sky with 9% white | Pills, tooltips |
| `--plot` | the sky with 35% black | Icon tiles |
| `--foreground` | `#ededed` | Names, titles, links |
| `--muted-foreground` | `#bfbfbf` | Body text, descriptions, dates |
| `--control` | white at 11% | Badges |
| `--control-foreground` | `#cccccc` | Text on badges and pills |
| `--separator` | white at 8% | The heading rule, inner edges |
| `--underline` | `#393939` | (spare) |
| `--ring` | white | Focus rings |
| `::selection` | white at 20% | Selected text |

Body text is the **muted** colour; only what you can act on or scan for (names, titles,
links) is the bright foreground.

## 6. Links in text

```css
a.text-link {
  font-weight: 500;
  color: var(--foreground);
  text-decoration: underline 1px;
  text-decoration-color: color-mix(in oklab, var(--muted-foreground) 50%, transparent);
  text-underline-offset: 3px;
  border-radius: 4px; /* for the focus ring */
  transition: text-decoration-color 200ms ease;
}

a.text-link:hover {
  text-decoration-color: var(--muted-foreground);
}

a.text-link:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--ring);
}
```

A logo sits in front of the name, 4px apart, and the logo and the name never wrap apart
(`white-space: nowrap` on the link, and on the punctuation after it). A small mark ends the
link (`LinkEnd.astro`): ↗ when it leaves the site, → when it stays, and a copy icon on an
email link, whose click copies the address.

## 7. Depth

No drop shadows on the page. Depth comes from fills one step lighter than the page and
from 1px inner edges:

- Icon tile: `box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.08)`.
- Raised pill: a 1px soft shadow plus inner edges,
  `0 1px 3px #0000000a, inset 0 1px 0 #ffffff0a, inset 0 0 0 1px #0000000f, inset 0 -1px 0 #0000000f, inset 0 0 0 1px var(--border)`.
- Avatar: `outline: 1px solid rgb(255 255 255 / 0.1); outline-offset: -1px`.

Radii: 4px links, 6px badges, 8px rows and icon tiles, 12px avatar and pills, 24px tiles.

## 8. Motion

Short, quiet and always switched off for `prefers-reduced-motion`.

| What | How | Duration and easing |
| --- | --- | --- |
| Link underline on hover | colour only | 200ms `ease` |
| Row fill on hover | background colour | 200ms `cubic-bezier(0, 0, 0.2, 1)` |
| Tile press | `scale: 0.985` | 150ms ease-out |
| Tile name pill on hover | fades in and rises 4px | 200ms ease-out |
| Heading link hover | a card-coloured fill fades in behind it, 6px wider and 4px taller than the text | 200ms |
| Previews on the first visit | fade in from `blur(4px)` | 500ms ease-out, only on the first load |
| Text reveal (pieces of text, one after another) | fade in, rising 6px | 280ms `cubic-bezier(0.22, 1, 0.36, 1)`, 40ms between items |
| Top of the window while scrolling | a progressive blur (9 layers, up to 2px) and a fade to the page colour, 88px tall, grows in over the first 64px scrolled | follows the scroll |
| Page change (view transitions) | old page out 150ms; new page in 200ms after a 100ms wait | default easing |
| Tile opening into its page | the tile morphs into the page (shared `view-transition-name`); the contents cross-fade | morph 500ms `cubic-bezier(0.075, 0.82, 0.165, 1)`; cross-fade 300ms ease-out, 100ms late; closing is faster (240ms) |
| Scrolling to an anchor | smooth, with 24px clearance at the top (`scroll-padding-top`) | only when motion is allowed |

Nothing moves on its own except the footer drawing and the live previews.

## 9. Applying it to this site

How the current content maps onto these blocks:

| This site | Block |
| --- | --- |
| Name, role, Applied Blockchain, the about text, the Claude certificate | Intro (avatar = the profile photo) |
| GitHub, LinkedIn, X, Instagram, Unsplash, email | The last sentence of the intro |
| The last thing shipped (Convencionados) | A row link at the top of a "Projects" list, or a badge ("New") after its title |
| Work: the poster and mockup cards | Picture tiles in the wide column, "Work 10" as the heading with its count |
| Now: watched, played, listening | Table rows: title, kind, when |
| The sandbox experiments | Table rows, or picture tiles |
| The crates (sections) | Keep as they are, as their own block. The crate-to-page view transition fits the tile-to-page morph above |
| Footer (colophon, v1, updated, visits) | One muted line above the footer drawing |

### Tokens to start `global.css` with

```css
@theme inline {
  --font-sans: 'Allo', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-title: 'Allo Round', 'Allo', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; /* code only */

  --container-reading: 644px;
  --container-wide: 64rem;

  --color-background: #0f0f0f;
  --color-card: color-mix(in oklab, var(--sky, #0f0f0f), white 6%);
  --color-popover: color-mix(in oklab, var(--sky, #0f0f0f), white 9%);
  --color-plot: color-mix(in oklab, var(--sky, #0f0f0f), black 35%);
  --color-foreground: #ededed;
  --color-muted-foreground: #bfbfbf;
  --color-control: rgb(255 255 255 / 0.11);
  --color-control-foreground: #cccccc;
  --color-separator: rgb(255 255 255 / 0.08);

  --radius-card: 24px;
  --ease-out: cubic-bezier(0, 0, 0.2, 1);
  --ease-reveal: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-morph: cubic-bezier(0.075, 0.82, 0.165, 1);
}

body {
  font-size: 18px;
  line-height: 29px;
  font-feature-settings: 'ss01';
  color: var(--color-foreground);
  background: var(--color-background);
}
```
