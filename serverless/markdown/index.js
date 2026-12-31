/**
 * The site's edge: what GitHub Pages cannot do for a static site, done in front of its pages
 * (the routes in wrangler.toml).
 *
 * - Markdown for agents: a request for a page that asks for text/markdown (its Accept header)
 *   gets the page's Markdown copy; everything else gets the page as it is. The copies are
 *   made by the build (scripts/markdown-copies.mjs): index.md beside each index.html. A page
 *   without one gets the HTML.
 * - Link headers (RFC 8288) that point agents to what they can read instead: the page's
 *   Markdown copy (alternate), the site's index for agents (/llms.txt, describedby) and the
 *   sitemap.
 * - The old addresses (src/data/redirects.mjs) answered with a real 301, where GitHub Pages
 *   can only serve a page that forwards the browser.
 * - Security headers on every page: a content security policy and its friends.
 * - The bots and agents that ask for a page (bots.js), told to the live list of who is on the
 *   site (serverless/visitors/live.js). People tell it themselves, from the page.
 *
 * Any failure here sends the request on to the site as if there were no worker.
 */
import { redirects } from '../../src/data/redirects.mjs';
import { botOf } from './bots.js';

/**
 * What a page may load and do. Its own files, plus: the APIs the homepage reads (the weather,
 * Seen, and the Spotify and visit-count workers), Cloudflare's analytics (added by Cloudflare),
 * and pictures from anywhere over https (film, game and album covers come from the APIs'
 * own image hosts, which can change). Inline scripts and styles are allowed: Astro writes a
 * few small scripts into the page, the layout sets positions in style attributes, and the site
 * shows nothing written by visitors.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self'",
  "media-src 'self'",
  'connect-src ' +
    [
      "'self'",
      'https://api.open-meteo.com',
      'https://api.seen.diogopalhais.xyz',
      'https://spotify-now-playing.palhais-diogo.workers.dev',
      'https://visitors.palhais-diogo.workers.dev',
      'https://cloudflareinsights.com',
    ].join(' '),
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

const SECURITY = {
  'content-security-policy': CSP,
  // (for browsers that predate frame-ancestors)
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  // Nothing on the site uses these, so no page (or anything it loads) may
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=(), bluetooth=(), midi=(), browsing-topics=()',
};

/** True when the Accept header lists text/markdown, and not with q=0 */
function wantsMarkdown(accept) {
  return (accept ?? '').split(',').some((part) => {
    const [type, ...params] = part.split(';').map((piece) => piece.trim().toLowerCase());
    if (type !== 'text/markdown') return false;
    const q = params.find((param) => param.startsWith('q='));
    return !q || Number(q.slice(2)) > 0;
  });
}

/** Where a page's copy is: /work/ and /work give /work/index.md; a file (/og-image.png) none */
function copyOf(pathname) {
  if (pathname.endsWith('/')) return `${pathname}index.md`;
  if (pathname.endsWith('.html')) return pathname.replace(/\.html$/, '.md');
  if (/\.[a-z0-9]+$/i.test(pathname)) return null;
  return `${pathname}/index.md`;
}

/** Where an old address leads: /whoami, /whoami/ and /whoami/index.html alike */
function redirectOf(pathname) {
  const key = pathname.replace(/\/index\.html$/, '').replace(/\/$/, '');
  return Object.hasOwn(redirects, key) ? redirects[key] : null;
}

const SITEMAP = '</sitemap-index.xml>; rel="sitemap"; type="application/xml"';
const LLMS = '</llms.txt>; rel="describedby"; type="text/markdown"';

/** The Link header for a page whose Markdown copy is at copy */
function links(copy) {
  return [`<${copy}>; rel="alternate"; type="text/markdown"`, LLMS, SITEMAP].join(', ');
}

function secure(headers) {
  for (const [name, value] of Object.entries(SECURITY)) headers.set(name, value);
}

/** A page as GitHub Pages sent it, with the security headers, Vary: Accept (the answer
    depends on it) and, when it is found, the Link header */
function marked(response, copy) {
  const page = new Response(response.body, response);
  // (Accept itself: Accept-Encoding, which GitHub Pages sends, is another header)
  const vary = page.headers.get('vary');
  const listed = (vary ?? '').split(',').some((name) => name.trim().toLowerCase() === 'accept');
  if (!listed) page.headers.set('vary', vary ? `${vary}, Accept` : 'Accept');
  if (response.ok) page.headers.append('link', links(copy));
  secure(page.headers);
  return page;
}

/** Puts a bot that got a page on the live list. Never in the way of the page itself */
async function tellLive(request, url, response, env) {
  try {
    if (!env.LIVE || request.method !== 'GET' || ![200, 304].includes(response.status)) return;
    const bot = botOf(request.headers);
    if (!bot) return;
    const live = env.LIVE.get(env.LIVE.idFromName('site'));
    const place = { city: request.cf?.city ?? null, country: request.cf?.country ?? null };
    await live.fetch('https://live/bot', { method: 'POST', body: JSON.stringify({ ...bot, page: url.pathname.slice(0, 80), ...place }) });
  } catch {}
}

export default {
  async fetch(request, env, ctx) {
    ctx.passThroughOnException();
    const response = await answer(request);
    ctx.waitUntil(tellLive(request, new URL(request.url), response, env));
    return response;
  },
};

async function answer(request) {
  const url = new URL(request.url);
  const target = redirectOf(url.pathname);
  if (target !== null) {
    const headers = new Headers({ location: new URL(target, url).toString(), 'x-redirect-by': 'diogopalhais.xyz edge worker' });
    secure(headers);
    return new Response(null, { status: 301, headers });
  }

  const path = copyOf(url.pathname);
  const read = request.method === 'GET' || request.method === 'HEAD';
  if (!read || !path || !wantsMarkdown(request.headers.get('accept'))) {
    const page = await fetch(request);
    const html = (page.headers.get('content-type') ?? '').startsWith('text/html');
    return html && path ? marked(page, path) : page;
  }

  // (A request to this site from here goes to GitHub Pages, not through this worker again)
  const copy = await fetch(new URL(path, url), { method: 'GET' });
  if (!copy.ok) return marked(await fetch(request), path);

  const markdown = await copy.text();
  const headers = new Headers({
    'content-type': 'text/markdown; charset=utf-8',
    vary: 'Accept',
    // A rough count (about four characters a token), for an agent deciding what to read
    'x-markdown-tokens': String(Math.ceil(markdown.length / 4)),
    // (the copy's other form is the page itself)
    link: [`<${url.pathname}>; rel="alternate"; type="text/html"`, LLMS, SITEMAP].join(', '),
  });
  for (const name of ['cache-control', 'expires', 'last-modified']) {
    const value = copy.headers.get(name);
    if (value) headers.set(name, value);
  }
  secure(headers);
  return new Response(request.method === 'HEAD' ? null : markdown, { headers });
}
