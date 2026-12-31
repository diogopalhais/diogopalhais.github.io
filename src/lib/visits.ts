/**
 * The visit counter (serverless/visitors, a Cloudflare Worker): the site's visits so far and
 * where the last visitor came from (a city and a country, nothing else is kept).
 *
 * A visit counts once per browser session, from whichever page it starts on. It never counts:
 *   - my own browser: open the site once with ?me, and that browser only reads from then on
 *     (?me=off counts it again). The ?me is taken out of the address after.
 *   - the dev server, unless PUBLIC_VISITORS_URL points it at a worker run locally
 *   - automated browsers (navigator.webdriver); the worker also skips known bots
 *
 * BaseLayout calls visit() on every page; the homepage shows the answer (data-visits).
 */

export const WORKER = import.meta.env.PUBLIC_VISITORS_URL ?? 'https://visitors.palhais-diogo.workers.dev';
const ME = 'visits:me';
const COUNTED = 'visits:counted';

export interface Visits {
  count: number;
  last: { city: string | null; country: string } | null;
}

const read = (storage: Storage, key: string) => {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
};
const write = (storage: Storage, key: string, value: string | null) => {
  try {
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
  } catch {}
};

/** ?me marks this browser as mine, ?me=off unmarks it; either way it leaves the address */
function claim() {
  const params = new URLSearchParams(location.search);
  if (!params.has('me')) return;
  write(localStorage, ME, params.get('me') === 'off' ? null : '1');
  params.delete('me');
  const query = params.toString();
  history.replaceState(history.state, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
}

/** Whether this browser is mine (see the top) */
export const isMine = () => read(localStorage, ME) === '1';

let answer: Promise<Visits | null> | null = null;

/** Counts this visit (when it should) and gives the count; asked once per page load */
export function visit(): Promise<Visits | null> {
  claim();
  if (answer) return answer;
  const me = read(localStorage, ME) === '1';
  // Counted already this session: the answer then, kept (asked again, the last visitor
  // would be this one)
  const kept = read(sessionStorage, COUNTED);
  if (kept && !me) {
    try {
      return (answer = Promise.resolve(JSON.parse(kept)));
    } catch {}
  }
  const devOnly = import.meta.env.DEV && !import.meta.env.PUBLIC_VISITORS_URL;
  const counts = !me && !devOnly && !navigator.webdriver;
  answer = fetch(counts ? `${WORKER}/hit` : WORKER, { method: counts ? 'POST' : 'GET' })
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      if (!data || typeof data.count !== 'number') return null;
      const visits = { count: data.count, last: data.last ?? null };
      if (counts) write(sessionStorage, COUNTED, JSON.stringify(visits));
      return visits;
    })
    .catch(() => null);
  return answer;
}

const countries = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;

/** "Lisbon, Portugal" (or the country alone) */
export function placeOf(last: NonNullable<Visits['last']>) {
  let country = last.country;
  try {
    country = countries?.of(last.country) ?? last.country;
  } catch {}
  return last.city ? `${last.city}, ${country}` : country;
}
