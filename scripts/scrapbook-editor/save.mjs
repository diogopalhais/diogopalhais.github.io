/**
 * Writes the scrapbook editor's changes (ScrapbookEditor.jsx, in dev) back into
 * src/data/scrapbook.ts, touching only what changed: a number or a word in an item, an item
 * taken out, put in or moved in its list. Everything else in the file (comments, the colour
 * constants, helpers such as sticker()) stays as it is written.
 *
 * It reads the file with TypeScript's parser to find each spread's list of items, by chapter
 * and spread number (the same order the book has them in), and each item in it by its place.
 * An item is an object ({ type: 'note', … }) or a helper's call whose last argument is one
 * (sticker('id', 'title', { page, x, y, w, tilt })); a property is changed in that object,
 * or added at its end.
 *
 * A change, for one spread (or one of the lists in extras: { extra: 'cover', items: [...] },
 * the stickers on the cover, the index page's or the first page's things):
 *   { chapter: 2, spread: 0, items: [
 *       { src: 4, changes: { x: 12, tilt: -3 } },     // item 4 as it was, two values changed (null: taken out)
 *       { src: null, item: { type: 'note', … } },     // a new item
 *     ] }                                             // items not listed are taken out
 *
 * A spread's change can also carry its pages' headings (heads), the values changed in the
 * spread itself (the left page's) and in its `right`: their words, and how far each is moved
 * from its place (titleAt). Without items, its list of things stays as it is:
 *   { chapter: 2, spread: 0, heads: { left: { titleAt: { x: 4, y: -2 } }, right: { subtitle: 'and more' } } }
 *
 * A colour the file has a name for (YELLOW, TAB.orange) is written by its name, and a sticker
 * from src/assets/scrapbook/stickers with the file's sticker() helper. A picture the book hadn't got gets
 * its small copy made (renderPicture, from scripts/render-scrapbook.mjs) and its shape added
 * to scrapbook-images.json before the file is written, so the page reloads once with it.
 *
 * The editor also asks the dev server what it can put in (GET /__scrapbook/library): the
 * file's colours, the pictures already in the book, the images and stickers in their folders
 * not in it yet, and the brands' logos; and for small copies of those not yet made
 * (GET /__scrapbook/thumb?path=…&w=…).
 *
 * A picture uploaded from the editor (POST /__scrapbook/upload?name=…) is compressed in
 * memory and kept only as that: src/assets/scrapbook/<name>.webp, 1600px at most, turned
 * the right way up, without its metadata (camera, place). The file sent is never written; an
 * iPhone's HEIC, which sharp can't read, goes through macOS's sips in a temporary folder
 * that's then removed. From there it's a picture like any other: its small copy for the book
 * is made when it's saved in.
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, normalize, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import ts from 'typescript';
import { renderPicture } from '../render-scrapbook.mjs';

export const FILE = new URL('../../src/data/scrapbook.ts', import.meta.url);
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const STICKERS = 'src/assets/scrapbook/stickers';
// Where uploaded pictures are kept, compressed (not deployed: nothing imports them)
const UPLOADS = 'src/assets/scrapbook';

/** The file's colours, by name: each `const NAME = '#…'`, and each in an object of them (TAB.orange) */
function paletteOf(source) {
  const colours = [];
  const hex = (node) => node && ts.isStringLiteral(node) && /^#[0-9a-f]{3,8}$/i.test(node.text);
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      const name = declaration.name.getText(source);
      const value = declaration.initializer;
      if (hex(value)) colours.push({ name, value: value.text.toLowerCase() });
      else if (value && ts.isObjectLiteralExpression(value)) {
        for (const property of value.properties) {
          if (ts.isPropertyAssignment(property) && hex(property.initializer)) colours.push({ name: `${name}.${property.name.getText(source)}`, value: property.initializer.text.toLowerCase() });
        }
      }
    }
  }
  return colours;
}

// While a save writes: the file's colours by value, so a colour is written by its name
let named = new Map();

/** A value as it's written in the file: numbers plain, words in quotes, a known colour by its name */
const literal = (value, key) => {
  if (typeof value === 'string' && (key === 'color' || key === 'accent' || key === 'highlight') && named.has(value.toLowerCase())) return named.get(value.toLowerCase());
  if (typeof value === 'number') return String(Math.round(value * 100) / 100);
  if (typeof value === 'string') return value.includes("'") ? JSON.stringify(value) : `'${value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n')}'`;
  if (typeof value === 'boolean' || value === null) return String(value);
  if (Array.isArray(value)) return `[${value.map(literal).join(', ')}]`;
  if (typeof value === 'object') return `{ ${Object.entries(value).map(([key, item]) => `${key}: ${literal(item)}`).join(', ')} }`;
  throw new Error(`can't write ${typeof value}`);
};

