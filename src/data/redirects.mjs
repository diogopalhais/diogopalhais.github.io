/**
 * The site's old addresses and where they lead now. Astro builds a page for each that
 * forwards the browser (astro.config.mjs); the worker in serverless/markdown answers the same
 * addresses with a real 301 first (its routes list them too). Plain JavaScript, so both can
 * import it.
 */
export const redirects = {
  // The now page is gone: what I'm listening to is on the homepage, the rest in the scrapbook
  '/now': '/',
  // The stuff pinboard is gone: its things are in the homepage's scrapbook
  '/stuff': '/#scrapbook',
  // The projects now live on the work page
  '/projects': '/work',
  // Who I am, what I use and what I watch moved into the homepage's scrapbook
  '/watching': '/#scrapbook/media',
  '/whoami': '/#scrapbook/whoami',
  '/uses': '/#scrapbook/hardware',
};
