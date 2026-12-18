# diogopalhais.xyz

<a href="https://github.com/diogopalhais/diogopalhais.github.io/actions/workflows/deploy.yml"><img alt="Deploy status" src="https://shieldcn.dev/github/ci/diogopalhais/diogopalhais.github.io.svg?workflow=deploy.yml&label=deploy&variant=secondary&mode=dark"></a> <a href="./LICENSE"><img alt="License" src="https://shieldcn.dev/github/license/diogopalhais/diogopalhais.github.io.svg?variant=secondary&mode=dark"></a> <a href="https://github.com/diogopalhais/diogopalhais.github.io/commits/master"><img alt="Last commit" src="https://shieldcn.dev/github/last-commit/diogopalhais/diogopalhais.github.io.svg?variant=secondary&mode=dark"></a> <a href="https://astro.build"><img alt="Built with Astro" src="https://shieldcn.dev/badge/Built%20with-Astro.svg?variant=branded&brand=astro&mode=dark"></a>

The source of my personal site, [diogopalhais.xyz](https://diogopalhais.xyz): a night sky with clouds, a short intro, my work, and a scrapbook that holds the rest (who I am, the tools I use, what I watch, play and listen to, Porto, trips and photos). It's built with Astro, React and Tailwind CSS, and published to GitHub Pages.

[![The site's share picture: my name and photo in a night sky, above a bank of clouds](public/og-image.png)](https://diogopalhais.xyz)

## Run it

You need Node 23.6 or later (the scripts read TypeScript directly) and pnpm.

```bash
pnpm install
pnpm dev
```

The site runs at http://localhost:4321. There are no automated tests: before a push, run `pnpm check` for the types and `pnpm build` for the build.

## More

- [Development](docs/development.md): the pages, where things are, the scrapbook and its editor, the content files, and the scripts that make the pictures
- [Workers](serverless/README.md): what's playing on Spotify, the visit counter, and the worker that serves a Markdown copy of each page to AI agents
- [Colophon](https://diogopalhais.xyz/colophon/): the full stack, the fonts and the credits
- [Sandbox](https://diogopalhais.xyz/sandbox/): pieces of the site to take, each with a prompt for a coding agent
- [Style guide](docs/style-guide.md) and [ideas for later](docs/ideas.md)
- [/v1/](https://diogopalhais.xyz/v1/): the first version of the site, kept as it was
- Issues are welcome for bugs, typos and broken links. Report a security problem privately, through the contact in [`security.txt`](https://diogopalhais.xyz/.well-known/security.txt).

## License

- **Code:** MIT. See [`LICENSE`](LICENSE).
- **Content:** [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Content means the words and pictures: the text in `src/data/` and `src/content/`, and the images in `src/assets/` and `public/images/`. If you build your own site from this one, replace my words, photos and scrapbook with your own.
- **Not covered by either:**
  - Brand names, logos and product pictures belong to their owners. They are here only to show what I use and like.
  - The fonts keep their own licenses, which are next to them in `public/fonts/`.
  - Pictures by other people keep the licenses that the [colophon](https://diogopalhais.xyz/colophon/) lists for them.