// The order a new item's properties are written in, as the file writes them
const ORDER = ['type', 'id', 'src', 'title', 'heading', 'text', 'name', 'brand', 'look', 'pattern', 'shape', 'list', 'lines', 'total', 'note', 'kind', 'color', 'page', 'x', 'y', 'w', 'ratio', 'strokes', 'seed', 'tilt', 'size', 'font', 'align', 'spacing', 'highlight', 'quiet', 'label', 'labelAt', 'labelX', 'labelY', 'fix', 'href'];
const objectText = (item, skip = []) => {
  const keys = Object.keys(item).filter((key) => !key.startsWith('__') && key !== 'mark' && item[key] !== undefined && !skip.includes(key));
  keys.sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));
  return `{ ${keys.map((key) => `${key}: ${literal(item[key], key)}`).join(', ')} }`;
};

/** A new item as the file writes it: a cut sticker with sticker(), the rest as an object */
const itemText = (item) => {
  const cut = item.type === 'picture' && item.src?.match(/^src\/assets\/scrapbook\/stickers\/([\w-]+)\.png$/);
  if (cut && item.id === `sticker-${cut[1]}`) return `sticker(${literal(cut[1])}, ${literal(item.title)}, ${objectText(item, ['type', 'id', 'src', 'title', 'kind'])})`;
  return objectText(item);
};

const nameOf = (property) => property.name && (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) ? property.name.text : undefined;
const propertyIn = (object, name) => object.properties.find((property) => ts.isPropertyAssignment(property) && nameOf(property) === name);

/** The object that holds an item's values: the item itself, or its helper's last argument */
function valuesOf(element) {
  if (ts.isObjectLiteralExpression(element)) return element;
  if (ts.isCallExpression(element)) {
    const last = element.arguments.at(-1);
    if (last && ts.isObjectLiteralExpression(last)) return last;
  }
  return undefined;
}

/** The scrapbook object, and its lists by name */
function rootOf(source) {
  let root;
  source.forEachChild(function find(node) {
    if (root) return;
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === 'scrapbook' && node.initializer && ts.isObjectLiteralExpression(node.initializer)) root = node.initializer;
    else node.forEachChild(find);
  });
  if (!root) throw new Error('no `scrapbook` object in scrapbook.ts');
  return root;
}
const array = (object, name) => {
  const value = propertyIn(object, name)?.initializer;
  if (!value || !ts.isArrayLiteralExpression(value)) throw new Error(`no ${name} list`);
  return value;
};

/** A spread's object, by chapter and spread number */
function spreadOf(source, { chapter, spread }) {
  const chapterNode = array(rootOf(source), 'chapters').elements[chapter];
  if (!chapterNode || !ts.isObjectLiteralExpression(chapterNode)) throw new Error(`no chapter ${chapter}`);
  const spreadNode = array(chapterNode, 'spreads').elements[spread];
  if (!spreadNode || !ts.isObjectLiteralExpression(spreadNode)) throw new Error(`no spread ${spread} in chapter ${chapter}`);
  return spreadNode;
}

/** The list of items a change is for: a spread's, by chapter and spread number, or a list in extras */
function itemsOf(source, { chapter, spread, extra }) {
  const root = rootOf(source);
  if (extra) {
    const extras = propertyIn(root, 'extras')?.initializer;
    if (!extras || !ts.isObjectLiteralExpression(extras)) throw new Error('no extras');
    return array(extras, extra);
  }
  return array(spreadOf(source, { chapter, spread }), 'items');
}

/**
 * The edits (start, end, text, in the file's places) that change some values of an object:
 * each changed in place, or taken out, or added after the first of `after` it has (else at
 * its end)
 */
