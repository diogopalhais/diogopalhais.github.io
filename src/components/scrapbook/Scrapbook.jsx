import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { peel } from './peel.js';
import ScrapbookItem, { Hand, inkOn, offTrue, seeded } from './ScrapbookItem.jsx';
import './Scrapbook.css';

// The editor (in dev only, so it never ships): move, size, tilt, add and take out the things
// on the pages, and save them back into data/scrapbook.ts (ScrapbookEditor.jsx)
// If it can't be loaded (the dev server's bundled packages changed under the page), it says
// so and offers a reload, rather than taking the whole book down with it
const ScrapbookEditor = import.meta.env.DEV
  ? lazy(() => import('./ScrapbookEditor.jsx').catch((error) => {
      console.error('The scrapbook editor did not load:', error);
      return { default: EditorMissing };
    }))
  : null;

function EditorMissing({ onDone }) {
  return (
    <div role="alert" style={{ position: 'fixed', left: '50%', bottom: 96, translate: '-50% 0', zIndex: 1000, display: 'flex', gap: 12, alignItems: 'center', padding: '10px 14px', borderRadius: 12, background: '#1c1c1f', color: '#ededed', font: '14px/1.4 var(--font-sans)', boxShadow: '0 8px 24px rgb(0 0 0 / 0.4)' }}>
      The editor didn't load: the dev server changed its packages.
      <button type="button" onClick={() => location.reload()} style={{ font: 'inherit', fontWeight: 600, color: 'inherit', background: '#ffffff1f', border: 0, borderRadius: 8, padding: '4px 10px', cursor: 'pointer' }}>Reload</button>
      <button type="button" onClick={onDone} style={{ font: 'inherit', color: 'inherit', background: 'none', border: 0, padding: '4px 6px', cursor: 'pointer', opacity: 0.7 }}>Close</button>
    </div>
  );
}
const EDITING = 'scrapbook:editing';

/**
 * The book with each thing named for the editor by where it is in the file: on a spread, or
 * in a list in extras (the cover's stickers, the index page's and the first page's things)
 */
const forEditing = (volume) => ({
  ...volume,
  chapters: volume.chapters.map((chapter, ci) => ({
    ...chapter,
    spreads: chapter.spreads.map((spread, si) => ({
      ...spread,
      // Its pages' headings are picked by this (head.<chapter>.<spread>.<side>)
      __head: `${ci}.${si}`,
      items: spread.items.map((item, ii) => ({ ...item, __key: `${ci}.${si}.${ii}`, __src: ii })),
    })),
  })),
  extras: Object.fromEntries(
    Object.entries(volume.extras).map(([name, list]) => [name, list.map((item, ii) => ({ ...item, __key: `${name}.${ii}`, __src: ii }))]),
  ),
});

/**
 * The scrapbook: a developer's maths notebook, black, with rounded corners and dotted
 * paper, full of tickets, tape and photos. Pen doodles of sums and code fill the margins.
 * Everything on the site is stuck in it, by chapter: its name on the cover, a contents page,
 * and a spread or more for each chapter (who I am, my work by company, what I use, what I
 * watch, and the rest), all written by hand. Data in data/scrapbook.ts.
 *
 * It lives on the home page, on the night sky (`embedded`): its pages turn there and the
 * address stays the home page's, the book is as tall as the room it's given, and its own
 * words are in light ink.
 *
 * The book is a stack of leaves, each a sheet with a page on either face, turning around the
 * spine (CSS 3D). The leaves lie on top of each other, so the book has a real thickness,
 * which shows at its edges. A click on a page (or the arrow keys, the buttons, a swipe, a
 * drag by its corner) turns it; a pinch (or Ctrl and scroll) zooms in.
 *
 * On a phone a spread is too wide, so the book shows one page at a time: the view slides
 * from the left page to the right one, then the leaf turns.
 *
 * `plain`: the book alone, for a page of its own (the sandbox's demo): no index and no first
 * page (the cover opens on the first chapter), and it leaves the page's address alone. The
 * arrow keys turn it only while something in it has focus. A book can be blank too: a spread
 * without a title is bare paper (no heading, no card), a chapter without a tab has none, and
 * a volume whose label is false has a bare cover.
 */

const NARROW = '(max-width: 639px)';
// A page is 0.7 as wide as it is tall, like a pocket notebook
const RATIO = 0.7;
// How thick the closed book is, for a page's width: stuffed full
const THICKNESS = 0.14;
// A jump through several leaves turns them one after another, this far apart
const CASCADE_MS = 110;
const CASCADE_ALL_MS = 320;
const JUMP_QUICK = 1.7;
// A cover that ends a run of leaves (closing the book from inside it) waits this long after the
// last paper leaf starts: a leaf is held above the book while it turns, so a cover shut before it
// lands would show it on top for a moment
const COVER_WAIT = 380;
const ZOOM = [0.6, 3];
// The camera straight above the book
const HOME = { rx: 0, ry: 0, zoom: 1, px: 0, py: 0 };

const clamp = (value, [min, max]) => Math.min(max, Math.max(min, value));

/**
 * The book's pages in order, and where each chapter starts. A leaf holds two pages: its
 * front (a right page) and its back (a left one). Spread 0 is the closed cover, spread 1 the
 * contents and the first page; a chapter's spreads follow, the first of them `opens`.
 */
function buildBook(volume, plain = false) {
  // (a plain book has no index and no first page: the cover opens on the first chapter)
  const pages = plain ? [{ kind: 'cover' }] : [{ kind: 'cover' }, { kind: 'contents' }, { kind: 'intro' }];
  const chapters = [];
  // Each spread's name in the address: none for the closed cover, then the spreads' slugs
  const slugs = plain ? [null] : [null, 'contents'];
  // ...and a right page's own name, where it has one (spread.right.slug)
  const rights = plain ? [null] : [null, null];
  let number = plain ? 1 : 2;
  volume.chapters.forEach((chapter, ci) => {
    chapters.push({ chapter, opens: number, spreads: chapter.spreads.length });
    chapter.spreads.forEach((spread, si) => {
      // (ci and si: where the spread is in the book's data, for the editor)
      pages.push({ kind: 'spread', side: 'left', spread, chapter, first: si === 0, ci, si });
      pages.push({ kind: 'spread', side: 'right', spread, chapter, first: si === 0, ci, si });
      slugs.push(spread.slug);
      rights.push(spread.right?.slug ?? null);
      number += 1;
    });
  });
  pages.push({ kind: 'back' });
  slugs.push('back');
  rights.push(null);
  return { pages, chapters, slugs, rights };
}

