/**
 * Markdown for agents: a request for a page that asks for text/markdown (its Accept header)
 * gets the page's Markdown copy; everything else gets the page as it is.
 *
 * The site is static on GitHub Pages, which answers every request the same way, so this
 * worker stands in front of the pages (the routes in wrangler.toml) and does the choosing.
 * The copies are made by the build (scripts/markdown-copies.mjs): index.md beside each
 * index.html. A page without one, or any failure here, gets the HTML.
 *
 * Every page it answers also carries Link headers (RFC 8288) that point agents to what they
 * can read instead: the page's Markdown copy (alternate, and describedby: it describes the
 * page) and the sitemap, which lists every page.
 */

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

const SITEMAP = '</sitemap-index.xml>; rel="sitemap"; type="application/xml"';

/** The Link header for a page whose Markdown copy is at copy */
function links(copy) {
  return [`<${copy}>; rel="alternate"; type="text/markdown"`, `<${copy}>; rel="describedby"; type="text/markdown"`, SITEMAP].join(', ');
}

/** A page as GitHub Pages sent it, with Vary: Accept added (the answer depends on it) and,
    when it is found, the Link header */
function marked(response, copy) {
  const page = new Response(response.body, response);
  // (Accept itself: Accept-Encoding, which GitHub Pages sends, is another header)
  const vary = page.headers.get('vary');
  const listed = (vary ?? '').split(',').some((name) => name.trim().toLowerCase() === 'accept');
  if (!listed) page.headers.set('vary', vary ? `${vary}, Accept` : 'Accept');
  if (response.ok) page.headers.append('link', links(copy));
  return page;
}

export default {
  async fetch(request, _env, ctx) {
    // Should anything here fail, the request goes on to the site as if there were no worker
    ctx.passThroughOnException();

    const url = new URL(request.url);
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
      link: [`<${url.pathname}>; rel="alternate"; type="text/html"`, SITEMAP].join(', '),
    });
    for (const name of ['cache-control', 'expires', 'last-modified']) {
      const value = copy.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(request.method === 'HEAD' ? null : markdown, { headers });
  },
};
