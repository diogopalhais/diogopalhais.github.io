/**
 * The scrapbook's editor, in dev only (Scrapbook.jsx loads it under `pnpm dev`, from the
 * "edit" word under the book; it never ships). While it's on:
 *
 *   - a click on a thing on the open pages (or the cover) picks it; a drag moves it, onto the
 *     other open page too when it's let go over it
 *   - the picked thing's corner handle sizes it, the handle over it tilts it (Shift: 5° steps)
 *   - a picture's label is dragged on its own; the panel puts it under or over the picture
 *   - a page's heading is picked and dragged as a thing is (the words under it go with it);
 *     the panel changes its title and the words written under it
 *   - the panel at the bottom left adds a new thing to the page last clicked, copies, layers or
 *     takes out the picked one, and changes its numbers, words and colour (the book's own
 *     colours, or any)
 *   - words: buttons over their field highlight, thicken, underline, cross out, ring or link
 *     what's selected (EditorWords.jsx); a font, a side to line up on, the room between lines
 *     and the highlighter's colour are for the whole thing. A double click on a thing goes to
 *     its words. Words that flow under a page's title are picked and changed, not moved
 *   - a link for the whole thing, a picture or words: where a click on it goes
 *   - "picture" opens the library: every picture in the book, the images and stickers in
 *     their folders not in it yet (their small copies are made as it saves), and the logos;
 *     and uploads a picture (a click on "Upload", dropped on the library, or pasted with ⌘V
 *     anywhere but a text field), which the dev server keeps compressed and puts on the page
 *     last clicked
 *   - keys: arrows nudge (Shift: 5), Delete takes out, Esc lets go, ⌘Z undoes, ⌘D copies,
 *     ] and [ bring forward and send back, ⌘S saves
 *
 * Save sends what changed, page by page (the spreads, the cover, the index), to the dev server (scripts/scrapbook-editor/
 * save.mjs), which writes it into src/data/scrapbook.ts, changing only that; the page then
 * reloads with the file, still editing. A page turns with the words under the book or its tabs.
 *
 * Places are in percent of the page's width, as in the file (a page is 100 wide, 143 tall).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Choice, LinkField, Words } from './EditorWords.jsx';
import { linkTo } from './links.js';
import './ScrapbookEditor.css';

// What the panel can add, as the file writes them
const NEW = {
  text: { type: 'text', text: 'new words', w: 40, tilt: -2, size: 5.6 },
  note: { type: 'note', text: 'a note', color: '#ead256', w: 30, tilt: -4 },
  label: { type: 'label', text: 'a label', color: '#f3ead2', w: 40, tilt: 2 },
  receipt: { type: 'receipt', title: 'a list', lines: ['one thing', 'another'], w: 44, tilt: 2, size: 5.2 },
  tape: { type: 'tape', pattern: 'plain', color: '#e6d6a6', w: 22, tilt: 6 },
  star: { type: 'doodle', shape: 'star', color: '#c8382c', w: 12, tilt: 8 },
  arrow: { type: 'doodle', shape: 'arrow', color: '#c8382c', w: 14, tilt: -30 },
};

// The things that come in a colour
const COLOURED = new Set(['note', 'label', 'tape', 'tag', 'ticket', 'mark', 'doodle', 'marker', 'drawing', 'text']);

// The things with words in a size of their own (size: in page units, as x and w are)
const SIZED = new Set(['text', 'note', 'label', 'receipt']);

// The things whose words can be marked and set in another font
const SET = new Set(['text', 'note', 'label', 'receipt']);

// The things a click goes through, or that have links of their own
const UNLINKED = new Set(['tape', 'marker', 'live']);

const FONTS = [
  ['hand', 'Hand', 'hand'],
  ['marker', 'Marker', 'marker'],
  ['typed', 'Typed', 'typed'],
  ['print', 'Print', 'print'],
];
const SIDES = [
  ['left', 'Left'],
  ['center', 'Centre'],
  ['right', 'Right'],
];

// Words that flow under a page's title: their place is the page's, not their own
const flows = (item) => item?.type === 'text' && item.y == null;

const half = (value) => Math.round(value * 2) / 2;

/**
 * Where a thing is drawn in its page: the page (what it's placed in) and its box there. An
 * SVG (a doodle, a logo, a disc) has no offsetParent or offset sizes, so it's read from its
 * style: left and top as placed, and the size it's drawn at. A page's heading is moved from
 * its place by translate, which the offsets leave out, so it's added.
 */
function placeOf(element) {
  if (element.offsetParent) {
    const [dx = 0, dy = 0] = (getComputedStyle(element).translate.match(/-?[\d.]+(?=px)/g) ?? []).map(Number);
    return { paper: element.offsetParent, left: element.offsetLeft + dx, top: element.offsetTop + dy, width: element.offsetWidth, height: element.offsetHeight };
  }
  let paper = element.parentElement;
  while (paper && getComputedStyle(paper).position === 'static') paper = paper.parentElement;
  if (!paper) return null;
  const style = getComputedStyle(element);
  return { paper, left: parseFloat(style.left), top: parseFloat(style.top), width: parseFloat(style.width), height: parseFloat(style.height) };
}
// A new picture's tilt: never straight, as if stuck in by hand
const askew = () => (Math.random() < 0.5 ? -1 : 1) * Math.round(2 + Math.random() * 7);
const own = (key) => !key.startsWith('__') && key !== 'mark';

