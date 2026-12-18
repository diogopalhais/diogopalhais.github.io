# diogopalhais.xyz

[![Deploy to GitHub Pages](https://github.com/diogopalhais/diogopalhais.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/diogopalhais/diogopalhais.github.io/actions/workflows/deploy.yml)

My personal site: a night sky with clouds, a short intro, my work, and a scrapbook that holds the rest (who I am, the tools I use, what I watch, play and listen to, Porto, trips and photos).

[![The site's share picture: my name and photo in a night sky, above a bank of clouds](public/og-image.png)](https://diogopalhais.xyz)

Live at **[diogopalhais.xyz](https://diogopalhais.xyz)**. The first version of the site is kept as it was at [/v1/](https://diogopalhais.xyz/v1/).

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

## Run it

You need Node 23.6 or later (the scripts read TypeScript directly) and pnpm.

```bash
pnpm install
pnpm dev        # http://localhost:4321
```

| Command        | What it does                        |
| -------------- | ----------------------------------- |
| `pnpm dev`     | Starts the dev server               |
| `pnpm build`   | Builds the site into `dist/`        |
| `pnpm preview` | Serves the built site               |
| `pnpm format`  | Formats the code with Prettier      |
| `pnpm check`   | Checks the types with `astro check` |

There are no automated tests. Before a push, run `pnpm check` and `pnpm build`.

## Stack

Astro 4 (static, with view transitions), React 19 for the interactive parts (the scrapbook, what's playing, the glass logo), Tailwind CSS 4 beside plain CSS, MDX, TypeScript, and a Cloudflare Worker for Spotify. The full list, with fonts and credits, is on [/colophon](https://diogopalhais.xyz/colophon/).

## Where things are

```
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
5. **picture…** opens the library: the pictures already in the book, the images not used yet, the logos, and **Upload**. An upload is compressed (WebP, 1,600 px at most, no camera or location data), kept as `src/assets/scrapbook/<name>.webp`, and the original is not saved.
6. **Save** (⌘S) writes the changes into `scrapbook.ts`, changing only those lines, and makes the small copy of any new picture.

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

The homepage shows what I'm listening to on Spotify, and how many have visited and where the last visitor came from. Each comes from a Cloudflare Worker; to set them up or redeploy them, see [`serverless/README.md`](./serverless/README.md).

For AI agents, every page also has a Markdown copy: the build writes an `index.md` beside each page (`scripts/markdown-copies.mjs`), and the `markdown` worker serves it to any request that asks for `Accept: text/markdown`. Browsers still get the HTML. The same build writes `/llms.txt`, an index of the pages for agents. The worker also sends the security headers and answers the old addresses (`src/data/redirects.mjs`) with a 301; see [`serverless/README.md`](./serverless/README.md).

My own visits aren't counted: open the site once with `?me` in each of my browsers (`?me=off` undoes it). The dev server never counts.

## Deployment

Pushing to `master` builds the site with GitHub Actions (`.github/workflows/deploy.yml`) and publishes it to GitHub Pages. `diogopalhais.github.io` redirects to `diogopalhais.xyz`, which is served through Cloudflare.

## Using this code

You can take any of the code under the MIT license. The content has a different license (see below), so if you build your own site from this one, replace my words, photos and scrapbook with your own. The easiest pieces to take are on [/sandbox](https://diogopalhais.xyz/sandbox/), and each comes with a prompt for a coding agent.

## Issues and security

Issues are welcome for bugs, typos and broken links.

Don't report a security problem in a public issue. Use the contact in [`security.txt`](https://diogopalhais.xyz/.well-known/security.txt) instead.

## License

- **Code:** MIT. See [`LICENSE`](./LICENSE).
- **Content:** [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Content means the words and pictures: the text in `src/data/` and `src/content/`, and the images in `src/assets/` and `public/images/`.
- **Not covered by either:**
  - Brand names, logos and product pictures belong to their owners. They are here only to show what I use and like.
  - The fonts keep their own licenses, which are next to them in `public/fonts/`.
  - Pictures by other people keep the licenses that the [colophon](https://diogopalhais.xyz/colophon/) lists for them.