function propertyEdits(values, changes, source, after = []) {
  const edits = [];
  const added = [];
  for (const [key, value] of Object.entries(changes)) {
    const property = propertyIn(values, key);
    if (value === undefined || value === null) {
      // Taken out (null, from the editor): the property and the comma after it (or before it, when it's last)
      if (!property) continue;
      const list = values.properties;
      const at = list.indexOf(property);
      const start = at > 0 ? list[at - 1].end : property.getFullStart();
      const end = at > 0 ? property.end : (list[at + 1]?.getFullStart() ?? property.end);
      edits.push([start, end, '']);
    } else if (property) edits.push([property.initializer.getStart(source), property.initializer.end, literal(value, key)]);
    else added.push(`${key}: ${literal(value, key)}`);
  }
  if (added.length) {
    const anchor = after.map((name) => propertyIn(values, name)).find(Boolean) ?? values.properties.at(-1);
    edits.push(anchor ? [anchor.end, anchor.end, `, ${added.join(', ')}`] : [values.getStart(source) + 1, values.getStart(source) + 1, ` ${added.join(', ')} `]);
  }
  return edits;
}

/** An item's text with some of its values changed: each changed in place, or added at its end */
function changed(text, offset, element, changes, source) {
  const values = valuesOf(element);
  if (!values) throw new Error(`item at ${source.getLineAndCharacterOfPosition(element.getStart(source)).line + 1} isn't an object`);
  // From the end back, so the places of the edits still to make don't move
  const edits = propertyEdits(values, changes, source).sort((a, b) => b[0] - a[0]);
  for (const [start, end, insert] of edits) text = text.slice(0, start - offset) + insert + text.slice(end - offset);
  return text;
}

/** The file's text with the changes made; throws, changing nothing, if any can't be */
export function applyChanges(original, spreads) {
  let text = original;
  const source = ts.createSourceFile('scrapbook.ts', original, ts.ScriptTarget.Latest, true);
  named = new Map(paletteOf(source).map(({ name, value }) => [value, name]).reverse());
  // Every edit in the original's places, made from the end of the file back, so an earlier
  // one's places don't move
  const edits = [];
  for (const change of spreads) {
    if (change.heads) {
      const spreadNode = spreadOf(source, change);
      // (a new titleAt goes after the subtitle, or the title)
      if (change.heads.left) edits.push(...propertyEdits(spreadNode, change.heads.left, source, ['subtitle', 'title']));
      if (change.heads.right) {
        const right = propertyIn(spreadNode, 'right')?.initializer;
        if (!right || !ts.isObjectLiteralExpression(right)) throw new Error(`no right page heading in chapter ${change.chapter}, spread ${change.spread}`);
        edits.push(...propertyEdits(right, change.heads.right, source, ['subtitle', 'title']));
      }
    }
    if (!change.items) continue;
    const array = itemsOf(source, change);
    const elements = array.elements;
    // The new list: each item with the comments and the line break before it
    const indent = elements.length ? original.slice(original.lastIndexOf('\n', elements[0].getStart(source)) + 1, elements[0].getStart(source)) : '            ';
    const parts = change.items.map((entry) => {
      if (entry.src == null) return `\n${indent}${itemText(entry.item)}`;
      const element = elements[entry.src];
      if (!element) throw new Error(`no item ${entry.src} in ${change.extra ?? `chapter ${change.chapter}, spread ${change.spread}`}`);
      const full = original.slice(element.pos, element.end);
      return entry.changes && Object.keys(entry.changes).length ? changed(full, element.pos, element, entry.changes, source) : full;
    });
    const start = elements.length ? elements.pos : array.getStart(source) + 1;
    let end = elements.length ? elements.at(-1).end : start;
    if (original[end] === ',') end += 1;
    // (a list that was empty was written `[]`: its bracket goes on a line of its own)
    const close = !elements.length && parts.length ? `\n${indent.slice(2)}` : '';
    edits.push([start, end, parts.map((part) => `${part},`).join('') + close]);
  }
  edits.sort((a, b) => b[0] - a[0]);
  for (const [start, end, insert] of edits) text = text.slice(0, start) + insert + text.slice(end);
  // Still a file TypeScript can read, or nothing is written
  const check = ts.createSourceFile('scrapbook.ts', text, ts.ScriptTarget.Latest, true);
  const errors = check.parseDiagnostics ?? [];
  if (errors.length) throw new Error(`the result wouldn't parse: ${ts.flattenDiagnosticMessageText(errors[0].messageText, '\n')}`);
  return text;
}

const SHAPES = join(ROOT, 'src/data/scrapbook-images.json');

/**
 * Writes the changes; first, the small copy of each picture put in that hasn't one yet
 * (public/images/scrapbook/<id>.webp) and its shape. Gives how many pictures it made, or
 * false when the file was already so.
 */