/**
 * The book's place in the address, so a reload, the way back from a link, or a link from
 * anywhere opens it where it was: #scrapbook is the closed cover, #scrapbook/<slug> a spread
 * (a chapter's slug is its first spread's) or, by a right page's own name, that page,
 * #scrapbook/p<number> one page.
 */
const HASH = '#scrapbook';

// The site's pages that are not in the book, listed at the foot of its index. v1, the first
// version of the site, is plain saved files (public/v1/), not one of this site's pages: a
// full page load, not a swap by the site's view transitions
const ELSEWHERE = [
  { name: 'colophon', href: '/colophon/' },
  { name: 'sandbox', href: '/sandbox/' },
  { name: 'v1', href: '/v1/', reload: true },
];

/** The spread and side an address names, or null for none (or the cover) */
function placeOf(hash, slugs, rights) {
  if (!hash.startsWith(`${HASH}/`)) return null;
  const name = decodeURIComponent(hash.slice(HASH.length + 1));
  const page = /^p(\d+)$/.exec(name);
  if (page) {
    const number = Number(page[1]);
    const spread = Math.ceil(number / 2);
    return spread > 0 && spread < slugs.length - 1 ? { spread, side: number % 2 ? 'left' : 'right' } : null;
  }
  const spread = slugs.indexOf(name);
  if (spread > 0) return { spread, side: 'left' };
  const right = rights.indexOf(name);
  return right > 0 ? { spread: right, side: 'right' } : null;
}

/** The address of a spread (or, on a phone, of the right page when that is the one in view) */
function addressOf(spread, side, narrow, slugs, rights) {
  if (spread === 0) return HASH;
  if (narrow && side === 'right' && spread < slugs.length - 1) return `${HASH}/${rights[spread] ?? `p${2 * spread}`}`;
  return `${HASH}/${slugs[spread]}`;
}

function useMedia(query) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);
  return matches;
}

/**
 * `start`: the spread to open on (0, the closed cover).
 */