/**
 * Every list of things in the book, with where it is in the file: each spread's (by chapter
 * and spread number), and the lists in extras (the cover's stickers, the index page's things
 * and the first page's), by name
 */
function lists(volume) {
  const all = [];
  volume.chapters.forEach((chapter, ci) => chapter.spreads.forEach((spread, si) => all.push({ where: { chapter: ci, spread: si }, items: spread.items })));
  for (const [extra, items] of Object.entries(volume.extras)) all.push({ where: { extra }, items });
  return all;
}

const same = (a, b) => a.extra === b.extra && a.chapter === b.chapter && a.spread === b.spread;
const listAt = (volume, where) => lists(volume).find((list) => same(list.where, where)).items;

/** Where a thing is in the book: its list, and its place in it */
function locate(volume, key) {
  for (const { where, items } of lists(volume)) {
    const ii = items.findIndex((item) => item.__key === key);
    if (ii >= 0) return { where, ii, item: items[ii] };
  }
  return null;
}

/** The book with one of its lists of things changed */
function withItems(volume, where, change) {
  if (where.extra) return { ...volume, extras: { ...volume.extras, [where.extra]: change(volume.extras[where.extra]) } };
  return {
    ...volume,
    chapters: volume.chapters.map((chapter, c) =>
      c !== where.chapter ? chapter : { ...chapter, spreads: chapter.spreads.map((spread, s) => (s !== where.spread ? spread : { ...spread, items: change(spread.items) })) },
    ),
  };
}

/**
 * A page's heading, by its key (head.<chapter>.<spread>.<left|right>): its words, and how far
 * it's moved from its place (titleAt), as x and y, as a thing's place is. Not a thing: it's
 * the spread's own (the left page's) or its right's.
 */
const HEAD = /^head\.(\d+)\.(\d+)\.(left|right)$/;
function headAt(volume, key) {
  const match = HEAD.exec(key ?? '');
  if (!match) return null;
  const [chapter, spread, side] = [Number(match[1]), Number(match[2]), match[3]];
  const sheet = volume.chapters[chapter]?.spreads[spread];
  const head = side === 'right' ? sheet?.right : sheet;
  if (!head) return null;
  return { head: { chapter, spread, side }, item: { type: 'heading', title: head.title, subtitle: head.subtitle, x: head.titleAt?.x ?? 0, y: head.titleAt?.y ?? 0, page: side } };
}

/** The book with a heading's words or place changed (a place back at 0, 0 is no titleAt) */
function withHead(volume, { chapter, spread, side }, values) {
  const change = (head) => {
    const next = { ...head };
    if ('title' in values) next.title = values.title;
    if ('subtitle' in values) next.subtitle = values.subtitle;
    if ('x' in values || 'y' in values) {
      const x = values.x ?? head.titleAt?.x ?? 0;
      const y = values.y ?? head.titleAt?.y ?? 0;
      if (x || y) next.titleAt = { x, y };
      else delete next.titleAt;
    }
    return next;
  };
  return {
    ...volume,
    chapters: volume.chapters.map((sheets, c) =>
      c !== chapter ? sheets : { ...sheets, spreads: sheets.spreads.map((sheet, s) => (s !== spread ? sheet : side === 'right' ? { ...sheet, right: change(sheet.right) } : change(sheet))) },
    ),
  };
}

/** What changed in a heading, as save.mjs takes it (null: taken out), or null for nothing;
    the right page's subtitle may be none, so an empty one is taken out */
function headChanges(now, was, optional = false) {
  const changes = {};
  for (const key of ['title', 'subtitle', 'titleAt']) {
    const value = key === 'subtitle' && optional && now?.[key] === '' ? undefined : now?.[key];
    if (JSON.stringify(value) !== JSON.stringify(was?.[key])) changes[key] = value ?? null;
  }
  return Object.keys(changes).length ? changes : null;
}

/** The list of things a page shows, for adding to it: a spread's, or the cover's, index's or first page's */
const listOf = (page) => (page?.kind === 'spread' ? { chapter: page.ci, spread: page.si } : ['cover', 'contents', 'intro'].includes(page?.kind) ? { extra: page.kind } : null);

/** What changed, list by list, as save.mjs takes it */
function changesOf(draft, original) {
  const spreads = [];
  for (const { where, items: now } of lists(draft)) {
    const before = listAt(original, where);
    // A spread's headings, the left page's and the right's
    const sheet = where.extra ? null : draft.chapters[where.chapter].spreads[where.spread];
    const was = where.extra ? null : original.chapters[where.chapter].spreads[where.spread];
    const heads = sheet && { left: headChanges(sheet, was), right: sheet.right ? headChanges(sheet.right, was.right, true) : null };
    for (const side of ['left', 'right']) if (heads && !heads[side]) delete heads[side];
    let dirty = now.length !== before.length;
    const items = now.map((item, i) => {
      if (item.__src == null) {
        dirty = true;
        return { src: null, item: Object.fromEntries(Object.entries(item).filter(([key]) => own(key))) };
      }
      if (item.__src !== i) dirty = true;
      const was = before[item.__src];
      const changes = {};
      for (const key of new Set([...Object.keys(was), ...Object.keys(item)].filter(own))) {
        // (a value taken out is sent as null: JSON has no undefined)
        if (JSON.stringify(was[key]) !== JSON.stringify(item[key])) changes[key] = item[key] ?? null;
      }
      if (Object.keys(changes).length) dirty = true;
      return { src: item.__src, changes };
    });
    // (the list only when it changed: without it, save.mjs leaves it as it is)
    const headed = heads && Object.keys(heads).length;
    if (dirty || headed) spreads.push({ ...where, ...(dirty && { items }), ...(headed && { heads }) });
  }
  return spreads;
}

