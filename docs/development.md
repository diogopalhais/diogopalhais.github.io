# Development

How the site is put together, for working on it. To install and run it, see the [README](../README.md).

## Pages

| Route          | What it is                                                                 |
| -------------- | -------------------------------------------------------------------------- |
| `/`            | The intro, what I'm listening to, and the scrapbook (`/#scrapbook/<page>`) |
| `/work`        | Where I work, and the projects                                             |
| `/work/<slug>` | One project                                                                |
| `/colophon`    | How the site is built, and credits                                         |
| `/sandbox`     | Pieces of the site to take, each with a prompt for a coding agent          |
| `/v1`          | The first version of the site, frozen                                      |
| `/404`         | Not found: a big handwritten 404 and the way home                          |

`/now`, `/stuff`, `/projects`, `/whoami`, `/uses` and `/watching` redirect to their new places (`astro.config.mjs`).

## Where things are

```text
src/
  pages/            routes (index, work, colophon, sandbox, 404; dev/ holds dev-only tools)
  layouts/          BaseLayout: the sky, the top bar, the page
  components/       Astro and React components
    scrapbook/      the book, its items, and its editor (dev only)
  content/pages/    colophon.mdx
  data/             the site's content as TypeScript (see below)
  assets/
    scrapbook/      the scrapbook's source pictures, stickers in stickers/ (not deployed)
    photos/         the work pages' photos
    posters/        the project posters' screenshots
    mockups/        blank device photos
  styles/           global.css: tokens and shared styles
  lib/              helpers
public/
  images/           pictures the pages load (scrapbook/ holds the book's small copies)
  v1/               the first site, frozen (made by scripts/snapshot-v1.mjs; don't edit)
scripts/            picture renderers, the scrapbook editor's save, the Spotify setup
serverless/         Cloudflare Workers (Spotify now playing, the visit counter, the site's edge)
docs/
  style-guide.md    the design rules
  ideas.md          features to build later
```

## The scrapbook

Its content is one file, `src/data/scrapbook.ts`: chapters, spreads, and the things on each page (text, notes, labels, tape, doodles, pictures, stickers, logos), each placed by `x`, `y`, width `w` and `tilt`, in percent of the page's width. Things are placed by hand, a little off, never in a grid.

### Edit it in the browser

1. Run `pnpm dev` and open the scrapbook on the homepage.
2. Click **edit** under the book.
3. Click a thing to pick it. Drag it to move it, drag its corner to resize it, and drag the handle above it to tilt it. Drag a picture's label to move only the label.
4. The panel shows the picked thing's numbers, words, font size and colour. It can copy, layer and delete the thing, and add text, notes, labels, tape and doodles.
5. Double-click words to change them. The buttons over the field highlight, thicken, underline, cross out, ring or link what's selected; they write marks into the words (`**highlighted**`, `!!heavier!!`, `__underlined__`, `~~crossed out~~`, `((ringed))`, `[words](/work/)`). The font, the side to line up on, the line space and the highlighter's colour are for the whole thing. Words that flow under a page's title can be changed, but not moved.
6. **link, for the whole thing** makes a picture, a text or a sticker go somewhere: a web address, an email, or a page here (`/work/`, `#scrapbook/media`).
7. **picture…** opens the library: the pictures already in the book, the images not used yet, the logos, and **Upload**. An upload is compressed (WebP, 1,600 px at most, no camera or location data), kept as `src/assets/scrapbook/<name>.webp`, and the original is not saved.
8. **Save** (⌘S) writes the changes into `scrapbook.ts`, changing only those lines, and makes the small copy of any new picture.

Keys in the words: ⌘B heavier, ⌘U underline, ⌘K link, ⇧⌘H highlight, ⇧⌘X cross out, ⇧⌘O ring.

Keys: arrows nudge (Shift: 5), Delete removes, Esc deselects, ⌘Z undoes, ⌘D copies, `]` and `[` bring forward and send back.