export default function Scrapbook({ volume: given, shapes, start = 0, embedded = false, plain = false }) {
  // In dev, the book being edited (null when not): it stands in for the book given
  const [draft, setDraft] = useState(null);
  const volume = draft ?? given;
  const editable = Boolean(ScrapbookEditor) && !plain;
  const startEditing = useCallback(() => {
    sessionStorage.setItem(EDITING, '1');
    setDraft(forEditing(given));
  }, [given]);
  const stopEditing = useCallback(() => {
    sessionStorage.removeItem(EDITING);
    setDraft(null);
  }, []);
  // Still editing after a save (the page reloads with the file saved)
  useEffect(() => {
    if (editable && sessionStorage.getItem(EDITING)) setDraft(forEditing(given));
  }, [editable, given]);
  const { pages, chapters, slugs, rights } = useMemo(() => buildBook(volume, plain), [volume, plain]);
  const rootRef = useRef(null);
  const leafCount = pages.length / 2;

  // spread: how many leaves are turned (0 is the closed cover, leafCount the back cover).
  // side: on a phone, which page of the spread is in view.
  const [view, setView] = useState({ spread: start, side: start === 0 ? 'right' : 'left', delays: null });
  const [turning, setTurning] = useState(() => new Set());
  const [seen, setSeen] = useState(() => new Set([start - 1, start, start + 1]));
  const [camera, setCamera] = useState(HOME);
  // While a drag or a scroll moves the camera, it follows at once, without easing
  const [live, setLive] = useState(false);
  const [size, setSize] = useState(null);
  const narrow = useMedia(NARROW);
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const stageRef = useRef(null);
  const { spread, side } = view;

  // The stage's size decides the book's: as big as fits, with room round it for what sticks out
  useEffect(() => {
    const stage = stageRef.current;
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);
  const { w: stageW = 1000, h: stageH = 640 } = size ?? {};
  // (the tabs beside it and the ribbon under it reach a little past its edges)
  const fit = narrow ? Math.min(stageW * 0.84, stageH * 0.86 * RATIO) : Math.min((stageW * 0.88) / 2, stageH * 0.9 * RATIO);
  const pageW = Math.max(100, Math.round(fit));
  const pageH = Math.round(pageW / RATIO);
  const gap = (pageW * THICKNESS) / leafCount;
  const corner = pageW * 0.07;

  // An index entry's address: the home page's book, open at the chapter (a click turns to it instead)
  const hrefOf = useCallback((opens) => `/${addressOf(opens, 'left', false, slugs, rights)}`, [slugs, rights]);

  // Turns to a spread; a jump of more than one turns the leaves one after another
  const turnTimer = useRef(0);
  const peeling = useRef(null);
  // The pointers down, the gesture they make (null when none), and whether the last one moved
  // (so the click that ends a drag does not also turn the page)
  const pointers = useRef(new Map());
  const gesture = useRef(null);
  const dragged = useRef(false);
  // The leaves a turn passes: drawn until it ends. The rest lie under others and are not drawn
  const [reach, setReach] = useState(null);
  const reachTimer = useRef(0);
  const show = useCallback(
    (target, nextSide, cascade = false, held = null) => {
      const from = spread;
      const to = Math.max(0, Math.min(leafCount, target));
      const moving = [];
      if (to > from) for (let i = from; i < to; i++) moving.push(i);
      else for (let i = from - 1; i >= to; i--) moving.push(i);
      // A jump over many leaves does not take longer for it: the leaves start closer together,
      // so the last one is off within CASCADE_ALL_MS, and each folds over faster (JUMP_QUICK)
      const step = Math.min(CASCADE_MS, CASCADE_ALL_MS / Math.max(1, moving.length - 1));
      const delays = cascade && !reduced ? Object.fromEntries(moving.map((leaf, order) => [leaf, order * step])) : null;
      const last = moving[moving.length - 1];
      if (delays && moving.length > 1 && (last === 0 || last === leafCount - 1)) {
        delays[last] = delays[moving[moving.length - 2]] + COVER_WAIT;
      }
      // When the last leaf of the run starts, and a step more, for the timers below
      const longest = delays ? Math.max(...Object.values(delays)) + step : 0;
      setView({ spread: to, side: nextSide ?? (to > from ? 'left' : 'right'), delays });
      setSeen((before) => new Set([...before, to - 1, to, to + 1]));
      if (moving.length) {
        setReach([Math.min(from, to) - 1, Math.max(from, to)]);
        window.clearTimeout(reachTimer.current);
        reachTimer.current = window.setTimeout(() => setReach(null), 1150 + longest);
      }
      // A page held by a drag is let go of at once when a key or a button turns the book: its
      // leaf is not peeled twice, and the pointer's release does not turn the book again
      const drag = gesture.current;
      if (!held && drag?.type === 'drag' && drag.peel) {
        drag.peel.end();
        gesture.current = null;
        dragged.current = true;
      }
      // Paper leaves are peeled over by a corner, one after another; a cover turns on its hinge
      if (!held) peeling.current?.();
      peeling.current = null;
      const paper = reduced ? [] : moving.filter((leaf) => leaf > 0 && leaf < leafCount - 1);
      // (a leaf a pointer dragged over is already being peeled: it is only let go)
      const ends = held ? [held.end] : paper.map((leaf) => {
        const element = stageRef.current?.querySelector(`[data-leaf="${leaf}"]`);
        const order = moving.indexOf(leaf);
        const stacks = [(leafCount - leaf) * gap, (leaf + 1) * gap];
        return element ? peel(element, to > from, { lift: (leafCount + 3) * gap, rest: !narrow && to > 0 && to < leafCount ? [0, 0] : to > from ? stacks : stacks.reverse(), delay: delays?.[leaf] ?? 0, order, count: moving.length, quick: delays ? JUMP_QUICK : 1 }) .end : () => {};
      });
      if (ends.length) peeling.current = () => ends.forEach((end) => end());
      const hinged = moving.filter((leaf) => !paper.includes(leaf));
      if (!hinged.length) {
        setTurning(new Set());
      } else {
        setTurning(new Set(hinged));
        window.clearTimeout(turnTimer.current);
        turnTimer.current = window.setTimeout(() => setTurning(new Set()), reduced ? 0 : 900 + longest);
      }
    },
    [spread, leafCount, reduced, gap],
  );

  const next = useCallback(() => {
    if (narrow && spread > 0 && spread < leafCount && side === 'left') {
      setView((current) => ({ ...current, side: 'right', delays: null }));
    } else if (spread < leafCount) {
      show(spread + 1, 'left');
    }
  }, [narrow, spread, side, leafCount, show]);

  const previous = useCallback(() => {
    if (narrow && spread > 0 && spread < leafCount && side === 'right') {
      setView((current) => ({ ...current, side: 'left', delays: null }));
    } else if (spread > 0) {
      show(spread - 1, 'right');
    }
  }, [narrow, spread, side, leafCount, show]);

  const goTo = useCallback((target, toSide = 'left') => show(target, toSide, Math.abs(target - spread) > 1), [show, spread]);
  // The same function for the life of the book, so a page given it is not drawn again
  const goToNow = useRef(goTo);
  goToNow.current = goTo;
  const jump = useCallback((target) => goToNow.current(target), []);

  // Open where the address says, at once, with no turning: after a reload, on the way back
  // from a link, or from a link to a page. For a frame the leaves take their places with no
  // transition (data-instant)
  const [instant, setInstant] = useState(false);
  const openNow = useCallback((at) => {
    window.clearTimeout(turnTimer.current);
    window.clearTimeout(reachTimer.current);
    setTurning(new Set());
    setReach(null);
    setInstant(true);
    setView({ spread: at.spread, side: at.side, delays: null });
    setSeen((before) => new Set([...before, at.spread - 1, at.spread, at.spread + 1]));
  }, []);
  useEffect(() => {
    if (plain) return;
    const at = placeOf(location.hash, slugs, rights);
    if (at) openNow(at);
  }, [slugs, rights, openNow, plain]);
  useEffect(() => {
    if (!instant) return;
    let frame = requestAnimationFrame(() => (frame = requestAnimationFrame(() => setInstant(false))));
    return () => cancelAnimationFrame(frame);
  }, [instant]);

  // A new address in the book (typed, or Back to it) opens it there at once, as a link from
  // another page does: turning every leaf on the way would flick through them.
  // (The book's own index and buttons turn it, without changing the address first)
  useEffect(() => {
    if (plain) return;
    const onHash = () => {
      const at = placeOf(location.hash, slugs, rights);
      // (#scrapbook on its own is the closed cover)
      if (at || location.hash === HASH) openNow(at ?? { spread: 0, side: 'right' });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [slugs, rights, openNow, plain]);

  // Keep the address on the spread in view (replaced, not a new history entry), while the
  // book is the home page's view
  useEffect(() => {
    if (plain || !location.hash.startsWith(HASH)) return;
    const next = addressOf(spread, side, narrow, slugs, rights);
    if (location.hash !== next) history.replaceState(history.state, '', `${location.pathname}${location.search}${next}`);
  }, [spread, side, narrow, slugs, rights, plain]);
  // ...and when the home page shows the book again (its Back cleared the address, and the
  // book has not turned since, so the effect above does not run)
  const place = useRef('');
  place.current = addressOf(spread, side, narrow, slugs, rights);
  useEffect(() => {
    // (only for the bare #scrapbook: an address that names a page came from a link to it, and
    // the book turns there on its hashchange)
    const onShown = () => {
      if (plain) return;
      if (location.hash === HASH && location.hash !== place.current) {
        history.replaceState(history.state, '', `${location.pathname}${location.search}${place.current}`);
      }
    };
    window.addEventListener('scrapbook:shown', onShown);
    return () => window.removeEventListener('scrapbook:shown', onShown);
  }, [plain]);

  // The pages in view: the left and right page of the spread, or one of them on a phone
  const leftIndex = spread > 0 ? 2 * spread - 1 : -1;
  const rightIndex = spread < leafCount ? 2 * spread : -1;
  const visible = new Set(
    narrow && spread > 0 && spread < leafCount ? [side === 'left' ? leftIndex : rightIndex] : [leftIndex, rightIndex],
  );

  // Where the book sits: closed, its one cover in the middle; open, the spread (or, on a phone,
  // the page in view)
  let shift = 0;
  if (spread === 0) shift = -pageW / 2;
  else if (spread === leafCount) shift = pageW / 2;
  else if (narrow) shift = side === 'left' ? pageW / 2 : -pageW / 2;

  const status = describe(pages, spread, leafCount, narrow ? side : null);
  const openAt = whereOpen(pages, spread, leafCount, narrow ? side : null);
  const atStart = spread === 0;
  const atEnd = spread === leafCount;

  // ---------- the camera ----------

  const liveTimer = useRef(0);
  const settle = () => {
    window.clearTimeout(liveTimer.current);
    liveTimer.current = window.setTimeout(() => setLive(false), 160);
  };

  // Zooms by a factor, keeping the point under the pointer (or the middle) where it is
  const zoomBy = useCallback((factor, clientX, clientY) => {
    const box = stageRef.current.getBoundingClientRect();
    const sx = clientX == null ? 0 : clientX - (box.left + box.width / 2);
    const sy = clientY == null ? 0 : clientY - (box.top + box.height / 2);
    setCamera((current) => {
      const zoom = clamp(current.zoom * factor, ZOOM);
      const k = zoom / current.zoom;
      // Back at its own size or smaller, the book is centred again
      if (zoom <= 1) return { ...current, zoom, px: 0, py: 0 };
      return { ...current, zoom, px: sx - k * (sx - current.px), py: sy - k * (sy - current.py) };
    });
  }, []);

  const close = () => {
    setCamera(HOME);
    if (spread !== 0) show(0, 'right', true);
  };

  // A trackpad's pinch (which comes as a scroll with Ctrl) zooms; a plain scroll scrolls the page
  useEffect(() => {
    const stage = stageRef.current;
    const onWheel = (event) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      setLive(true);
      zoomBy(Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0015)), event.clientX, event.clientY);
      settle();
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [zoomBy]);

  // A drag moves the view (zoomed in), takes a page by its corner, or on a touch screen swipes
  // a page over; two fingers pinch to zoom

  // A page let go short of half way falls back; the leaves under it are drawn until it lands
  const fallBack = (held) => {
    peeling.current = held.end;
    window.clearTimeout(reachTimer.current);
    reachTimer.current = window.setTimeout(() => setReach(null), 1200);
  };

  const onPointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (event.target.closest('.scrapbook__tab')) return;
    dragged.current = false;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      // A page the first finger was dragging falls back, as when it is let go short of half way
      const drag = gesture.current;
      if (drag?.type === 'drag' && drag.peel) {
        drag.peel.release(false);
        fallBack(drag.peel);
      }
      const [a, b] = [...pointers.current.values()];
      gesture.current = { type: 'pinch', distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: camera.zoom, moved: true };
      setLive(true);
      return;
    }
    let type = null;
    if (camera.zoom > 1.01) type = 'pan';
    else if (!narrow && spread > 0 && spread < leafCount) type = 'drag';
    else if (event.pointerType !== 'mouse') type = 'swipe';
    gesture.current = type && { type, id: event.pointerId, x: event.clientX, y: event.clientY, start: camera, moved: false };
  };

  // The cursor says what a click does: follow a link, or turn the page forward or back. It
  // reads what's under the pointer the way a click does (see onPageClick), since Chrome's own
  // hit test, in a 3D scene, can give the paper under a link
  const showCursor = (event) => {
    const stage = stageRef.current;
    if (!stage || event.pointerType !== 'mouse') return;
    const under = document.elementsFromPoint(event.clientX, event.clientY).filter((element) => stage.contains(element));
    let cursor = '';
    if (under.some((element) => element.closest('a[href], button'))) cursor = 'link';
    else {
      const face = under.find((element) => element.matches('.scrapbook__face[data-current]'));
      if (face) cursor = narrow || Number(face.dataset.index) === rightIndex ? 'next' : 'back';
    }
    if (stage.dataset.cursor !== cursor) stage.dataset.cursor = cursor;
  };

  const onPointerMove = (event) => {
    if (!gesture.current) showCursor(event);
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const current = gesture.current;
    if (!current) return;
    if (current.type === 'pinch') {
      const [a, b] = [...pointers.current.values()];
      if (!b) return;
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      setCamera((cam) => ({ ...cam, zoom: clamp((current.zoom * distance) / current.distance, ZOOM) }));
      return;
    }
    if (event.pointerId !== current.id) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!current.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      current.moved = true;
      if (current.type === 'drag') {
        // A drag takes the page under it by the corner: the right page forward, the left back
        const box = stageRef.current.querySelector('.scrapbook__book').getBoundingClientRect();
        const spine = box.left + box.width / 2;
        const forward = dx < 0;
        const leaf = forward ? spread : spread - 1;
        const element = stageRef.current.querySelector(`[data-leaf="${leaf}"]`);
        const fits = Math.abs(dx) > Math.abs(dy) && (forward ? current.x > spine : current.x < spine) && leaf > 0 && leaf < leafCount - 1;
        if (!fits || !element || reduced) {
          current.type = 'swipe';
        } else {
          peeling.current?.();
          peeling.current = null;
          const stacks = [(leafCount - leaf) * gap, (leaf + 1) * gap];
          Object.assign(current, {
            forward,
            // The page is over when what was grabbed reaches the far edge of the other page
            span: Math.abs(current.x - spine) + box.width / 2,
            peel: peel(element, forward, { lift: (leafCount + 3) * gap, rest: !narrow ? [0, 0] : forward ? stacks : stacks.reverse(), hold: true }),
          });
          window.clearTimeout(reachTimer.current);
          setReach([spread - 2, spread + 1]);
          stageRef.current.setPointerCapture(event.pointerId);
        }
      }
      if (current.type !== 'swipe' && current.type !== 'drag') {
        stageRef.current.setPointerCapture(event.pointerId);
        setLive(true);
      }
    }
    if (current.type === 'drag') current.peel.to(1 - (current.forward ? -dx : dx) / current.span);
    if (current.type === 'pan') {
      setCamera((cam) => ({ ...cam, px: current.start.px + dx, py: current.start.py + dy }));
    }
  };

  const onPointerUp = (event) => {
    pointers.current.delete(event.pointerId);
    const current = gesture.current;
    if (!current) return;
    const done = current.type === 'pinch' ? pointers.current.size === 0 : event.pointerId === current.id;
    if (!done) return;
    if (current.moved) dragged.current = true;
    if (current.type === 'drag' && current.peel) {
      // Let go past half way, or with a push that way, and the page goes over; if not, back
      const over = event.type !== 'pointercancel' && (current.peel.far() < 0.5 || current.peel.speed() < -1.5);
      current.peel.release(over);
      if (over) {
        show(current.forward ? spread + 1 : spread - 1, current.forward ? 'left' : 'right', false, current.peel);
      } else {
        fallBack(current.peel);
      }
    }
    if (current.type === 'swipe' && current.moved) {
      const dx = event.clientX - current.x;
      const dy = event.clientY - current.y;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0) next();
        else previous();
      }
    }
    gesture.current = null;
    setLive(false);
  };

  // A click on the right page turns forward, on the left page back; on a phone, a tap turns
  // forward. A click on a link on the page follows it instead, unless it ends a drag.
  const onPageClick = (event, index) => {
    if (dragged.current) {
      dragged.current = false;
      event.preventDefault();
      return;
    }
    if (event.target.closest('a')) return;
    // Chrome's own hit test, in a 3D scene, can give the paper under a link; the full list
    // of what's under the pointer has the link, so follow it from there
    const link = document
      .elementsFromPoint(event.clientX, event.clientY)
      .map((element) => element.closest?.('a'))
      .find((element) => element && event.currentTarget.contains(element));
    if (link) {
      event.preventDefault();
      const { metaKey, ctrlKey, shiftKey, altKey } = event;
      link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, metaKey, ctrlKey, shiftKey, altKey }));
      return;
    }
    if (!visible.has(index)) return;
    if (narrow) next();
    else if (index === rightIndex) next();
    else previous();
  };

  // Arrow keys turn the pages
  useEffect(() => {
    const onKey = (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target.closest?.('input, textarea, select, [contenteditable]')) return;
      // Not while the book is out of sight (on the home page, before it's shown)
      if (!stageRef.current?.offsetParent) return;
      // A plain book shares its page: only while something in it has focus
      if (plain && !rootRef.current?.contains(document.activeElement)) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        next();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        previous();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, previous, plain]);

  // ---------- the book ----------

  // Open flat, the two sides are drawn level: a leaf high on its stack is nearer the eye, so
  // would look larger than the one beside it, and the pages would not meet at the spine. Each
  // is made smaller by as much, about the spine's middle (where the eye looks when it's open)
  const level = !narrow && spread > 0 && spread < leafCount;
  const leftHeight = spread * gap;
  const rightHeight = (leafCount - spread) * gap;
  const coverBand = (at) => `linear-gradient(to ${at}, ${volume.cover} 0 ${gap}px, transparent ${gap}px)`;

  const hint = narrow ? 'tap a page to turn it, or swipe' : 'click a page to turn it, or use the arrow keys';

  return (
    <div ref={rootRef} className="scrapbook" data-narrow={narrow || undefined} data-embedded={embedded || undefined}>
      <div className="scrapbook__top">
        <p className="scrapbook__hint">{hint}</p>
      </div>

      <div
        ref={stageRef}
        className="scrapbook__stage"
        role="region"
        aria-roledescription="book"
        aria-label="Scrapbook"
        data-ready={size ? '' : undefined}
        data-instant={instant ? '' : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerLeave={() => stageRef.current && (stageRef.current.dataset.cursor = '')}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        // (a drag turns a page: the browser's own drag of a picture or a link would end it)
        onDragStart={(event) => event.preventDefault()}
      >
        <div
          className="scrapbook__camera"
          data-live={live || undefined}
          style={{ transform: `translate(${camera.px}px, ${camera.py}px) scale(${camera.zoom}) rotateX(${camera.rx}deg) rotateY(${camera.ry}deg)` }}
        >
          <div
            className="scrapbook__book"
            style={{
              width: pageW * 2,
              height: pageH,
              left: `calc(50% - ${pageW}px)`,
              top: `calc(50% - ${pageH / 2}px)`,
              transform: `translateX(${shift}px)`,
              '--pu': `${pageW / 100}px`,
              '--corner': `${corner}px`,
            }}
          >
            {/* Its shadow on the table, under the cover alone when it's shut */}
            <div className="scrapbook__ground" style={{ left: atStart ? pageW : 0, width: atStart || atEnd ? pageW : pageW * 2 }} aria-hidden="true" />

            {/* The spine: standing at the side of the book when it's shut and while a cover swings (or
                the side of the pages shows white past the cover's hinge), under it when open */}
            <div
              className="scrapbook__spine"
              style={{ left: pageW, width: leafCount * gap, background: volume.cover, transform: `rotateY(${atStart || atEnd || turning.has(0) || turning.has(leafCount - 1) ? -90 : 0}deg)` }}
              aria-hidden="true"
            />

            {/* The cover's boards, a little larger than the pages: a rim round the open book */}
            

            {/* The edges of the pages, either side, as thick as the leaves on it */}
            {[
              ['left', leftHeight, 0, atEnd],
              ['right', rightHeight, pageW, atStart],
            ].map(([stack, height, left, coverOnTop]) => (
              <div key={stack} aria-hidden="true">
                <div
                  className="scrapbook__edge"
                  data-edge="outer"
                  style={{
                    left: stack === 'left' ? 0 : pageW * 2,
                    top: corner,
                    width: height,
                    height: pageH - corner * 2,
                    backgroundImage: [coverBand('right'), coverOnTop && coverBand('left'), 'var(--edge-x)'].filter(Boolean).join(', '),
                  }}
                />
                {['top', 'bottom'].map((edge) => (
                  <div
                    key={edge}
                    className="scrapbook__edge"
                    data-edge={edge}
                    style={{
                      left: stack === 'left' ? left + corner : left,
                      top: edge === 'top' ? 0 : pageH,
                      width: pageW - corner,
                      height,
                      backgroundImage: [coverBand('bottom'), coverOnTop && coverBand('top'), 'var(--edge-y)'].filter(Boolean).join(', '),
                    }}
                  />
                ))}
              </div>
            ))}

            {Array.from({ length: leafCount }, (_, leaf) => {
              const turned = leaf < spread;
              // Only the two on top, the covers and the ones a turn passes are drawn
              const far = !(leaf === 0 || leaf === leafCount - 1 || leaf === spread - 1 || leaf === spread || (reach && leaf >= reach[0] && leaf <= reach[1]));
              const front = 2 * leaf;
              const back = front + 1;
              const delay = view.delays?.[leaf] ?? 0;
              // The leaves lie on each other: on the right the first on top, on the left the last
              const z = turned ? (leaf + 1) * gap : (leafCount - leaf) * gap;
              return (
                <div
                  key={leaf}
                  className="scrapbook__leaf"
                  data-leaf={leaf}
                  data-far={far || undefined}
                  data-turned={turned || undefined}
                  data-turning={turning.has(leaf) || undefined}
                  data-cover={leaf === 0 || leaf === leafCount - 1 || undefined}
                  // A cover's height is set apart from its swing (CSS times the two: see [data-cover])
                  style={
                    leaf === 0 || leaf === leafCount - 1
                      ? { translate: `0 0 ${z}px`, scale: level ? `${(2400 - z) / 2400}` : '1', transform: `rotateY(${turned ? -180 : 0}deg)`, '--wait': `${delay}ms`, '--under': `${-gap / 2}px` }
                      : { scale: level ? `${(2400 - z) / 2400}` : '1', transform: `translateZ(${z}px) rotateY(${turned ? -180 : 0}deg)`, transitionDelay: `${delay}ms`, animationDelay: `${delay}ms`, '--under': `${-gap / 2}px` }
                  }
                >
                  {/* Each face in a clip: nothing until the leaf is peeled over (peel.js) */}
                  {[front, back].map((index) => (
                    <div key={index} className="scrapbook__clip">
                    <div
                      className="scrapbook__face"
                      data-index={index}
                      data-face={index === front ? 'front' : 'back'}
                      data-kind={pages[index].kind}
                      data-current={visible.has(index) || undefined}
                      inert={!visible.has(index) || undefined}
                      aria-hidden={!visible.has(index) || undefined}
                      onClick={(event) => onPageClick(event, index)}
                    >
                      <Page
                        page={pages[index]}
                        number={index}
                        volume={volume}
                        chapters={chapters}
                        shapes={shapes}
                        near={seen.has(leaf) || seen.has(leaf + 1)}
                        hrefOf={hrefOf}
                        onJump={jump}
                      />
                    </div>
                    </div>
                  ))}

                  {/* A cover's board, a rim larger than the pages: behind the page stuck inside it */}
                  {(leaf === 0 || leaf === leafCount - 1) && (
                    <div
                      className="scrapbook__board"
                      data-side={leaf === 0 ? 'left' : 'right'}
                      style={{ '--cloth': volume.cover }}
                      aria-hidden="true"
                    />
                  )}

                  {chapters.map(
                    ({ chapter, opens }, index) =>
                      // On the sheet its chapter's cardstock is on: the left page of the spread it opens
                      chapter.tab && opens - 1 === leaf && (
                        <button
                          key={chapter.slug}
                          type="button"
                          className="scrapbook__tab"
                          style={{ top: `${5.2 + index * 9}%`, '--c': chapter.tab.color, '--on': inkOn(chapter.tab.color) }}
                          aria-label={`Go to ${chapter.title}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            goTo(opens);
                          }}
                        >
                          <span className="scrapbook__tab-face">{chapter.tab.label}</span>
                          <span className="scrapbook__tab-face" data-back aria-hidden="true">
                            {chapter.tab.label}
                          </span>
                        </button>
                      ),
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {status}
      </p>

      {/* Under the book, one line in pencil: back on the left, where you are in the middle,
          next (or open) and close on the right. A word that can't be used is left out, its
          place kept, so the others don't move */}
      <div className="scrapbook__foot">
        <nav className="scrapbook__bar" aria-label="Scrapbook">
          <div className="scrapbook__side" data-side="back">
            <PencilWord onClick={previous} disabled={atStart}>
              back
            </PencilWord>
          </div>
          <span className="scrapbook__place" aria-hidden="true">
            {openAt}
          </span>
          <div className="scrapbook__side" data-side="next">
            <PencilWord onClick={next} disabled={atEnd}>
              {atStart ? 'open' : 'next'}
            </PencilWord>
            <PencilWord onClick={close} disabled={atStart} quiet>
              close
            </PencilWord>
            {editable && (
              <PencilWord onClick={draft ? stopEditing : startEditing} quiet>
                {draft ? 'done' : 'edit'}
              </PencilWord>
            )}
          </div>
        </nav>
      </div>

      {draft && (
        <Suspense fallback={null}>
          <ScrapbookEditor
            stageRef={stageRef}
            draft={draft}
            setDraft={setDraft}
            original={given}
            forEditing={forEditing}
            open={{ left: pages[leftIndex], right: pages[rightIndex], leftIndex, rightIndex }}
            onDone={stopEditing}
          />
        </Suspense>
      )}
    </div>
  );
}

/** A control: a word in pencil, with a squiggle under it that the pencil draws on hover */
function PencilWord({ children, onClick, disabled, quiet }) {
  return (
    <button type="button" className="scrapbook__word" data-quiet={quiet || undefined} onClick={onClick} disabled={disabled}>
      {children}
      <svg className="scrapbook__squiggle" viewBox="0 0 50 8" preserveAspectRatio="none" aria-hidden="true">
        <path pathLength="1" d="M2 5c5-4 9 2 14-1s9-3 14 0 9 2 12-1 5-1 6 0" />
      </svg>
    </button>
  );
}

/** Where the book is open, in a word or two and the page numbers, for the line under it */
function whereOpen(pages, spread, leafCount, side) {
  if (spread === 0) return 'cover';
  if (spread === leafCount) return 'the end';
  const name = (page) => (page?.kind === 'spread' ? page.chapter.title.toLowerCase() : page?.kind === 'contents' || page?.kind === 'intro' ? 'index' : '');
  if (side) {
    const index = side === 'left' ? 2 * spread - 1 : 2 * spread;
    return [name(pages[index]), index].filter(Boolean).join(' · ');
  }
  const left = 2 * spread - 1;
  return [name(pages[left]) || name(pages[left + 1]), `${left}–${left + 1}`].filter(Boolean).join(' · ');
}

/** What's in view, for screen readers */
function describe(pages, spread, leafCount, side) {
  if (spread === 0) return 'Cover';
  if (spread === leafCount) return 'Back cover';
  const name = (page) =>
    page.kind === 'spread' ? headName(page.side === 'right' && page.spread.right ? page.spread.right : page.spread) : page.kind === 'contents' ? 'Index' : page.kind === 'intro' ? 'About' : page.kind === 'end' ? 'The end' : '';
  if (side) {
    const index = side === 'left' ? 2 * spread - 1 : 2 * spread;
    const page = pages[index];
    return page.kind === 'endpaper' ? 'Endpaper' : `Page ${index} · ${name(page)}`;
  }
  const left = pages[2 * spread - 1];
  if (left.kind === 'spread') {
    const { chapter, spread: open } = left;
    const name = open.right ? `${headName(open)} & ${headName(open.right)}` : headName(open);
    const title = chapter.title.toLowerCase() === open.title.toLowerCase() && !open.right ? open.title : `${chapter.title}: ${name}`;
    return [`Pages ${2 * spread - 1}–${2 * spread}`, title].filter(Boolean).join(' · ');
  }
  return [name(left), name(pages[2 * spread])].filter(Boolean).join(' · ');
}

/** A page's title, said as a page that carries on from the last one says it */
const headName = (head) => (head.continued ? `${head.title}, continued` : head.title);

// Kept as it is from one turn to the next: a turn changes which pages show, not the pages
const Page = memo(function Page({ page, number, volume, chapters, shapes, near, hrefOf, onJump }) {
  // (a thing being edited goes by its editor's name: a copy can share its picture's id)
  const items = (list) => list.map((item, i) => <ScrapbookItem key={item.__key ?? item.id ?? `${item.type}-${i}`} item={item} shape={shapes[item.id]} near={near} />);
  switch (page.kind) {
    case 'cover':
      return (
        <div className="scrapbook__cloth" style={{ '--cloth': volume.cover }}>
          {/* Its name on a label, as the site's pages have theirs (CrateSticker): the name in
              marker on one block, a note in felt-tip on another under it */}
          {volume.label !== false && (
            <h2 className="scrapbook__cover-title">
              <span className="scrapbook__label">
                <span className="scrapbook__label-name">{volume.label?.name ?? 'scrapbook'}</span>
                <span className="scrapbook__label-note">{volume.label?.note ?? 'the long version'}</span>
              </span>
            </h2>
          )}
          {/* Stickers, as on a laptop */}
          {items(volume.extras.cover ?? [])}
        </div>
      );
    case 'contents':
      return (
        <Paper number={number}>
          {items(volume.extras.contents)}
          <h2 className="scrapbook__heading">index</h2>
          <ol className="scrapbook__contents">
            {chapters.map(({ chapter, opens, spreads }) => (
              <li key={chapter.slug} style={offTrue(chapter.slug, 2.2, 3)}>
                {/* A link that turns the book to the chapter */}
                <a
                  href={hrefOf(opens)}
                  className="scrapbook__entry"
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                    event.preventDefault();
                    event.stopPropagation();
                    onJump(opens);
                  }}
                >
                  <span className="scrapbook__entry-title">
                    <Hand>{chapter.title}</Hand>
                  </span>
                  <span className="scrapbook__entry-dots" aria-hidden="true" />
                  <span className="scrapbook__entry-pages">
                    p. {2 * opens - 1}
                    –{2 * (opens + spreads - 1)}
                  </span>
                </a>
              </li>
            ))}
          </ol>
          {/* At the foot of the index, the site's pages outside the book: plain links, which leave it */}
          <p className="scrapbook__elsewhere" style={offTrue('elsewhere', 2, 3)}>
            <span className="scrapbook__elsewhere-note">
              <Hand>outside the book:</Hand>
            </span>
            {ELSEWHERE.map(({ href, name, reload }) => (
              <a key={href} href={href} className="scrapbook__elsewhere-link" data-astro-reload={reload || undefined}>
                <Hand>{name}</Hand>
              </a>
            ))}
          </p>
        </Paper>
      );
    case 'intro':
      return (
        <Paper number={number}>
          {/* Who keeps it, in a photo, and what's in it, a topic to each section (in the data) */}
          <p className="scrapbook__tag" data-note="date" style={{ '--tilt': '-4deg' }}>
            updated {volume.updated}
          </p>
          {items(volume.extras.intro)}
        </Paper>
      );
    case 'spread': {
      const { spread, chapter, side, first } = page;
      // A spread's title says its chapter too, when it's not the chapter's own name
      const kicker = spread.title.toLowerCase() !== chapter.title.toLowerCase() && chapter.title;
      const head = side === 'right' && spread.right ? spread.right : spread;
      // A chapter starts on a sheet of cardstock in its tab's colour, stuck over the page
      // (a spread without a title is bare paper: no heading, no card)
      const opener = first && side === 'left' && Boolean(spread.title);
      return (
        <Paper number={number} card={opener && chapter.tab ? { color: chapter.tab.color, seed: chapter.slug } : undefined}>
          {/* The spread's title on the left page, and the right page's own, if it has one */}
          {head.title && (side === 'left' || spread.right) && (
            <header
              className="scrapbook__chapter"
              data-minor={!opener || undefined}
              data-opener={opener || undefined}
              // (in the editor: picked and moved as a whole, words under it and all)
              data-edit={spread.__head ? `head.${spread.__head}.${side}` : undefined}
              style={{
                ...offTrue(head.title, 3, 2),
                ...(head.titleAt && { translate: `calc(var(--pu) * ${head.titleAt.x}) calc(var(--pu) * ${head.titleAt.y})` }),
              }}
            >
              {side === 'left' && kicker && !head.continued && <p className="scrapbook__chapter-kicker">{kicker}</p>}
              {/* A part too big for one page carries on: the next says so, in a line, not a title */}
              {head.continued ? (
                <h2 className="scrapbook__chapter-cont">
                  <Hand>{`${head.title}, continued`}</Hand>
                </h2>
              ) : (
                <h2 className="scrapbook__chapter-title">
                  <span className="scrapbook__chapter-name" style={opener ? highlighter(chapter.slug) : undefined}>
                    {head.title}
                  </span>
                </h2>
              )}
              {head.subtitle && !head.continued && (
                <p className="scrapbook__chapter-sub" style={offTrue(head.subtitle, 2.4, 3)}>
                  <Hand>{head.subtitle}</Hand>
                </p>
              )}
              {/* Words without a place of their own flow under the title */}
              {items(spread.items.filter((item) => item.page === side && flows(item)))}
            </header>
          )}
          {items(spread.items.filter((item) => item.page === side && !flows(item)))}
        </Paper>
      );
    }
    case 'back':
      return (
        <div className="scrapbook__cloth" style={{ '--cloth': volume.cover }} />
      );
    default:
      return null;
  }
});

/**
 * A sheet of coloured cardstock stuck over a chapter's first page: cut by hand, a little
 * crooked, hanging over the page's outer edge, and taped down. Seeded, so it's the same on
 * every visit.
 */
function Cardstock({ seed }) {
  const random = seeded(`card ${seed}`);
  const jitter = (spread) => ((random() - 0.5) * spread).toFixed(2);
  // Each corner and the middle of each edge a little off true, as scissors leave them
  const points = [
    [jitter(1.6), jitter(0.8)],
    [48 + +jitter(10), jitter(0.6)],
    [100 + +jitter(1.4), jitter(0.8)],
    [100 + +jitter(1), 50 + +jitter(10)],
    [100 + +jitter(1.6), 100 + +jitter(0.8)],
    [52 + +jitter(10), 100 + +jitter(0.6)],
    [jitter(1.6), 100 + +jitter(0.8)],
    [jitter(1), 50 + +jitter(10)],
  ];
  return (
    <span
      className="scrapbook__card"
      aria-hidden="true"
      style={{
        '--tilt': `${jitter(1.8)}deg`,
        '--tape': `${(30 + random() * 40).toFixed(1)}%`,
        '--tape-tilt': `${jitter(12)}deg`,
        '--cut': `polygon(${points.map(([x, y]) => `${x}% ${y}%`).join(', ')})`,
      }}
    >
      <span className="scrapbook__card-stock" />
    </span>
  );
}

/**
 * A stroke of fluorescent highlighter, as a picture behind a title (the yellow the book marks
 * words with): see-through ink in a band a little taller than the letters, going slightly
 * uphill, slanted at its ends where the chisel tip went down and lifted, darker where it
 * rested and where it went back over, and streaky along its length where the felt ran dry.
 */
const HIGHLIGHTER = '#ffe33b';

function highlighter(seed) {
  const random = seeded(`highlighter ${seed}`);
  const r = (min, max) => +(min + random() * (max - min)).toFixed(1);
  const rise = r(1.5, 3.5);
  const top = r(4, 7);
  const bottom = r(33, 36);
  // The chisel tip's slant at each end: its foot further left than its head
  const start = { head: r(10, 15), foot: r(1, 4) };
  const end = { head: r(194, 198), foot: r(185, 190) };
  const band = [
    `M${start.foot} ${bottom + rise}`,
    `L${start.head} ${top + rise}`,
    `C70 ${r(top + rise - 2, top + rise + 1)} 130 ${r(top - 1, top + 1)} ${end.head} ${top - rise / 2}`,
    `L${end.foot} ${bottom - rise / 2}`,
    `C130 ${r(bottom - 1, bottom + 1)} 70 ${r(bottom + rise - 1, bottom + rise + 1)} ${start.foot} ${bottom + rise}Z`,
  ].join(' ');
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 44' preserveAspectRatio='none'>
<filter id='h' x='-4%' y='-30%' width='108%' height='160%' color-interpolation-filters='sRGB'>
<feTurbulence type='fractalNoise' baseFrequency='0.006 0.55' numOctaves='2' seed='${Math.round(random() * 99)}' result='streaks'/>
<feColorMatrix in='streaks' type='matrix' values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.6 0 -0.55' result='dry'/>
<feComposite in='SourceGraphic' in2='dry' operator='in' result='ink'/>
<feTurbulence type='fractalNoise' baseFrequency='0.08 0.25' numOctaves='2' seed='${Math.round(random() * 99)}' result='bleed'/>
<feDisplacementMap in='ink' in2='bleed' scale='4' xChannelSelector='R' yChannelSelector='G'/>
</filter>
<g filter='url(#h)' fill='${HIGHLIGHTER}'>
<path d='${band}' fill-opacity='0.85'/>
<path d='M${start.foot} ${bottom + rise} L${start.head} ${top + rise} L${start.head + 7} ${top + rise} L${start.foot + 6} ${bottom + rise}Z' fill-opacity='0.5'/>
<path d='M${end.head - 6} ${top - rise / 2} L${end.head} ${top - rise / 2} L${end.foot} ${bottom - rise / 2} L${end.foot - 5} ${bottom - rise / 2}Z' fill-opacity='0.45'/>
<path d='M${r(60, 110)} ${top + 1} L${r(130, 160)} ${top} L${r(128, 158)} ${r(14, 20)} L${r(58, 108)} ${r(15, 21)}Z' fill-opacity='0.3'/>
</g></svg>`;
  return { backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")` };
}

/** Words with no place of their own, which flow under a spread's title */
const flows = (item) => item.type === 'text' && item.y == null;

function Paper({ number, card, children }) {
  return (
    <div className="scrapbook__paper" data-card={card ? '' : undefined} style={card ? { '--card': card.color } : undefined}>
      {card && <Cardstock seed={card.seed} />}
      {children}
      {number > 0 && <span className="scrapbook__folio">{number}</span>}
    </div>
  );
}