export default function ScrapbookEditor({ stageRef, draft, setDraft, original, forEditing, open, onDone }) {
  const [selected, setSelected] = useState(null);
  const [box, setBox] = useState(null);
  const [status, setStatus] = useState('');
  const history = useRef([]);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const drag = useRef(null);
  const made = useRef(0);
  // The open pages (for the stage's listeners, which outlive a render), and the one last
  // clicked, by its number in the book: new things go on it
  const openRef = useRef(open);
  openRef.current = open;
  const aim = useRef(null);
  // What can go in (from the dev server): the file's colours, pictures, images not used yet, logos
  const [library, setLibrary] = useState(null);
  const [shelf, setShelf] = useState(null);
  const [search, setSearch] = useState('');
  useEffect(() => {
    fetch('/__scrapbook/library')
      .then((response) => response.json())
      .then(setLibrary)
      .catch(() => setStatus("The library didn't load"));
  }, []);
  const palette = useMemo(() => {
    const seen = new Map();
    for (const colour of library?.palette ?? []) if (!seen.has(colour.value)) seen.set(colour.value, colour);
    return [...seen.values()];
  }, [library]);

  const changes = useMemo(() => changesOf(draft, original), [draft, original]);
  // A thing, or a page's heading (picked.head)
  const picked = selected ? (locate(draft, selected) ?? headAt(draft, selected)) : null;

  // Every change can be undone
  const commit = useCallback(
    (next) => {
      history.current = [...history.current.slice(-99), draftRef.current];
      setDraft(next);
    },
    [setDraft],
  );
  const update = useCallback(
    (key, values) => {
      const heading = headAt(draftRef.current, key);
      if (heading) return commit(withHead(draftRef.current, heading.head, values));
      const at = locate(draftRef.current, key);
      if (!at) return;
      commit(withItems(draftRef.current, at.where, (items) => items.map((item) => (item.__key === key ? { ...item, ...values } : item))));
    },
    [commit],
  );
  const undo = useCallback(() => {
    const last = history.current.pop();
    if (last) setDraft(last);
  }, [setDraft]);

  // The thing as drawn on an open page
  const elementOf = useCallback(
    (key) => stageRef.current?.querySelector(`.scrapbook__face[data-current] [data-edit="${key}"]`) ?? null,
    [stageRef],
  );

  // The selection's box: over the thing, in its page, at its tilt
  const measure = useCallback(() => {
    const element = selected && elementOf(selected);
    const place = element && placeOf(element);
    if (!place) return setBox(null);
    const tilt = parseFloat(getComputedStyle(element).rotate) || 0;
    setBox((current) => {
      const next = { ...place, tilt };
      return current && Object.keys(next).every((key) => current[key] === next[key]) ? current : next;
    });
  }, [selected, elementOf]);
  useEffect(() => {
    measure();
    // (again as pictures load and pages finish turning)
    const timer = window.setInterval(measure, 300);
    return () => window.clearInterval(timer);
  }, [measure, draft, open]);

  // Put in, copy, layer, take out
  const add = (kind, thing = NEW[kind]) => {
    // On the page last clicked when it takes things, else the right, else the left (the cover
    // is a right page)
    const aimed = aim.current === open.leftIndex ? open.left : aim.current === open.rightIndex ? open.right : null;
    const page = [aimed, open.right, open.left].find((candidate) => listOf(candidate));
    if (!page) return setStatus('Nothing on these pages takes things');
    const n = (made.current += 1);
    const key = `new.${n}`;
    // Each new one a little off the last, so a few put in at once don't hide each other
    const item = { ...thing, page: page.side ?? (page === open.right ? 'right' : 'left'), x: 22 + ((n * 11) % 33), y: 40 + ((n * 17) % 50), __key: key, __src: null };
    commit(withItems(draftRef.current, listOf(page), (items) => [...items, item]));
    setSelected(key);
  };
  // From the library: a picture (its small copy, until saved, made here) or a logo
  const addPicture = (picture) => {
    const { id, src, title, kind, note, fix, preview } = picture;
    const sticker = kind === 'cutout' || kind === 'ink';
    add('picture', { type: 'picture', id, src, title, ...(note && { note }), kind, ...(fix && { fix }), w: sticker ? 18 : 34, tilt: askew(), ...(preview && { __preview: preview }) });
  };
  // Uploaded: compressed and kept by the dev server, listed with the rest, and put on the page
  const uploadPictures = async (files) => {
    for (const file of files) {
      if (!file.type.startsWith('image/') && !/\.(heic|heif)$/i.test(file.name)) {
        setStatus(`${file.name} isn't a picture`);
        continue;
      }
      setStatus(`Uploading ${file.name}…`);
      try {
        const response = await fetch(`/__scrapbook/upload?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file });
        const result = await response.json();
        if (!result.ok) throw new Error(result.error);
        const { picture } = result;
        setLibrary((current) => ({ ...current, unused: [picture, ...current.unused] }));
        addPicture(picture);
        const kb = (bytes) => `${Math.max(1, Math.round(bytes / 1024)).toLocaleString()} KB`;
        setStatus(`${file.name}: ${kb(picture.from)} compressed to ${kb(picture.size)}, kept as ${picture.src}`);
      } catch (error) {
        setStatus(`${file.name} wasn't uploaded: ${error.message}`);
      }
    }
  };
  const addLogo = ({ brand, name, mark }) => add('logo', { type: 'logo', brand, name, look: 'round', w: 7, tilt: askew(), mark });

  const duplicate = () => {
    if (!picked || picked.head) return;
    const key = `new.${(made.current += 1)}`;
    const copy = { ...picked.item, x: picked.item.x + 3, y: (picked.item.y ?? 0) + 3, __key: key, __src: null };
    commit(withItems(draftRef.current, picked.where, (items) => [...items.slice(0, picked.ii + 1), copy, ...items.slice(picked.ii + 1)]));
    setSelected(key);
  };
  const remove = () => {
    if (!picked || picked.head) return;
    commit(withItems(draftRef.current, picked.where, (items) => items.filter((item) => item.__key !== selected)));
    setSelected(null);
  };
  // Later in the list is on top
  const layer = (step) => {
    if (!picked || picked.head) return;
    commit(
      withItems(draftRef.current, picked.where, (items) => {
        const list = items.filter((item) => item.__key !== selected);
        const at = Math.max(0, Math.min(list.length, picked.ii + step));
        return [...list.slice(0, at), picked.item, ...list.slice(at)];
      }),
    );
  };

  const save = useCallback(async () => {
    const spreads = changesOf(draftRef.current, original);
    if (!spreads.length) return setStatus('Nothing to save');
    // A picture new to the book has its small copy made as it saves
    const making = lists(draftRef.current).some(({ items }) => items.some((item) => item.__preview));
    setStatus(making ? 'Making the new pictures and saving…' : 'Saving…');
    try {
      const response = await fetch('/__scrapbook/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ spreads }) });
      const result = await response.json();
      if (!result.ok) throw new Error(result.error);
      // The dev server reloads the page with the file; editing carries on after it
      setStatus('Saved. Reloading…');
      window.setTimeout(() => location.reload(), 600);
    } catch (error) {
      setStatus(`Not saved: ${error.message}`);
    }
  }, [original]);

  const discard = () => {
    if (!changes.length || window.confirm('Throw away the changes not saved?')) {
      history.current = [];
      setSelected(null);
      setDraft(forEditing(original));
    }
  };
  const done = () => {
    if (!changes.length || window.confirm('Stop editing and throw away the changes not saved?')) onDone();
  };

  // The stage's clicks are the editor's while it's on: pick, move, size, tilt; no page turns
  // and no links followed (the tabs still turn to their chapter)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.dataset.sbe = '';
    const ours = (event) => !event.target.closest?.('.scrapbook__tab');

    const onDown = (event) => {
      if (event.button !== 0 || !ours(event)) return;
      event.stopPropagation();
      event.preventDefault();
      // What's under the pointer, as the book reads it (Chrome's own hit test is off in 3D)
      const under = document.elementsFromPoint(event.clientX, event.clientY).filter((element) => stage.contains(element));
      const handle = under.find((element) => element.dataset?.sbeHandle)?.dataset.sbeHandle;
      const thing = handle ? null : under.map((element) => element.closest('[data-edit]')).find((element) => element?.closest('.scrapbook__face[data-current]'));
      const key = handle ? selected : thing?.dataset.edit;
      // The page clicked, picked thing or not, is where new things go
      const face = under.find((element) => element.matches?.('.scrapbook__face[data-current]'));
      if (face) aim.current = Number(face.dataset.index);
      // A picture's label, held: it moves on its own
      const caption = handle ? null : under.find((element) => element.matches?.('.sbi-caption') && element.closest('[data-edit]') === thing);
      if (!key) return setSelected(null);
      setSelected(key);
      const element = elementOf(key) ?? thing;
      const at = locate(draftRef.current, key) ?? headAt(draftRef.current, key);
      if (!element || !at) return;
      const paper = placeOf(element)?.paper;
      // (words that flow under a title are picked, not moved)
      if (!paper || flows(at.item)) return;
      // Screen pixels to a page's percent: the page's width, as drawn, over 100
      const unit = paper.getBoundingClientRect().width / 100;
      const rect = element.getBoundingClientRect();
      drag.current = {
        mode: handle ?? (caption ? 'label' : 'move'),
        key,
        // (a heading is moved from its place by translate: its place is in the page's CSS)
        heading: Boolean(at.head),
        element,
        caption,
        unit,
        from: { x: event.clientX, y: event.clientY },
        start: { x: at.item.x ?? 0, y: at.item.y ?? 0, w: at.item.w ?? 10, tilt: at.item.tilt ?? 0, labelX: at.item.labelX ?? 0, labelY: at.item.labelY ?? 0 },
        centre: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
        values: null,
      };
    };

    const onMove = (event) => {
      const current = drag.current;
      if (!current) return;
      const dx = event.clientX - current.from.x;
      const dy = event.clientY - current.from.y;
      if (!current.values && Math.hypot(dx, dy) < 3) return;
      const { start, unit, element } = current;
      let values;
      if (current.mode === 'move') values = { x: half(start.x + dx / unit), y: half(start.y + dy / unit) };
      else if (current.mode === 'label') values = { labelX: half(start.labelX + dx / unit), labelY: half(start.labelY + dy / unit) };
      else if (current.mode === 'size') {
        const turn = (start.tilt * Math.PI) / 180;
        values = { w: Math.max(2, half(start.w + (dx * Math.cos(turn) + dy * Math.sin(turn)) / unit)) };
      } else {
        const angle = (Math.atan2(event.clientY - current.centre.y, event.clientX - current.centre.x) * 180) / Math.PI + 90;
        let tilt = Math.round(((angle + 540) % 360) - 180);
        if (event.shiftKey) tilt = Math.round(tilt / 5) * 5;
        values = { tilt };
      }
      current.values = values;
      // Drawn at once, saved to the book when let go
      if ('x' in values && current.heading) element.style.translate = `calc(var(--pu) * ${values.x}) calc(var(--pu) * ${values.y})`;
      else if ('x' in values) {
        element.style.left = `calc(var(--pu) * ${values.x})`;
        element.style.top = `calc(var(--pu) * ${values.y})`;
      }
      if ('w' in values) for (const target of [element, element.querySelector('.sbi')]) target?.style.setProperty('--w', values.w);
      if ('tilt' in values) element.style.setProperty('--tilt', `${values.tilt}deg`);
      if ('labelX' in values) {
        current.caption.style.setProperty('--lx', values.labelX);
        current.caption.style.setProperty('--ly', values.labelY);
      }
      measure();
    };

    /**
     * A thing let go over the other open page goes onto it, where it was let go: its side
     * (and its list, when the two pages keep theirs apart, as the index and first page do),
     * and its place counted from that page. Each page hides what's past its edges, so
     * without this it would be lost there. True when it went (or couldn't, and went back).
     */
    const across = (current) => {
      const from = current.element.closest('.scrapbook__face');
      const drawn = current.element.getBoundingClientRect();
      const x = drawn.left + drawn.width / 2;
      const y = drawn.top + drawn.height / 2;
      const onto = [...stage.querySelectorAll('.scrapbook__face[data-current]')].find((face) => {
        const r = face.getBoundingClientRect();
        return x >= r.left && x < r.right && y >= r.top && y < r.bottom;
      });
      if (!from || !onto || onto === from) return false;
      const { left, right, leftIndex, rightIndex } = openRef.current;
      const index = Number(onto.dataset.index);
      const page = index === leftIndex ? left : index === rightIndex ? right : null;
      const where = listOf(page);
      const at = locate(draftRef.current, current.key);
      if (!where || !at) {
        current.element.style.left = `calc(var(--pu) * ${current.start.x})`;
        current.element.style.top = `calc(var(--pu) * ${current.start.y})`;
        setStatus("That page doesn't take things");
        return true;
      }
      const a = from.getBoundingClientRect();
      const b = onto.getBoundingClientRect();
      const values = {
        x: half(current.values.x + (a.left - b.left) / current.unit),
        y: half(current.values.y + (a.top - b.top) / current.unit),
        page: page.side ?? (page === right ? 'right' : 'left'),
      };
      aim.current = index;
      if (same(at.where, where)) update(current.key, values);
      // (new to that list: saved as a thing put in there, and taken out of the other)
      else commit(withItems(withItems(draftRef.current, at.where, (items) => items.filter((item) => item.__key !== current.key)), where, (items) => [...items, { ...at.item, ...values, __src: null }]));
      return true;
    };

    const onUp = () => {
      const current = drag.current;
      drag.current = null;
      if (!current?.values) return;
      if (current.mode === 'move' && !current.heading && across(current)) return;
      update(current.key, current.values);
    };

    const onClick = (event) => {
      if (!ours(event)) return;
      event.stopPropagation();
      event.preventDefault();
    };

    // A double click goes to the thing's words, all of them selected
    const onDouble = (event) => {
      if (!ours(event)) return;
      const words = document.querySelector('.sbe-panel [data-sbe-words]');
      words?.focus();
      words?.select();
    };

    stage.addEventListener('dblclick', onDouble, true);
    stage.addEventListener('pointerdown', onDown, true);
    stage.addEventListener('click', onClick, true);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      delete stage.dataset.sbe;
      stage.removeEventListener('dblclick', onDouble, true);
      stage.removeEventListener('pointerdown', onDown, true);
      stage.removeEventListener('click', onClick, true);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [stageRef, selected, elementOf, measure, update, commit]);

  // A picture pasted (⌘V, a photo copied from Photos, a browser or a screenshot) is uploaded as
  // one chosen from the computer is; pasted into a text field, it's that field's
  useEffect(() => {
    const onPaste = (event) => {
      if (event.target.closest?.('input, textarea, select, [contenteditable]')) return;
      const pictures = [...(event.clipboardData?.files ?? [])].filter((file) => file.type.startsWith('image/'));
      if (!pictures.length) return;
      event.preventDefault();
      // (a pasted picture is called image.png: named for the day instead, so it says where it came from)
      const day = new Date().toISOString().slice(0, 10);
      uploadPictures(pictures.map((file) => new File([file], `pasted-${day}.${file.type.split('/')[1]?.replace('jpeg', 'jpg') ?? 'png'}`, { type: file.type })));
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  // Keys (before the book's own: the arrows nudge here instead of turning the page)
  useEffect(() => {
    const onKey = (event) => {
      const typing = event.target.closest?.('input, textarea, select');
      const command = event.metaKey || event.ctrlKey;
      if (command && event.key === 's') {
        event.preventDefault();
        save();
        return;
      }
      if (typing) return;
      if (command && event.key === 'z') {
        event.preventDefault();
        undo();
      } else if (command && event.key === 'd' && picked) {
        event.preventDefault();
        duplicate();
      } else if (event.key === 'Escape') setSelected(null);
      else if (!picked || command) return;
      else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        remove();
      } else if (event.key === ']' || event.key === '[') layer(event.key === ']' ? 1 : -1);
      else if (event.key.startsWith('Arrow')) {
        event.preventDefault();
        event.stopPropagation();
        if (flows(picked.item)) return;
        const step = event.shiftKey ? 5 : 0.5;
        const { x = 0, y = 0 } = picked.item;
        const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
        update(selected, { x: half(x + move[0]), y: half(y + move[1]) });
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  // A number or words typed into the panel
  const field = (key, kind = 'number', name = key) => {
    const value = picked?.item[key];
    if (value === undefined && kind !== 'number') return null;
    return (
      <label className="sbe-field" data-wide={kind === 'text' || undefined}>
        <span>{name}</span>
        {kind === 'text' ? (
          <textarea rows={2} value={value ?? ''} onChange={(event) => update(selected, { [key]: event.target.value })} />
        ) : (
          <input
            type="number"
            step={key === 'tilt' ? 1 : key === 'size' ? 0.1 : key === 'spacing' ? 0.05 : 0.5}
            min={key === 'size' ? 1 : key === 'spacing' ? 0.6 : undefined}
            // (a font size left empty is the thing's own: as its width sets it)
            placeholder={key === 'size' || key === 'spacing' ? 'auto' : undefined}
            value={value ?? ''}
            onChange={(event) =>
              event.target.value !== ''
                ? update(selected, { [key]: Number(event.target.value) })
                : ['size', 'spacing', 'labelX', 'labelY'].includes(key) && update(selected, { [key]: undefined })
            }
          />
        )}
      </label>
    );
  };

  // A colour from the file's own, or any; `none` names what it is when not set
  const swatches = (key, name, none) => {
    const value = picked.item[key];
    return (
      <div className="sbe-field" data-wide role="group" aria-label={name}>
        <span>{name}</span>
        <div className="sbe-swatches">
          {palette.map((colour) => (
            <button
              key={colour.value}
              type="button"
              className="sbe-swatch"
              style={{ background: colour.value }}
              title={colour.name}
              aria-label={colour.name}
              aria-pressed={value?.toLowerCase() === colour.value}
              onClick={() => update(selected, { [key]: colour.value })}
            />
          ))}
          <input
            type="color"
            className="sbe-swatch sbe-swatch--any"
            title="Any colour"
            aria-label="Any colour"
            value={/^#[0-9a-f]{6}$/i.test(value ?? '') ? value : '#000000'}
            onChange={(event) => update(selected, { [key]: event.target.value })}
          />
          {none && value && (
            <button type="button" onClick={() => update(selected, { [key]: undefined })}>
              {none}
            </button>
          )}
        </div>
      </div>
    );
  };

  // The words of a thing, whatever it keeps them in, and how they're set
  const wordFields = () => {
    const { item } = picked;
    const { type } = item;
    const set = SET.has(type);
    const line = (key, name) => (
      <label className="sbe-field" data-wide>
        <span>{name}</span>
        <input type="text" value={item[key] ?? ''} placeholder="none" onChange={(event) => update(selected, { [key]: event.target.value || undefined })} />
      </label>
    );
    const marksIn = (key, name, more) => <Words key={`${selected} ${key}`} label={name} value={item[key]} links={!linkTo(item.href)} onChange={(value) => update(selected, { [key]: value })} {...more} />;
    const words = [item.text, ...(item.lines ?? []), ...(item.list ?? [])].join(' ');
    return (
      <>
        {type === 'text' && line('heading', 'heading')}
        {type === 'note' && line('title', 'heading')}
        {(type === 'receipt' || type === 'ticket' || type === 'picture') && field('title', 'text', type === 'picture' ? 'title, for screen readers' : 'title')}
        {set && 'text' in item && marksIn('text', 'words')}
        {set && item.lines && marksIn('lines', 'lines, one each', { lines: true, rows: 4 })}
        {set && item.list && marksIn('list', 'list, one a line', { lines: true, rows: 4 })}
        {!set && field('text', 'text')}
        {!set && item.lines && (
          <label className="sbe-field" data-wide>
            <span>lines, one each</span>
            <textarea rows={3} value={item.lines.join('\n')} onChange={(event) => update(selected, { lines: event.target.value.split('\n') })} />
          </label>
        )}
        {type === 'receipt' && line('total', 'total')}
        {set && (
          <>
            <Choice label="font" options={FONTS} value={item.font ?? (type === 'label' ? 'marker' : 'hand')} onChange={(font) => update(selected, { font: font === (type === 'label' ? 'marker' : 'hand') ? undefined : font })} />
            <Choice label="line up" options={SIDES} value={item.align ?? 'left'} onChange={(align) => update(selected, { align: align === 'left' ? undefined : align })} />
            {(type === 'text' || type === 'note') && field('spacing', 'number', 'line space')}
            {type === 'text' && (
              <label className="sbe-check">
                <input type="checkbox" checked={Boolean(item.quiet)} onChange={(event) => update(selected, { quiet: event.target.checked || undefined })} />
                small print, lighter
              </label>
            )}
            {/\*\*.+?\*\*/.test(words) && swatches('highlight', 'highlighter', 'yellow')}
          </>
        )}
      </>
    );
  };

  // A picture's label: its words, where it goes, and how far it's moved from there
  const PLACES = [
    ['top-left', '↖', 'Over, from the left'],
    ['top', '↑', 'Over, in the middle'],
    ['top-right', '↗', 'Over, to the right'],
    ['left', '↙', 'Under, from the left'],
    ['center', '↓', 'Under, in the middle'],
    [undefined, '↘', 'Under, to the right'],
  ];
  const labelFields = () => {
    const { label, labelAt, labelX, labelY } = picked.item;
    return (
      <>
        <label className="sbe-field" data-wide>
          <span>label</span>
          <input type="text" value={label ?? ''} placeholder="none" onChange={(event) => update(selected, { label: event.target.value || undefined })} />
        </label>
        {label && (
          <div className="sbe-field" data-wide>
            <span>label place (or drag the label)</span>
            <div className="sbe-places">
              {PLACES.map(([at, arrow, name]) => (
                <button key={name} type="button" title={name} aria-label={name} aria-pressed={labelAt === at} onClick={() => update(selected, { labelAt: at })}>
                  {arrow}
                </button>
              ))}
              {field('labelX', 'number', 'moved x')}
              {field('labelY', 'number', 'moved y')}
              <button type="button" className="sbe-reset" disabled={!labelX && !labelY} onClick={() => update(selected, { labelX: undefined, labelY: undefined })}>
                reset
              </button>
            </div>
          </div>
        )}
      </>
    );
  };

  return (
    <>
      {box &&
        createPortal(
          <div
            className="sbe-box"
            style={{ left: box.left, top: box.top, width: box.width, height: box.height, rotate: `${box.tilt}deg` }}
          >
            {/* (a heading is only moved, and words that flow stay put: their size and lean are the book's) */}
            {!picked?.head && !flows(picked?.item) && (
              <>
                <span className="sbe-handle sbe-handle--size" data-sbe-handle="size" title="Drag to size" />
                <span className="sbe-handle sbe-handle--turn" data-sbe-handle="turn" title="Drag to tilt (Shift: 5° steps)" />
              </>
            )}
          </div>,
          box.paper,
        )}
      {createPortal(
        <div className="sbe-panel" role="region" aria-label="Scrapbook editor">
          <p className="sbe-head">
            <strong>Editing</strong>
            <span>{changes.length ? `changes on ${changes.length} ${changes.length === 1 ? 'page' : 'pages'}` : 'no changes'}</span>
          </p>

          {picked?.head ? (
            <div className="sbe-picked">
              <p className="sbe-what">
                heading
                <span>{picked.head.side} page</span>
              </p>
              <div className="sbe-fields">
                {field('x', 'number', 'moved x')}
                {field('y', 'number', 'moved y')}
                <button type="button" className="sbe-reset" disabled={!picked.item.x && !picked.item.y} onClick={() => update(selected, { x: 0, y: 0 })}>
                  back in place
                </button>
                <label className="sbe-field" data-wide>
                  <span>title</span>
                  <input type="text" value={picked.item.title ?? ''} onChange={(event) => update(selected, { title: event.target.value })} />
                </label>
                <label className="sbe-field" data-wide>
                  <span>under it, by hand</span>
                  <input type="text" value={picked.item.subtitle ?? ''} placeholder="none" onChange={(event) => update(selected, { subtitle: event.target.value })} />
                </label>
              </div>
              {!picked.item.title && <p className="sbe-hint">A page without a title shows no heading: give it one to see it again.</p>}
            </div>
          ) : picked ? (
            <div className="sbe-picked">
              <p className="sbe-what">
                {picked.item.type}
                {picked.item.id ? ` · ${picked.item.id}` : ''}
                {picked.item.shape ? ` · ${picked.item.shape}` : ''}
                <span>{picked.where.extra ? { cover: 'cover', contents: 'index page', intro: 'first page' }[picked.where.extra] : `${picked.item.page} page`}</span>
              </p>
              <div className="sbe-fields">
                {flows(picked.item) ? (
                  <p className="sbe-hint sbe-wide">These words follow the page's title, so they have no place of their own to move.</p>
                ) : (
                  <>
                    {field('x')}
                    {field('y')}
                    {field('w')}
                    {field('tilt')}
                  </>
                )}
                {(SIZED.has(picked.item.type) || 'size' in picked.item) && field('size', 'number', 'font size')}
                {(COLOURED.has(picked.item.type) || 'color' in picked.item) && swatches('color', picked.item.type === 'text' ? 'ink' : 'color', picked.item.type === 'text' && "the pen's own")}
                {wordFields()}
                {picked.item.type === 'picture' && labelFields()}
                {!UNLINKED.has(picked.item.type) && (
                  <LinkField
                    key={selected}
                    value={picked.item.href}
                    onChange={(href) => update(selected, { href })}
                    hint={SET.has(picked.item.type) ? "Links on single words are off while the whole thing is a link." : undefined}
                  />
                )}
              </div>
              <div className="sbe-row">
                <button type="button" onClick={duplicate} title="⌘D">Copy</button>
                <button type="button" onClick={() => layer(1)} title="]">Forward</button>
                <button type="button" onClick={() => layer(-1)} title="[">Back</button>
                <button type="button" onClick={remove} data-danger title="Delete">Delete</button>
              </div>
            </div>
          ) : (
            <p className="sbe-hint">Click a thing on the open pages to pick it. Drag to move, onto the other page too; the corner sizes it, the top handle tilts it. Double click words to change them. A page's title moves and changes the same way. New things, and pictures pasted with ⌘V, go on the page you clicked last.</p>
          )}

          <div className="sbe-row sbe-add">
            <span>Add</span>
            {Object.keys(NEW).map((kind) => (
              <button key={kind} type="button" onClick={() => add(kind)}>
                {kind}
              </button>
            ))}
            <button type="button" onClick={() => setShelf(shelf ? null : 'book')} aria-pressed={Boolean(shelf)} disabled={!library}>
              picture…
            </button>
          </div>

          <div className="sbe-row sbe-foot">
            <button type="button" onClick={undo} disabled={!history.current.length} title="⌘Z">Undo</button>
            <button type="button" onClick={discard} disabled={!changes.length}>Discard</button>
            <button type="button" onClick={done}>Done</button>
            <button type="button" onClick={save} disabled={!changes.length} data-main title="⌘S">Save</button>
          </div>
          {status && <p className="sbe-status">{status}</p>}
        </div>,
        document.body,
      )}
      {shelf && library && createPortal(<Library library={library} shelf={shelf} setShelf={setShelf} search={search} setSearch={setSearch} onPicture={addPicture} onLogo={addLogo} onUpload={uploadPictures} />, document.body)}
    </>
  );
}

/** The pictures and logos there are to put in, by where they come from, with a search */
function Library({ library, shelf, setShelf, search, setSearch, onPicture, onLogo, onUpload }) {
  const [over, setOver] = useState(false);
  const input = useRef(null);
  const shelves = [
    ['book', 'In the book', library.pictures],
    ['unused', 'Not used yet', library.unused],
    ['logos', 'Logos', library.logos],
  ];
  const words = search.trim().toLowerCase();
  const matches = (thing) => !words || [thing.title, thing.name, thing.id, thing.brand, thing.src, thing.note].some((value) => value?.toLowerCase().includes(words));
  const list = shelves.find(([name]) => name === shelf)[2].filter(matches);
  return (
    <div
      className="sbe-library"
      role="dialog"
      aria-label="Pictures to put in"
      data-over={over || undefined}
      onDragOver={(event) => {
        if (![...event.dataTransfer.types].includes('Files')) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={(event) => !event.currentTarget.contains(event.relatedTarget) && setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        onUpload([...event.dataTransfer.files]);
      }}
    >
      <div className="sbe-library__head">
        <div className="sbe-tabs" role="tablist">
          {shelves.map(([name, label, things]) => (
            <button key={name} type="button" role="tab" aria-selected={shelf === name} onClick={() => setShelf(name)}>
              {label} <span>{things.length}</span>
            </button>
          ))}
        </div>
        <button type="button" className="sbe-close" onClick={() => setShelf(null)} aria-label="Close the library">
          ×
        </button>
      </div>
      <div className="sbe-library__find">
        <input className="sbe-search" type="search" placeholder="Search" value={search} onChange={(event) => setSearch(event.target.value)} />
        <button type="button" className="sbe-upload" onClick={() => input.current?.click()}>
          Upload…
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*,.heic,.heif"
          multiple
          hidden
          onChange={(event) => {
            onUpload([...event.target.files]);
            event.target.value = '';
          }}
        />
      </div>
      <p className="sbe-note">
        {shelf === 'unused' ? "Each one's small copy for the book is made when you save. " : ''}
        Drop pictures here, upload, or paste one (⌘V): each is compressed, and only that copy is kept.
      </p>
      <div className="sbe-grid">
        {list.map((thing) =>
          shelf === 'logos' ? (
            <button key={thing.brand} type="button" className="sbe-thing" onClick={() => onLogo(thing)} title={thing.name}>
              <span className="sbe-thing__picture">
                {thing.mark.kind === 'image' ? (
                  <img src={thing.mark.src} alt="" loading="lazy" />
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={thing.mark.path} fill={thing.mark.color} />
                  </svg>
                )}
              </span>
              <span className="sbe-thing__name">{thing.name}</span>
            </button>
          ) : (
            <button key={thing.id + thing.src} type="button" className="sbe-thing" onClick={() => onPicture(thing)} title={`${thing.title}\n${thing.src}`}>
              <span className="sbe-thing__picture">
                <img src={thing.thumb} alt="" loading="lazy" />
              </span>
              <span className="sbe-thing__name">{thing.title}</span>
            </button>
          ),
        )}
        {!list.length && <p className="sbe-note">Nothing matches.</p>}
      </div>
    </div>
  );
}
