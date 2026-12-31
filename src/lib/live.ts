/**
 * Who else is on the site right now (serverless/visitors/live.js), for LiveVisitors: people,
 * and the bots and agents that read a page in the last half hour.
 *
 * While its tab is showing, a page says it's here every few seconds, with what the others see
 * of it, and gets everyone else back. It only listens, and shows to nobody, when it's:
 *   - my own browser (?me, lib/visits.ts)
 *   - the dev server, unless PUBLIC_VISITORS_URL points it at a worker run locally
 *   - an automated browser
 */
import { isMine, WORKER } from '@lib/visits';

const EVERY = 15_000;

interface Seen {
  page: string | null;
  city: string | null;
  country: string | null;
  /** Seconds since it opened the page */
  ago: number;
}

export interface Person extends Seen {
  /** The same for as long as they're here: what their drawing and name come from */
  face: string;
  browser: string | null;
  system: string | null;
  device: string | null;
  /** The site they came from */
  from: string | null;
  visits: number;
}

export interface Bot extends Seen {
  key: string;
  name: string;
  operator: string | null;
  kind: string;
}

export interface Live {
  /** This browser, as the others see it (or would: I'm hidden from them, ?me) */
  you: Person | null;
  people: Person[];
  bots: Bot[];
}

/** Told to the page each time the list comes in */
export const LIVE_EVENT = 'live:list';
export let everyone: Live = { you: null, people: [], bots: [] };

/** The browser, system and device, as far as its User-Agent says */
function machine() {
  const ua = navigator.userAgent;
  const find = (list: [RegExp, string][]) => list.find(([pattern]) => pattern.test(ua))?.[1] ?? null;
  const system = find([
    [/iPhone|iPad|iPod/, 'iOS'],
    [/Android/, 'Android'],
    [/CrOS/, 'ChromeOS'],
    [/Mac OS X/, 'macOS'],
    [/Windows/, 'Windows'],
    [/Linux/, 'Linux'],
  ]);
  // (an iPad says it's a Mac, but a Mac has no touch screen)
  const ipad = /iPad/.test(ua) || (system === 'macOS' && navigator.maxTouchPoints > 1);
  return {
    system: ipad ? 'iOS' : system,
    device: ipad || (system === 'Android' && !/Mobile/.test(ua)) ? 'tablet' : /Mobi/.test(ua) ? 'phone' : 'desktop',
    browser: find([
      [/Edg/, 'Edge'],
      [/OPR\//, 'Opera'],
      [/SamsungBrowser/, 'Samsung Internet'],
      [/Firefox|FxiOS/, 'Firefox'],
      [/Chrome|CriOS/, 'Chrome'],
      [/Safari/, 'Safari'],
    ]),
  };
}

/** The site this visit came from, if another one sent it */
function source() {
  try {
    const { hostname } = new URL(document.referrer);
    return hostname === location.hostname ? '' : hostname;
  } catch {
    return '';
  }
}

/** A visit ends after this long away */
const VISIT_MS = 30 * 60_000;

interface Me {
  id: string;
  visits: number;
  from: string;
  last: number;
}
let me: Me | null = null;

/**
 * Who this browser is on the list: one person, whatever number of tabs it has open. Kept in
 * the browser, so a tab opened from another isn't somebody new, nor one more visit
 */
function whoAmI(): Me {
  try {
    const found = JSON.parse(localStorage.getItem('live:me') ?? 'null');
    if (typeof found?.id === 'string') me = found;
  } catch {}
  const now = Date.now();
  if (!me) me = { id: crypto.randomUUID(), visits: 1, from: source(), last: now };
  else if (now - me.last > VISIT_MS) me = { ...me, visits: me.visits + 1, from: source() };
  me = { ...me, last: now };
  try {
    localStorage.setItem('live:me', JSON.stringify(me));
  } catch {}
  return me;
}

const page = () => location.pathname + (location.pathname === '/' && location.hash.startsWith('#scrapbook') ? location.hash : '');

const listens = () => isMine() || navigator.webdriver || (import.meta.env.DEV && !import.meta.env.PUBLIC_VISITORS_URL);

/** What the others see in place of its id, worked out as the worker does (faceOf) */
async function faceOf(id: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id));
  return [...new Uint8Array(hash).slice(0, 6)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

let opened = { page: '', at: 0 };

async function yourself(place?: { city: string | null; country: string | null }): Promise<Person> {
  const { id, visits, from } = whoAmI();
  if (opened.page !== page()) opened = { page: page(), at: Date.now() };
  return {
    face: await faceOf(id),
    page: opened.page,
    ago: Math.round((Date.now() - opened.at) / 1000),
    city: place?.city ?? null,
    country: place?.country ?? null,
    from: from.replace(/^www\./, '') || null,
    visits,
    ...machine(),
  };
}

let timer = 0;
let asked = 0;

async function ask() {
  clearTimeout(timer);
  if (document.hidden) return;
  const turn = ++asked;
  try {
    // (a plain string: sent as text, which needs no permission asked of the worker first)
    const said = listens() ? null : JSON.stringify({ ...whoAmI(), page: page(), ...machine() });
    const response = await fetch(`${WORKER}/live${said ? '/here' : ''}`, said ? { method: 'POST', body: said } : {});
    const list = response.ok ? await response.json() : null;
    const you = list && (await yourself(list.place));
    // (an answer that a later question overtook is old)
    if (turn === asked && Array.isArray(list?.people) && Array.isArray(list?.bots)) {
      everyone = { you, people: list.people, bots: list.bots };
      document.dispatchEvent(new CustomEvent(LIVE_EVENT));
    }
  } catch {}
  if (turn === asked) timer = window.setTimeout(ask, EVERY);
}

let following = false;

/** Starts, or, on a new page, says so at once */
export function follow() {
  ask();
  if (following) return;
  following = true;
  document.addEventListener('visibilitychange', ask);
  window.addEventListener('pagehide', () => {
    if (!listens() && me) navigator.sendBeacon(`${WORKER}/live/gone`, JSON.stringify({ id: me.id }));
  });
  // Back from the browser's cache, where leaving was told already
  window.addEventListener('pageshow', (event) => event.persisted && ask());
}
