import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import rehypeBrands from './src/lib/rehype-brands.ts';
// The scrapbook editor's save, in dev only (scripts/scrapbook-editor/save.mjs)
import { scrapbookEditor } from './scripts/scrapbook-editor/save.mjs';
// A Markdown copy of each page, for AI agents (served by serverless/markdown)
import { markdownCopies } from './scripts/markdown-copies.mjs';

/**
 * The first version of the site is saved as plain files in public/v1/ (scripts/snapshot-v1.mjs).
 * GitHub Pages serves a folder's index.html for /v1/uses/; Astro's dev server does not, so in
 * development this asks for the index.html itself. (Only in dev: the build copies the files.)
 */
const v1Archive = {
  name: 'v1-archive',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const [path, query] = (req.url ?? '').split('?');
      if ((path === '/v1' || path.startsWith('/v1/')) && !/\.\w+$/.test(path)) {
        req.url = `${path.replace(/\/?$/, '/')}index.html${query ? `?${query}` : ''}`;
      }
      next();
    });
  },
};

export default defineConfig({
  // The site's own domain (GitHub Pages at diogopalhais.github.io redirects to it, through
  // Cloudflare): canonical links, the share picture and the sitemap use it
  site: 'https://diogopalhais.xyz',
  base: '/',
  integrations: [mdx(), sitemap(), react(), markdownCopies()],
  redirects: {
    // The now page is gone: what I'm listening to is on the homepage, the rest in the scrapbook
    '/now': '/',
    // The stuff pinboard is gone: its things are in the homepage's scrapbook
    '/stuff': '/#scrapbook',
    // The projects now live on the work crate's page
    '/projects': '/work',
    // Who I am, what I use and what I watch moved into the homepage's scrapbook
    '/watching': '/#scrapbook/media',
    '/whoami': '/#scrapbook/whoami',
    '/uses': '/#scrapbook/hardware',
  },
  vite: {
    plugins: [v1Archive, scrapbookEditor, tailwindcss()],
    // A build keeps its own cache: sharing the dev server's (node_modules/.vite) empties it
    // under a running dev server, whose pages then fail to load packages ("504 Outdated
    // Optimize Dep"), such as the scrapbook editor's react-dom
    ...(process.argv.includes('build') && { cacheDir: 'node_modules/.vite-build' }),
    // Bundle the islands' packages when the dev server starts, rather than on first use:
    // finding one mid-session makes Vite re-bundle and break the islands already loaded
    optimizeDeps: {
      include: ['react', 'react-dom', 'react/jsx-runtime', 'react-dom/client', 'simple-icons'],
    },
    // One React for every island and package: two copies break hooks ("reading 'useRef'")
    resolve: {
      dedupe: ['react', 'react-dom'],
    },
  },
  markdown: {
    // Logos in front of brand and tool names in the content (see src/data/brands.ts)
    rehypePlugins: [rehypeBrands],
    shikiConfig: {
      theme: 'github-dark',
      wrap: true,
    },
  },
});
