/**
 * Saves the first version of the site (git commit 94a229d, master before v2) as plain files
 * under public/v1/, so it stays online at /v1/ with every page and link of its own, whatever
 * the current site changes. Run once; the files it writes are the archive.
 *
 *   git worktree add --detach /tmp/v1src 94a229d
 *   (in /tmp/v1src: set base: '/v1/' in astro.config.mjs, pnpm install, then
 *    pnpm exec astro build --outDir /tmp/v1dist)
 *   node scripts/snapshot-v1.mjs /tmp/v1dist
 *
 * The old site wrote some paths from the root (/images/…, /favicon.svg, /colophon/), which
 * Astro's base does not change: this puts /v1 in front of them. Its sitemap is left out, so
 * search engines index the current site only.
 */
import { cpSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const from = process.argv[2];
const to = 'public/v1';
if (!from) throw new Error('usage: node scripts/snapshot-v1.mjs <built v1 folder>');

rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true, filter: (path) => !/sitemap-[\w-]+\.xml$/.test(path) });

const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? walk(path) : [path];
});
for (const file of walk(to).filter((path) => path.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8')
    // The sitemap link points at the current site's
    .replace(/<link rel="sitemap"[^>]*>/g, '')
    // A path from the root that isn't already in /v1/ (nor //host): into /v1/
    .replace(/(=")\/(?!v1\/|\/)/g, '$1/v1/')
    // A link the old uses page wrote without its https:// (it led to /uses/spotify.com)
    .replace('href="spotify.com"', 'href="https://spotify.com"');
  writeFileSync(file, html);
}
console.log('saved', walk(to).length, 'files to', to);