The editor exists only under `pnpm dev`; none of it ships. It's in `src/components/scrapbook/ScrapbookEditor.jsx`, and its save is in `scripts/scrapbook-editor/save.mjs`.

### Pictures

- **Sources:** each picture's `src` is its source file: `src/assets/scrapbook/...`, or under `public/` when it starts with `/`. A sticker (`sticker('palm', …)`) is `src/assets/scrapbook/stickers/palm.png`.
- **Small copies:** the book shows small copies in `public/images/scrapbook/<id>.webp`, 640 px wide, with their sizes in `src/data/scrapbook-images.json`. The editor makes them when it saves.
- **Making them all again:** after editing `scrapbook.ts` by hand, run `node scripts/render-scrapbook.mjs`. If a source file is missing, it stops and names the file, and the existing copies stay as they are.

## Other content

| File                                | What it holds                                             |
| ----------------------------------- | --------------------------------------------------------- |
| `src/data/projects.ts`              | The projects on `/work`                                   |
| `src/data/photographs.ts`           | The work pages' device photos                             |
| `src/data/posters.ts`               | The project posters                                       |
| `src/data/brands.ts`                | Brand logos, shown next to their names and as stickers    |
| `src/data/sandbox.ts`               | The sandbox's pieces and their prompts                    |
| `src/data/sky-themes.ts`            | The six sky themes                                        |
| `src/data/crates.ts`, `sections.ts` | The sandbox's crate, and the sections' colours and crates |
| `src/content/pages/colophon.mdx`    | The colophon                                              |

## Pictures made by scripts

These are made once and saved; the pages only show the results. Each script's header explains its options.

| Script                              | Makes                                                              |
| ----------------------------------- | ------------------------------------------------------------------ |
| `scripts/render-scrapbook.mjs`      | The scrapbook's small copies                                       |
| `scripts/render-sky.mjs`            | The clouds, for each sky theme                                     |
| `scripts/render-crates.mjs`         | The crates (with `pnpm dev` running)                               |
| `scripts/render-posters.mjs`        | The project posters (with `pnpm dev` running)                      |
| `scripts/render-og.mjs`             | The share picture, `public/og-image.png` (with `pnpm dev` running) |
| `scripts/render-textures.mjs`       | The paper texture                                                  |
| `scripts/photograph/photograph.mjs` | The device photos of the projects                                  |
| `scripts/prepare-mockup.mjs`        | A device mockup from a photo                                       |
| `scripts/snapshot-v1.mjs`           | The `/v1/` archive (only if it has to be made again)               |

`scripts/print-grain.mjs` and `scripts/print-crate.mjs` are helpers that the render scripts share. You don't run them on their own.

## What's playing, and the visits

The homepage shows what I'm listening to on Spotify, and how many have visited and where the last visitor came from. Each comes from a Cloudflare Worker; to set them up or redeploy them, see [`serverless/README.md`](../serverless/README.md).

For AI agents, every page also has a Markdown copy: the build writes an `index.md` beside each page (`scripts/markdown-copies.mjs`), and the `markdown` worker serves it to any request that asks for `Accept: text/markdown`. Browsers still get the HTML. The same build writes `/llms.txt`, an index of the pages for agents. The worker also sends the security headers and answers the old addresses (`src/data/redirects.mjs`) with a 301; see [`serverless/README.md`](../serverless/README.md).

The row of faces at the top of every page (`LiveVisitors`) shows who is on the site, you first, then the others, people and bots apart. People tell the `visitors` worker themselves while their tab is showing (`src/lib/live.ts`); bots are seen by the `markdown` worker as they ask for a page (`serverless/markdown/bots.js`).

My own visits aren't counted, and I'm not on that list: open the site once with `?me` in each of my browsers (`?me=off` undoes it). The dev server never counts, and only reads the list when `PUBLIC_VISITORS_URL` points it at a local worker.

## Deployment

Pushing to `master` builds the site with GitHub Actions (`.github/workflows/deploy.yml`) and publishes it to GitHub Pages. `diogopalhais.github.io` redirects to `diogopalhais.xyz`, which is served through Cloudflare.
