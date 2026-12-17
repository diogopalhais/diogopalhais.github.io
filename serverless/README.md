# Serverless Workers

Cloudflare Workers that power the dynamic features of the site.

## Workers

| Worker | Description |
| ------ | ----------- |
| [spotify](./spotify/) | Fetches currently playing track from Spotify |
| [visitors](./visitors/) | Counts visits and remembers where the last visitor came from (the line in the clouds) |
| [markdown](./markdown/) | The site's edge, in front of its pages: Markdown copies for AI agents, Link headers, 301s for the old addresses, and the security headers |

## Deployment

Each worker is deployed independently using [Wrangler](https://developers.cloudflare.com/workers/wrangler/).

### Prerequisites

```bash
npm install -g wrangler
wrangler login
```

### Spotify Worker

```bash
cd serverless/spotify

# Deploy
wrangler deploy

# Set secrets
wrangler secret put SPOTIFY_CLIENT_ID
wrangler secret put SPOTIFY_CLIENT_SECRET
wrangler secret put SPOTIFY_REFRESH_TOKEN
```

To get the refresh token, run the setup script from the project root:

```bash
SPOTIFY_CLIENT_ID=xxx SPOTIFY_CLIENT_SECRET=xxx node scripts/setup-spotify.js
```

### Visitors Worker

```bash
cd serverless/visitors

# Deploy (creates the Durable Object that holds the count; no secrets needed)
wrangler deploy
```

It answers at `https://visitors.palhais-diogo.workers.dev`. Every page counts a visit
(once per browser session) and the homepage shows the total and the last visitor's city
(`src/lib/visits.ts`). It keeps only the total and one city and country, replaced by the
next visitor: no IP address, cookie or history. Allowed sites are set in `ALLOWED_ORIGINS`
in `wrangler.toml` (any `http://localhost` port is always allowed).

To stop counting your own visits, open the site once in each of your browsers with `?me`
(it then only reads the count). `?me=off` counts that browser again. The dev
server never counts; to try the counter locally, run the worker with `wrangler dev
--local` and start the site with `PUBLIC_VISITORS_URL=http://localhost:8787 pnpm dev`.

### Markdown Worker (the site's edge)

```bash
cd serverless/markdown

# Deploy (no secrets; its routes on diogopalhais.xyz are in wrangler.toml)
wrangler deploy
```

Cloudflare's own Markdown for Agents needs a paid plan, so this does the same on the free
one. The build writes a Markdown copy beside each page (`scripts/markdown-copies.mjs`:
`/work/seen/index.md` beside `/work/seen/index.html`), and the worker, in front of the
pages, answers a request with `Accept: text/markdown` with that copy (`Content-Type:
text/markdown`, `Vary: Accept` and a rough `x-markdown-tokens`). Everything else, and any
page without a copy, gets the site as it is. It also does what GitHub Pages cannot:

- **Link headers** (RFC 8288) on each page: its Markdown copy (`alternate`), the site's
  index for agents (`/llms.txt`, `describedby`, written by the same build step) and the
  sitemap.
- **301s for the old addresses** (`src/data/redirects.mjs`, which Astro also reads to build
  pages that forward the browser, as a fallback). A new old address needs its route here.
- **Security headers** on every page: a content security policy (what a page may load:
  its own files, the APIs the homepage reads, Cloudflare's analytics, pictures over https),
  `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy`. A new outside service the
  site calls needs its origin added to `connect-src` in `index.js`, or the browser blocks it.

HSTS and `X-Content-Type-Options` come from Cloudflare itself (SSL/TLS, Edge Certificates,
HSTS, with its No-Sniff option), for every response, not only the pages. Only the pages go
through the worker (the routes); a new section of the site needs its route added. To check
it:

```bash
curl -H "Accept: text/markdown" https://diogopalhais.xyz/
curl -sI https://diogopalhais.xyz/ | grep -iE "content-security|link|x-frame"
```

## Local Development

```bash
cd serverless/<worker>
wrangler dev
```

This starts a local server with hot reloading.