export async function save(spreads) {
  const original = readFileSync(FILE, 'utf8');
  const text = applyChanges(original, spreads);
  if (text === original) return false;
  const shapes = JSON.parse(readFileSync(SHAPES, 'utf8'));
  const pictures = spreads.flatMap((change) => (change.items ?? []).map((entry) => entry.item).filter((item) => item?.type === 'picture'));
  const fresh = pictures.filter((picture) => !shapes[picture.id] || !existsSync(join(ROOT, 'public/images/scrapbook', `${picture.id}.webp`)));
  for (const picture of fresh) {
    const { width, height } = await renderPicture(picture);
    shapes[picture.id] = { width, height };
  }
  if (fresh.length) writeFileSync(SHAPES, `${JSON.stringify(shapes, null, 2)}\n`);
  writeFileSync(FILE, text);
  return { made: fresh.length };
}

const IMAGE = /\.(png|jpe?g|webp|avif)$/i;
const title = (file) => basename(file, extname(file)).replace(/-transparent$/, '').replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());
const slug = (file) => basename(file, extname(file)).replace(/-transparent$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// A file's path from the project's root, from a picture's src (from public/ when it starts with a slash)
const fromRoot = (src) => (src.startsWith('/') ? `public${src}` : src);

/** What the editor can put in: the file's colours, the pictures, the images not used yet, the logos */
async function library(server) {
  const text = readFileSync(FILE, 'utf8');
  const source = ts.createSourceFile('scrapbook.ts', text, ts.ScriptTarget.Latest, true);
  const { scrapbookPictures } = await server.ssrLoadModule('/src/data/scrapbook.ts');
  const { BRANDS, markFor } = await server.ssrLoadModule('/src/data/brands.ts');
  const inked = new Set([...(text.match(/const INKED = new Set\(\[([^\]]*)\]/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]));

  // In the book already, once each
  const pictures = [];
  const ids = new Set();
  const used = new Set();
  for (const picture of scrapbookPictures) {
    used.add(fromRoot(picture.src));
    if (ids.has(picture.id)) continue;
    ids.add(picture.id);
    const { id, src, title: name, kind, note, fix } = picture;
    pictures.push({ id, src, title: name, kind, note, fix, thumb: `/images/scrapbook/${id}.webp` });
  }

  // In the same folders (and the cut stickers), not in it yet
  const folders = new Set([...used].map((file) => dirname(file)).concat(STICKERS, UPLOADS));
  const unused = [];
  for (const folder of [...folders].sort()) {
    let files = [];
    try {
      files = readdirSync(join(ROOT, folder)).filter((file) => IMAGE.test(file));
    } catch {
      continue;
    }
    for (const file of files) {
      const path = `${folder}/${file}`;
      if (used.has(path) || (folder === 'public/images' && /^(profile-96|og-|favicon)/.test(file))) continue;
      const sticker = folder === STICKERS;
      let id = sticker ? `sticker-${slug(file)}` : slug(file);
      if (!sticker && ids.has(id)) id = `${slug(folder)}-${id}`;
      const { hasAlpha } = await sharp(join(ROOT, path)).metadata();
      unused.push(entryFor(path, id, sticker ? (inked.has(slug(file)) ? 'ink' : 'cutout') : hasAlpha ? 'cutout' : 'print'));
    }
  }

  const logos = Object.entries(BRANDS)
    .map(([brand, about]) => ({ brand, name: about.names?.[0]?.replace(/\b\w/g, (c) => c.toUpperCase()) ?? brand, mark: markFor(brand) }))
    .filter((logo) => logo.mark);

  return { palette: paletteOf(source), pictures, unused, logos };
}

// Small copies of the images not in the book yet, made once each
const thumbs = new Map();

/** An image not in the book yet, as the library lists it */
const entryFor = (path, id, kind) => ({
  id,
  src: path.startsWith('public/') ? path.slice('public'.length) : path,
  title: title(path),
  kind,
  folder: dirname(path),
  thumb: `/__scrapbook/thumb?path=${encodeURIComponent(path)}&w=240`,
  preview: `/__scrapbook/thumb?path=${encodeURIComponent(path)}&w=640`,
});

/** macOS's own converter, for what sharp can't read (an iPhone's HEIC): to a JPEG, in memory */
function throughSips(bytes) {
  const folder = mkdtempSync(join(tmpdir(), 'scrapbook-upload-'));
  const input = join(folder, 'in');
  const output = join(folder, 'out.jpg');
  writeFileSync(input, bytes);
  return new Promise((resolve, reject) =>
    execFile('sips', ['-s', 'format', 'jpeg', input, '--out', output], { timeout: 60_000 }, (error) => {
      try {
        if (error) reject(new Error("that file isn't a picture this can read"));
        else resolve(readFileSync(output));
      } finally {
        rmSync(folder, { recursive: true, force: true });
      }
    }),
  );
}

/**
 * An uploaded picture, compressed: 1600px at most either way, the right way up, as WebP,
 * without its metadata; kept as src/assets/scrapbook/<name>.webp under a name no other
 * picture has. The bytes sent are only ever in memory. Gives its entry for the library.
 */
async function upload(bytes, name) {
  // Compressed in memory first; written only when that worked
  const compress = async (input) => {
    const image = sharp(input, { failOn: 'none' });
    const { hasAlpha } = await image.metadata();
    const { data, info } = await image
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82, alphaQuality: 90 })
      .toBuffer({ resolveWithObject: true });
    return { data, info, hasAlpha };
  };
  const { data, info, hasAlpha } = await compress(bytes).catch(async () => compress(await throughSips(bytes)));
  const shapes = JSON.parse(readFileSync(SHAPES, 'utf8'));
  const base = slug(name || 'picture') || 'picture';
  let id = base;
  for (let n = 2; shapes[id] || existsSync(join(ROOT, UPLOADS, `${id}.webp`)) || existsSync(join(ROOT, 'public/images/scrapbook', `${id}.webp`)); n++) id = `${base}-${n}`;
  mkdirSync(join(ROOT, UPLOADS), { recursive: true });
  const path = `${UPLOADS}/${id}.webp`;
  writeFileSync(join(ROOT, path), data);
  return { ...entryFor(path, id, hasAlpha ? 'cutout' : 'print'), size: info.size, from: bytes.length };
}
async function thumb(path, width) {
  const file = normalize(join(ROOT, path));
  const inside = relative(ROOT, file);
  if (inside.startsWith('..') || !IMAGE.test(file) || !/^(public\/images|src\/assets)\//.test(inside)) throw new Error('not an image this serves');
  const key = `${inside}@${width}`;
  if (!thumbs.has(key)) thumbs.set(key, await sharp(file).trim().resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer().catch(() => sharp(file).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer()));
  return thumbs.get(key);
}

const json = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
};

