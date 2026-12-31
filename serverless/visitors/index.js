/**
 * Visitors Worker
 *
 * A tiny visit counter for the homepage's top row: "Last visitor from Lisbon, Portugal ·
 * 4,812 visits" (the site's side: src/lib/visits.ts).
 *
 *   POST /hit  counts a visit; answers with the new count and where the visit BEFORE this
 *              one came from (so you see the last visitor, not yourself)
 *   GET  /     reads the count and the last visitor's place without counting
 *
 * And who is on the site right now, people and bots apart (live.js; the site's side:
 * src/lib/live.ts):
 *
 *   GET  /live       everyone
 *   POST /live/here  a person's page says it's open; answers with everyone else
 *   POST /live/gone  it closed
 *
 * The bots on that list are told by the site's edge worker, straight to the Live object:
 * there is no public way to add one.
 *
 * For the counter, the place comes from Cloudflare's own geolocation of the request (request.cf): city and
 * country only. No IP address, cookie or history is kept: one place at a time, replaced by
 * the next visitor, and the total. The site decides when a visit counts (once per browser
 * session, never for the owner's own browser); requests from obvious bots are only read.
 */

export { Live } from './live.js';

// Crawlers, link previews and headless browsers don't count (most never run the script)
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor/i;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? '';
    const allowed = (env.ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);
    const ok = allowed.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin);
    const cors = ok
      ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', Vary: 'Origin' }
      : {};

    if (request.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: cors });
    // Only the site's own pages may count (an Origin header is easy to fake, but this keeps
    // other sites from embedding it)
    if (!ok) return new Response('forbidden', { status: 403 });

    const url = new URL(request.url);
    if (url.pathname === '/live' || url.pathname.startsWith('/live/')) {
      const answer = await liveAnswer(request, url, env);
      return new Response(answer.body, {
        status: answer.status,
        headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      });
    }

    const counter = env.COUNTER.get(env.COUNTER.idFromName('site'));
    const counting = request.method === 'POST' && url.pathname === '/hit' && !BOT.test(request.headers.get('User-Agent') ?? '');

    let answer;
    if (counting) {
      const place = { city: request.cf?.city ?? null, country: request.cf?.country ?? null };
      answer = await counter.fetch('https://counter/hit', { method: 'POST', body: JSON.stringify(place) });
    } else if (url.pathname === '/' || url.pathname === '/hit') {
      answer = await counter.fetch('https://counter/');
    } else {
      return new Response('not found', { status: 404, headers: cors });
    }

    return new Response(answer.body, {
      status: answer.status,
      headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  },
};

/** The live list: read, or told that a person is here or gone. With it, the asker's own place,
    for the face that shows them themselves */
async function liveAnswer(request, url, env) {
  const place = { city: request.cf?.city ?? null, country: request.cf?.country ?? null };
  const withPlace = async (list) => Response.json({ ...(await list.json()), place });
  const live = env.LIVE.get(env.LIVE.idFromName('site'));
  // (a bot that runs scripts is on the list already, told by the edge)
  const here = url.pathname === '/live/here' && !BOT.test(request.headers.get('User-Agent') ?? '');
  if (request.method !== 'POST' || !(here || url.pathname === '/live/gone')) return withPlace(await live.fetch('https://live/'));
  const text = await request.text();
  if (text.length > 1000) return new Response('{}', { status: 413 });
  let said;
  try {
    said = JSON.parse(text);
  } catch {
    return new Response('{}', { status: 400 });
  }
  return withPlace(
    await live.fetch(`https://live${url.pathname.slice('/live'.length)}`, { method: 'POST', body: JSON.stringify({ ...said, ...place }) })
  );
}

/** The count and the last visitor's place, kept in one place so visits never race */
export class VisitorCounter {
  constructor(ctx) {
    this.ctx = ctx;
    this.storage = ctx.storage;
  }

  async fetch(request) {
    const counting = new URL(request.url).pathname === '/hit';
    // Read the request before touching storage: waiting on anything but storage lets other
    // visits in between, and they'd read the same count and overwrite each other
    const place = counting ? await request.json().catch(() => ({})) : null;

    // Each visit reads and writes as one step, the next waiting for it to finish
    const result = await this.ctx.blockConcurrencyWhile(async () => {
      const count = (await this.storage.get('count')) ?? 0;
      const last = (await this.storage.get('last')) ?? null;
      if (!counting) return { count, last };

      // A visit with no known place still counts; the last known place stays until a new one
      const next = { count: count + 1, last: place.country ? { city: place.city, country: place.country } : last };
      await this.storage.put(next);
      // This visitor gets the place of the one before them
      return { count: next.count, last };
    });

    return Response.json(result);
  }
}
