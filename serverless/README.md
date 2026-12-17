# Serverless Workers

Cloudflare Workers that power the dynamic features of the site.

## Workers

| Worker | Description |
| ------ | ----------- |
| [spotify](./spotify/) | Fetches currently playing track from Spotify |
| [visitors](./visitors/) | Counts visits and remembers where the last visitor came from (the homepage's top row) |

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

To stop counting your own visits, open the site once in each of your browsers with `?me`:
the homepage then says "not counting you". `?me=off` counts that browser again. The dev
server never counts; to try the counter locally, run the worker with `wrangler dev
--local` and start the site with `PUBLIC_VISITORS_URL=http://localhost:8787 pnpm dev`.

## Local Development

```bash
cd serverless/<worker>
wrangler dev
```

This starts a local server with hot reloading.

