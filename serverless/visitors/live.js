/**
 * Who is on the site right now: people, told by their own pages, and bots, told by the site's
 * edge (serverless/markdown), which sees every request for a page. The site's side is
 * src/lib/live.ts.
 *
 * A person is one browser that says it's here every few seconds; it drops off the list
 * soon after it stops. People are kept in memory only, never written down. A bot asks for a
 * page and goes, so its last request stays on the list for half an hour.
 *
 * What's kept about each is what's shown: a place (city and country, from Cloudflare), the
 * page, how long ago, and for a person the browser, system and device, the site they came
 * from and how many times they've been (counted in their own browser). No IP address.
 */
const PERSON_MS = 45_000;
const BOT_MS = 30 * 60_000;
const MOST_PEOPLE = 100;
const MOST_BOTS = 20;

const BROWSERS = ['Chrome', 'Safari', 'Firefox', 'Edge', 'Opera', 'Samsung Internet'];
const SYSTEMS = ['macOS', 'Windows', 'Linux', 'Android', 'iOS', 'ChromeOS'];
const DEVICES = ['desktop', 'phone', 'tablet'];

const oneOf = (list, value) => (list.includes(value) ? value : null);

/** The site's own pages only, so nobody can put words of their own on the list */
const pageOf = (value) => (typeof value === 'string' && /^\/(#scrapbook(\/[a-z0-9-]{1,40})?|(work(\/[a-z0-9-]{1,40})?|colophon|sandbox|v1)\/?)?$/.test(value) ? value : null);

/** A host name, without www. */
const hostOf = (value) => (typeof value === 'string' && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(value) && value.length <= 60 ? value.replace(/^www\./, '') : null);

/** What the others see in place of a browser's own id, which would let them speak for it */
async function faceOf(id) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id));
  return [...new Uint8Array(hash).slice(0, 6)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export class Live {
  constructor(ctx) {
    this.storage = ctx.storage;
    this.people = new Map();
  }

  async fetch(request) {
    const { pathname } = new URL(request.url);
    const said = request.method === 'POST' ? await request.json().catch(() => null) : null;
    if (pathname === '/bot') {
      if (said) await this.sawBot(said);
      return new Response(null, { status: 204 });
    }

    const id = typeof said?.id === 'string' && /^[\w-]{16,40}$/.test(said.id) ? said.id : null;
    if (id && pathname === '/gone') this.people.delete(id);
    if (id && pathname === '/here') await this.sawPerson(id, said);
    return Response.json(await this.list(id));
  }

  async sawPerson(id, said) {
    const now = Date.now();
    const before = this.people.get(id);
    this.forget(now);
    if (!before && this.people.size >= MOST_PEOPLE) return;
    const page = pageOf(said.page);
    this.people.set(id, {
      face: before?.face ?? (await faceOf(id)),
      page,
      // When they opened this page
      at: before && before.page === page ? before.at : now,
      seen: now,
      city: said.city ?? null,
      country: said.country ?? null,
      browser: oneOf(BROWSERS, said.browser),
      system: oneOf(SYSTEMS, said.system),
      device: oneOf(DEVICES, said.device),
      from: hostOf(said.from),
      visits: Number.isInteger(said.visits) ? Math.min(Math.max(said.visits, 1), 999) : 1,
    });
  }

  /** One line a bot: its latest request takes the place of the one before */
  async sawBot({ key, name, operator, kind, page, city, country }) {
    const now = Date.now();
    const bots = ((await this.storage.get('bots')) ?? []).filter((bot) => bot.key !== key && now - bot.at < BOT_MS);
    bots.unshift({ key, name, operator, kind, page, city, country, at: now });
    await this.storage.put('bots', bots.slice(0, MOST_BOTS));
  }

  forget(now) {
    for (const [id, person] of this.people) if (now - person.seen > PERSON_MS) this.people.delete(id);
  }

  /** Everyone but the one asking, newest first; ages in seconds, as clocks differ */
  async list(asking) {
    const now = Date.now();
    this.forget(now);
    const age = ({ at, seen: _seen, ...rest }) => ({ ...rest, ago: Math.round((now - at) / 1000) });
    const people = [...this.people].filter(([id]) => id !== asking).map(([, person]) => age(person));
    const bots = ((await this.storage.get('bots')) ?? []).filter((bot) => now - bot.at < BOT_MS).map(age);
    return { people: people.sort((a, b) => a.ago - b.ago).slice(0, 30), bots };
  }
}