/** The dev server's end of it */
export const scrapbookEditor = {
  name: 'scrapbook-editor',
  apply: 'serve',
  configureServer(server) {
    // POST { spreads }: make any new picture's small copy, then write them
    server.middlewares.use('/__scrapbook/save', (req, res) => {
      if (req.method !== 'POST') return json(res, 405, { ok: false });
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', async () => {
        try {
          const written = await save(JSON.parse(body).spreads ?? []);
          json(res, 200, { ok: true, written: Boolean(written), made: written ? written.made : 0 });
        } catch (error) {
          json(res, 400, { ok: false, error: error.message });
        }
      });
    });
    // POST the picture's bytes, ?name= its file's name: compress it, keep that, give its entry
    server.middlewares.use('/__scrapbook/upload', (req, res) => {
      if (req.method !== 'POST') return json(res, 405, { ok: false });
      const chunks = [];
      let length = 0;
      req.on('data', (chunk) => {
        length += chunk.length;
        if (length <= 60 * 1024 * 1024) chunks.push(chunk);
      });
      req.on('end', async () => {
        if (length > 60 * 1024 * 1024) return json(res, 413, { ok: false, error: 'that picture is over 60 MB' });
        try {
          const name = new URL(req.url, 'http://x').searchParams.get('name') ?? '';
          json(res, 200, { ok: true, picture: await upload(Buffer.concat(chunks), basename(name, extname(name))) });
        } catch (error) {
          json(res, 400, { ok: false, error: error.message });
        }
      });
    });
    server.middlewares.use('/__scrapbook/library', async (_req, res) => {
      try {
        json(res, 200, await library(server));
      } catch (error) {
        json(res, 500, { error: error.message });
      }
    });
    server.middlewares.use('/__scrapbook/thumb', async (req, res) => {
      const query = new URL(req.url, 'http://x').searchParams;
      try {
        const image = await thumb(query.get('path') ?? '', Math.min(800, Number(query.get('w')) || 240));
        res.setHeader('Content-Type', 'image/webp');
        res.setHeader('Cache-Control', 'max-age=3600');
        res.end(image);
      } catch (error) {
        res.statusCode = 404;
        res.end(error.message);
      }
    });
  },
};
