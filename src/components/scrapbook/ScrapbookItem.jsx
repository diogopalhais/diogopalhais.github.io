/**
 * One thing stuck in the scrapbook (data/scrapbook.ts: ScrapbookItem): a picture, words
 * written on the page, the latest films, shows or games from Seen, or a paper bit a
 * maths notebook collects (tape, a ticket, a receipt, a tag, a label, a sticky note, a
 * doodle in pen, a disc of rings, a rubber stamp, a brand's sticker). A thing with an href is a link: a click
 * on it goes there instead of turning the page.
 *
 * Sizes are in --pu, a hundredth of a page's width (ScrapbookItem.css), so a thing keeps its
 * size against the page.
 */
import { Fragment, useEffect, useId, useState } from 'react';
import { sized } from '@lib/covers';
import { fetchRecent } from '@lib/seen';
import { linkProps } from './links.js';
import './ScrapbookItem.css';

/** Dark words on a light colour, light words on a dark one */
export function inkOn(color) {
  const hex = color.replace('#', '');
  const [r, g, b] = [0, 2, 4].map(
    (i) => parseInt(hex.slice(i, i + 2), 16) / 255
  );
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.55 ? '#1f1d1a' : '#fbf8f1';
}

/** The same jagged edge every time for the same picture */
export function seeded(text) {
  let h = 2166136261;
  for (const char of text) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** A torn-out edge: points round the rectangle, each nudged in a little */
function tornEdge(id) {
  const random = seeded(id);
  const points = [];
  const steps = 18;
  const nudge = () => (random() * 2.6).toFixed(2);
  for (let i = 0; i <= steps; i++)
    points.push(`${((i / steps) * 100).toFixed(1)}% ${nudge()}%`);
  for (let i = 1; i <= steps; i++)
    points.push(
      `${(100 - nudge()).toFixed(2)}% ${((i / steps) * 100).toFixed(1)}%`
    );
  for (let i = steps - 1; i >= 0; i--)
    points.push(
      `${((i / steps) * 100).toFixed(1)}% ${(100 - nudge()).toFixed(2)}%`
    );
  for (let i = steps - 1; i > 0; i--)
    points.push(`${nudge()}% ${((i / steps) * 100).toFixed(1)}%`);
  return `polygon(${points.join(', ')})`;
}

/**
 * The doodles, drawn in ink on a 40 by 40 grid: maths and code a developer scribbles in the
 * margin. Every line is a stroke of the pen, in the doodle's colour.
 */
const DOODLES = {
  sigma: 'M29 9H11l10 11-10 11h18',
  pi: 'M8 14c5-3 18-3 25-1M15 14c0 7-1 13-4 18M25 14c-1 6 0 12 4 17',
  integral: 'M27 6c-3-3-8-1-8 4v20c0 5-5 7-8 4',
  sqrt: 'M4 22l4-2 5 12 7-26h16M24 17l8 10M32 17l-8 10',
  infinity: 'M20 20C16 13 7 13 7 20s9 7 13 0 13-7 13 0-9 7-13 0Z',
  axes: 'M7 35V4M4 33h33M4 7l3-3 3 3M34 30l3 3-3 3M7 24c4-14 8-14 12 0s8 14 13 0',
  circle: 'M34 20a14 14 0 1 1-28 0 14 14 0 0 1 28 0ZM20 20l10-10M19 19l2 2M21 19l-2 2',
  triangle: 'M7 33h26V8ZM29 33v-4h4M13.5 33a6.5 6.5 0 0 0-1.8-4.6',
  cube: 'M20 5l13 7.5v15L20 35 7 27.5v-15ZM7 12.5 20 20l13-7.5M20 20v15',
  braces: 'M15 6c-4 0-4 3-4 6s0 6-5 8c5 2 5 5 5 8s0 6 4 6M25 6c4 0 4 3 4 6s0 6 5 8c-5 2-5 5-5 8s0 6-4 6',
  code: 'M13 12l-8 8 8 8M27 12l8 8-8 8M23 8l-6 24',
  arrow: 'M5 31C13 19 21 12 33 10M25 5l8 5-5 8',
  star: 'M20 5l4.4 9.6 10.4 1.2-7.8 7 2.2 10.3L20 28l-9.2 5.1 2.2-10.3-7.8-7 10.4-1.2Z',
  bolt: 'M24 3 8 23h10l-4 14 18-22H22l4-12Z',
  check: 'M7 21l8 9L33 9',
  // Crossed out: two quick strokes of the pen
  cross: 'M7 8c9 7 17 15 26 25M32 6C24 14 16 23 8 34',
  // A wavy line across the page, with a loop in it, between one part and the next
  squiggle: 'M3 6c5-4 9 3 14 0s8-4 13 0 9 3 14-1 8-3 12 1c2 2 1 5-1 5s-3-3-1-5c4-4 9-1 14 1s9 2 14-1 8-3 13 0 8 2 12 0',
  // A line of loops, like a cursive e written over and over
  coil: 'M2 7C5.0 7.0 7.5 3.2 6.0 2.6C4.5 2.2 3.8 4.6 5.4 6.2C6.4 7.4 7.8 7.3 8.8 7.0C11.8 7.0 14.3 2.5 12.8 1.9C11.3 1.5 10.6 3.9 12.2 6.2C13.2 7.4 14.6 7.3 15.6 7.0C18.6 7.0 21.1 3.1 19.6 2.5C18.1 2.1 17.4 4.5 19.0 6.2C20.0 7.4 21.4 7.3 22.5 7.0C25.5 7.0 28.0 3.5 26.5 2.9C25.0 2.5 24.3 4.9 25.9 6.2C26.9 7.4 28.3 7.3 29.3 7.0C32.3 7.0 34.8 2.9 33.3 2.3C31.8 1.9 31.1 4.3 32.7 6.2C33.7 7.4 35.1 7.3 36.3 7.0C39.3 7.0 41.8 3.7 40.3 3.1C38.8 2.7 38.1 5.1 39.7 6.2C40.7 7.4 42.1 7.3 43.0 7.0C46.0 7.0 48.5 3.7 47.0 3.1C45.5 2.7 44.8 5.1 46.4 6.2C47.4 7.4 48.8 7.3 50.0 7.0C53.0 7.0 55.5 2.8 54.0 2.2C52.5 1.8 51.8 4.2 53.4 6.2C54.4 7.4 55.8 7.3 56.5 7.0C59.5 7.0 62.0 2.4 60.5 1.8C59.0 1.4 58.3 3.8 59.9 6.2C60.9 7.4 62.3 7.3 63.6 7.0C66.6 7.0 69.1 2.9 67.6 2.3C66.1 1.9 65.4 4.3 67.0 6.2C68.0 7.4 69.4 7.3 70.5 7.0C73.5 7.0 76.0 3.6 74.5 3.0C73.0 2.6 72.3 5.0 73.9 6.2C74.9 7.4 76.3 7.3 76.9 7.0C79.9 7.0 82.4 3.1 80.9 2.5C79.4 2.1 78.7 4.5 80.3 6.2C81.3 7.4 82.7 7.3 83.4 7.0C86.4 7.0 88.9 3.5 87.4 2.9C85.9 2.5 85.2 4.9 86.8 6.2C87.8 7.4 89.2 7.3 90.0 7.0C93.0 7.0 95.5 3.8 94.0 3.2C92.5 2.8 91.8 5.2 93.4 6.2C94.4 7.4 95.8 7.3 96.7 7.0C99.7 7.0 102.2 3.2 100.7 2.6C99.2 2.2 98.5 4.6 100.1 6.2C101.1 7.4 102.5 7.3 103.8 7.0C106.8 7.0 109.3 3.1 107.8 2.5C106.3 2.1 105.6 4.5 107.2 6.2C108.2 7.4 109.6 7.3 110.7 7.0C113.7 7.0 116.2 3.1 114.7 2.5C113.2 2.1 112.5 4.5 114.1 6.2C115.1 7.4 116.5 7.3 117.7 7.0',
  // A sound wave, drawn stroke by stroke
  soundwave: 'M4 6.2V7.8M8 6.2V7.8M12 5.7V8.3M16 5.8V8.2M20 5.8V8.2M24 4.7V9.3M28 2.9V11.1M32 2.8V11.2M36 2.7V11.3M40 4.4V9.6M44 3.1V10.9M48 4.0V10.0M52 4.3V9.7M56 4.6V9.4M60 4.1V9.9M64 1.1V12.9M68 1.6V12.4M72 1.8V12.2M76 2.0V12.0M80 4.5V9.5M84 4.2V9.8M88 3.4V10.6M92 3.4V10.6M96 3.5V10.5M100 3.9V10.1M104 5.9V8.1M108 5.4V8.6M112 5.9V8.1M116 6.2V7.8',
};

/** A doodle's own grid, when it is not the 40 by 40 square: a line across is long and low */
const GRIDS = {
  squiggle: { box: '0 0 120 11', stroke: 0.7, grain: true },
  soundwave: { box: '0 0 120 14', stroke: 0.9, grain: true },
  coil: { box: '0 0 120 11', stroke: 0.7, grain: true },
};

export function DoodleShape({ shape, color }) {
  const id = useId();
  const path = DOODLES[shape];
  if (!path) return null;
  const grid = GRIDS[shape];
  return (
    <g
      fill="none"
      stroke={color}
      strokeWidth={grid?.stroke ?? 2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      filter={grid?.grain ? `url(#${id.replace(/:/g, '')}-grain)` : undefined}
    >
      {/* A pen that skips on the paper's grain: specks of the line let the paper through */}
      {grid?.grain && (
        <filter id={`${id.replace(/:/g, '')}-grain`} x="-5%" y="-30%" width="110%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="7" result="noise" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.65" result="specks" />
          <feComposite in="SourceGraphic" in2="specks" operator="in" />
        </filter>
      )}
      <path d={path} />
      {/* The compass's point, and the circle's centre */}
      {shape === 'circle' && <circle cx="20" cy="20" r="1.4" fill={color} stroke="none" />}
    </g>
  );
}

/**
 * Draws one thing. `near` says whether its picture may load yet (pages far from the one open
 * wait).
 */
export default function ScrapbookItem({ item, shape, near = true }) {
  const link = linkProps(item.href);
  // Words that flow under a title have no place for a link to take: theirs is round the words
  const flow = item.type === 'text' && item.y == null;
  const element = <Thing item={item} shape={shape} near={near} linked={Boolean(link) && !flow} link={flow ? link : null} />;
  if (!link || flow) return element;
  // The link takes the thing's place and tilt; the thing sits in it
  return (
    <a
      className="sbi-link"
      {...link}
      style={{ left: `calc(var(--pu) * ${item.x})`, top: `calc(var(--pu) * ${item.y})`, '--tilt': `${item.tilt}deg` }}
      data-edit={item.__key}
    >
      {element}
    </a>
  );
}

function Thing({ item, shape, near, linked, link }) {
  const { type, x = 0, y = 0, w, tilt = 0 } = item;
  // Words with no y flow under the spread's title, so take no place of their own
  const flow = type === 'text' && item.y == null;
  const common = {
    'data-type': type,
    'data-flow': flow || undefined,
    // In dev's editor: the thing's name, on what's placed on the page (the link, when it has one)
    'data-edit': linked ? undefined : item.__key,
    style: linked || flow ? { '--w': w } : { left: `calc(var(--pu) * ${x})`, top: `calc(var(--pu) * ${y})`, '--w': w, '--tilt': `${tilt}deg` },
  };

  switch (type) {
    case 'picture': {
      const { id, kind, title, note, label, labelAt, labelX, labelY, fix } = item;
      const image = (
        <img
          src={near ? (item.__preview ?? `/images/scrapbook/${id}.webp`) : undefined}
          alt={note ? `${title}, ${note}` : title}
          width={shape?.width}
          height={shape?.height}
          decoding="async"
          draggable="false"
        />
      );
      return (
        <figure className="sbi sbi--picture" data-kind={kind} data-fix={fix} {...common}>
          {kind === 'torn' ? (
            <span className="sbi-torn" style={{ clipPath: tornEdge(id) }}>
              {image}
            </span>
          ) : kind === 'stamp' ? (
            <span className="sbi-stamp">{image}</span>
          ) : kind === 'button' ? (
            <span className="sbi-button">{image}</span>
          ) : (
            image
          )}
          {label && (
            <figcaption
              className="sbi-caption"
              data-at={labelAt}
              style={labelX || labelY ? { '--lx': labelX ?? 0, '--ly': labelY ?? 0 } : undefined}
              aria-hidden="true"
            >
              {label}
            </figcaption>
          )}
        </figure>
      );
    }
    case 'tape':
      return (
        <span
          className="sbi sbi--tape"
          data-pattern={item.pattern}
          {...common}
          style={{ ...common.style, '--c': item.color }}
          aria-hidden="true"
        />
      );
    case 'ticket':
      return (
        <div
          className="sbi sbi--ticket"
          {...common}
          style={{ ...common.style, '--c': item.color }}
        >
          <div className="sbi-ticket__body">
            <div className="sbi-ticket__main">
              <p className="sbi-ticket__title">{item.title}</p>
              {item.lines.map((line) => (
                <p key={line} className="sbi-ticket__line">
                  {line}
                </p>
              ))}
            </div>
            <div className="sbi-ticket__stub" aria-hidden="true">
              <span className="sbi-barcode" />
            </div>
          </div>
        </div>
      );
    case 'receipt':
      return (
        <div className="sbi sbi--receipt" {...setAs(item)} {...common} style={{ ...common.style, ...inks(null, item.highlight), ...(item.size && { '--size': item.size }) }}>
          <div className="sbi-receipt__body">
            <p className="sbi-receipt__title">{item.title}</p>
            <ul className="sbi-receipt__lines">
              {item.lines.map((line, i) => (
                <li key={`${i}${line}`}>
                  {penned(line, linked)}
                </li>
              ))}
            </ul>
            {item.total && (
              <p className="sbi-receipt__total">
                <span>total</span> <span>{item.total}</span>
              </p>
            )}
          </div>
        </div>
      );
    case 'tag':
      return (
        <div
          className="sbi sbi--tag"
          {...common}
          style={{
            ...common.style,
            '--c': item.color,
            '--ink': inkOn(item.color),
          }}
        >
          <svg
            className="sbi-tag__string"
            viewBox="0 0 20 40"
            aria-hidden="true"
          >
            <path
              d="M10 39C2 28 18 18 9 1"
              fill="none"
              stroke="#8a7b66"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>
          <span className="sbi-tag__card">
            <span className="sbi-tag__text">{item.text}</span>
          </span>
        </div>
      );
    case 'label':
      return (
        <p
          className="sbi sbi--label"
          {...setAs(item)}
          {...common}
          style={{
            ...common.style,
            ...inks(inkOn(item.color), item.highlight),
            '--c': item.color,
            '--ink': inkOn(item.color),
            ...(item.size && { fontSize: `calc(var(--pu) * ${item.size})` }),
          }}
        >
          {penned(item.text, linked)}
        </p>
      );
    case 'note':
      return (
        <div
          className="sbi sbi--note"
          data-titled={item.title ? '' : undefined}
          {...setAs(item)}
          {...common}
          style={{ ...common.style, ...inks(null, item.highlight), ...(item.spacing && { lineHeight: item.spacing }), '--c': item.color, ...(item.size && { fontSize: `calc(var(--pu) * ${item.size})` }) }}
        >
          {item.title && <p className="sbi-note__title">{item.title}</p>}
          {item.list ? (
            <ul className="sbi-note__list">
              {item.list.map((line, i) => (
                <li key={`${i}${line}`}>
                  <span>{penned(line, linked)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="sbi-note__text">{penned(item.text ?? '', linked)}</p>
          )}
        </div>
      );
    case 'disc': {
      // Rings outside in, the last a dot in the middle, each as wide as the others
      const count = item.rings.length;
      const dot = count === 2 ? 11 : 9;
      return (
        <svg className="sbi sbi--disc" viewBox="0 0 100 100" {...common} aria-hidden="true">
          {item.square && <rect width="100" height="100" fill={item.square} />}
          {item.rings.map((colour, i) => (
            <circle key={i} cx="50" cy="50" r={50 - (i * (50 - dot)) / (count - 1)} fill={colour} />
          ))}
        </svg>
      );
    }
    case 'marker':
      return <MarkerPatch item={item} common={common} />;
    case 'drawing':
      return <Drawing item={item} common={common} />;
    case 'doodle':
      return (
        <svg
          className="sbi sbi--doodle"
          viewBox={GRIDS[item.shape]?.box ?? '0 0 40 40'}
          {...common}
          aria-hidden="true"
        >
          <DoodleShape shape={item.shape} color={item.color} />
        </svg>
      );
    case 'mark':
      return (
        <p
          className="sbi sbi--mark"
          {...common}
          style={{ ...common.style, '--c': item.color }}
        >
          {item.text}
        </p>
      );
    case 'text':
      return (
        <div
          className="sbi sbi--text"
          data-quiet={item.quiet || undefined}
          data-inked={item.color ? '' : undefined}
          {...setAs(item)}
          {...common}
          style={{
            ...common.style,
            ...inks(item.color, item.highlight),
            ...(item.spacing && { lineHeight: item.spacing }),
            ...offTrue(`${item.heading}${item.text}`),
            '--size': item.size ?? 6,
            ...(item.gap != null && { marginTop: `calc(var(--pu) * ${item.gap})` }),
            ...(item.color && { color: item.color }),
          }}
        >
          {item.heading && <h3 className="sbi-text__heading">{item.heading}</h3>}
          {item.text && <p className="sbi-text__body">{link ? <a {...link} className="sbi-words-link">{marked(item.text, true)}</a> : marked(item.text, linked)}</p>}
        </div>
      );
    case 'live':
      return <Live item={item} common={common} near={near} />;
    case 'logo': {
      const { mark, name } = item;
      if (!mark) return null;
      // A picture for a mark has no ink of its own, so it only comes on a disc or a square
      const look = mark.kind === 'image' ? (item.look === 'square' ? 'square' : 'round') : (item.look ?? 'round');
      // The brand's colour round its mark, in white, or in ink on a light colour
      const ground = mark.kind === 'image' ? '#ffffff' : mark.color;
      const glyph = (x, y, size, fill, extra) =>
        mark.kind === 'image' ? (
          <image href={mark.src} x={x} y={y} width={size} height={size} />
        ) : (
          <svg x={x} y={y} width={size} height={size} viewBox="0 0 24 24" overflow="visible">
            <path d={mark.path} fill={fill} {...extra} />
          </svg>
        );
      return (
        <svg className="sbi sbi--logo" data-look={look} viewBox="0 0 40 40" role="img" aria-label={name} {...common}>
          {look === 'round' && <circle cx="20" cy="20" r="17.5" fill={ground} stroke="#fff" strokeWidth="3" />}
          {look === 'square' && <rect x="3" y="3" width="34" height="34" rx="7" fill={ground} stroke="#fff" strokeWidth="3" />}
          {look === 'stamp' && <circle cx="20" cy="20" r="17" fill="none" stroke={ground} strokeWidth="2.2" strokeDasharray="0.1 3.4" strokeLinecap="round" />}
          {look === 'stamp' && <circle cx="20" cy="20" r="13.6" fill="none" stroke={ground} strokeWidth="1.4" />}
          {look === 'cut'
            ? // The mark itself, cut out with a white edge round it
              glyph(5, 5, 30, ground, { stroke: '#fff', strokeWidth: 3.2, strokeLinejoin: 'round', paintOrder: 'stroke' })
            : look === 'stamp'
              ? glyph(12, 12, 16, ground)
              : glyph(10, 10, 20, inkOn(ground))}
        </svg>
      );
    }
    default:
      return null;
  }
}

/** Words joined by a no-break space, kept on one line, with a plain space between them (the
 * hand's font draws a no-break space with no width) */
function joined(text) {
  return text.split(/(\S*\u00a0\S*)/g).map((part, i) =>
    i % 2 ? (
      <span key={i} style={{ whiteSpace: 'nowrap' }}>
        {part.replace(/\u00a0/g, ' ')}
      </span>
    ) : (
      part
    ),
  );
}

/**
 * Words marked as a pen and a highlighter would:
 *   **words**      gone over with the highlighter (in the thing's `highlight` colour)
 *   __words__      underlined in pen
 *   !!words!!      written over again, in heavier ink
 *   ~~words~~      crossed out
 *   ((words))      ringed in pen
 *   [words](link)  a link: a page here (/work/), another site, or an email address
 * One mark can hold another (**!!like this!!**: highlighted and heavier). The editor's
 * buttons write them (ScrapbookEditor.jsx).
 */
const MARKS = {
  '**': { Tag: 'mark', className: 'sbi-mark' },
  __: { Tag: 'span', className: 'sbi-under' },
  '!!': { Tag: 'strong', className: 'sbi-bold' },
  '~~': { Tag: 's', className: 'sbi-strike' },
  '((': { Tag: 'span', className: 'sbi-ring', whole: true },
};
const MARKED = /(\*\*.+?\*\*|__.+?__|!!.+?!!|~~.+?~~|\(\(.+?\)\)|\[[^\]\n]+\]\([^()\s]+\))/g;
const holdsMark = (words) => words.search(MARKED) >= 0;

/** One mark's tag, its attributes and its words. In a thing that is a link already, a link
 * in its words is left as words: one link can't hold another */
function markOf(part, linked) {
  if (part[0] === '[') {
    const [, words, to] = /^\[([^\]]+)\]\(([^()\s]+)\)$/.exec(part);
    const link = linked ? null : linkProps(to);
    return { Tag: link ? 'a' : 'span', props: link ? { ...link, className: 'sbi-words-link' } : {}, words, whole: true };
  }
  const { Tag, className, whole } = MARKS[part.slice(0, 2)];
  return { Tag, props: { className }, words: part.slice(2, -2), whole };
}

/** Marked words on a paper bit (a note, a label, a receipt), set straight */
function penned(text, linked) {
  return text.split(MARKED).map((part, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{joined(part)}</Fragment>;
    const { Tag, props, words } = markOf(part, linked);
    return (
      <Tag key={i} {...props}>
        {penned(words, linked)}
      </Tag>
    );
  });
}

function marked(text, linked) {
  const parts = text.split(MARKED);
  return parts.map((part, i) => {
    if (i % 2 === 0) {
      // What comes straight after a mark (a comma, a colon) is written with it
      const rest = i > 0 ? part.replace(/^\S+/, '') : part;
      return <Hand key={i} seed={text + i}>{rest}</Hand>;
    }
    const { Tag, props, words, whole } = markOf(part, linked);
    const after = parts[i + 1]?.match(/^\S+/)?.[0];
    // A mark inside: its words marked in turn (and, so, free to wrap). A ring or a link is
    // one piece, so it isn't cut before its last word either
    if (whole || holdsMark(words)) {
      return (
        <Fragment key={i}>
          <Tag {...props}>{marked(words, linked)}</Tag>
          {after && <Hand seed={text + i + after}>{after}</Hand>}
        </Fragment>
      );
    }
    if (!after) {
      return (
        <Tag key={i} {...props}>
          <Hand seed={text + i}>{words}</Hand>
        </Tag>
      );
    }
    // Only the last marked word holds on to it, so the rest can still wrap
    const cut = words.search(/\S+$/);
    return (
      <span key={i}>
        {cut > 0 && (
          <Tag {...props}>
            <Hand seed={text + i}>{words.slice(0, cut)}</Hand>
          </Tag>
        )}
        <span className="sbi-nowrap">
          <Tag {...props}>
            <Hand seed={text + i + 'last'}>{words.slice(cut)}</Hand>
          </Tag>
          <Hand seed={text + i + after}>{after}</Hand>
        </span>
      </span>
    );
  });
}

/** A line drawn in pen, stretched along the words it marks */
const line = (box, path, color) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${box}' preserveAspectRatio='none'><path d='${path}' fill='none' stroke='${color}' stroke-width='1.5' stroke-linecap='round' vector-effect='non-scaling-stroke'/></svg>`)}")`;

/** The marks' lines in a thing's own ink, when it isn't the usual pen's; and its highlighter */
function inks(ink, highlight) {
  return {
    ...(ink && {
      '--pen-under': line('0 0 100 10', 'M1 5.5C18 3.8 34 6.6 52 5S84 3.6 99 4.8', ink),
      '--pen-strike': line('0 0 100 10', 'M1 6.2C22 3.6 40 7 60 4.6S88 5.8 99 3.8', ink),
      '--pen-ring': line('0 0 100 40', 'M58 3C28 0 3 7 3 20s25 18 50 17 45-7 44-19S70 2 40 5', ink),
      '--pen-link': line('0 0 100 10', 'M1 5.5C18 3.8 34 6.6 52 5S84 3.6 99 4.8', ink),
    }),
    ...(highlight && { '--pen-highlight': highlight }),
  };
}

/** How a thing's words are set, when not as its kind usually is: attributes for its CSS */
const setAs = ({ font, align }) => ({ 'data-font': font, 'data-align': align });

/**
 * Words written by hand: each sits a little off the line and leans its own way, by a
 * random amount that's the same on every visit (seeded by the words)
 */
export function Hand({ children, seed }) {
  const random = seeded(seed ?? children);
  // (a no-break space keeps two words as one: "2021 – now" never breaks)
  return children.split(/([^\S\u00a0]+)/).map((word, i) => {
    if (!word.trim()) return word;
    // ...and, as a pen presses harder on some words than others, its ink a little lighter or darker
    const style = {
      '--r': `${((random() - 0.5) * 2.6).toFixed(2)}deg`,
      '--y': `${((random() - 0.5) * 0.12).toFixed(3)}em`,
      '--ink-o': (0.8 + random() * 0.2).toFixed(2),
    };
    // (the hand's font draws a no-break space with no width: written as a plain one that
    // never breaks)
    const joined = word.includes('\u00a0');
    return (
      <span key={i} className="hw" style={joined ? { ...style, whiteSpace: 'nowrap' } : style}>
        {joined ? word.replace(/\u00a0/g, ' ') : word}
      </span>
    );
  });
}

/** How a block of words is off true: a lean and a nudge sideways, the same every visit */
export function offTrue(seed, lean = 1.6, shift = 2.4) {
  const random = seeded(seed);
  return { '--lean': `${((random() - 0.5) * lean).toFixed(2)}deg`, '--shift': `calc(var(--pu, 1cqw) * ${((random() - 0.5) * shift).toFixed(2)})` };
}

// Each feed is asked for once a visit, however often its page comes round
const feeds = new Map();
function recent(feed, count) {
  const key = `${feed}:${count}`;
  if (!feeds.has(key)) {
    feeds.set(
      key,
      fetchRecent(feed, count).catch((error) => {
        feeds.delete(key);
        throw error;
      }),
    );
  }
  return feeds.get(key);
}

// The posters lean a little, each its own way
const LEAN = [-2.5, 1.5, -1, 2, -1.5, 2.5, -2, 1];
const NOUN = { movie: 'films', tv: 'shows', game: 'games' };

/** The latest films, shows or games from Seen, taped in as small posters */
function Live({ item, common, near }) {
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!near || list) return;
    let cancelled = false;
    recent(item.feed, item.count)
      .then((items) => !cancelled && setList(items))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [near, list, item.feed, item.count]);

  const slots = list ?? Array.from({ length: item.count }, () => null);
  return (
    <div className="sbi sbi--live" {...common} style={{ ...common.style, '--cols': item.cols }} aria-busy={!list && !failed}>
      {item.heading && <h3 className="sbi-text__heading">{item.heading}</h3>}
      {failed ? (
        <p className="sbi-live__empty">couldn't reach Seen just now. try again later.</p>
      ) : list && list.length === 0 ? (
        <p className="sbi-live__empty">no {NOUN[item.feed]} logged yet.</p>
      ) : (
        <ul className="sbi-live__grid" aria-label={`The latest ${NOUN[item.feed]}`}>
          {slots.map((entry, i) => (
            <li key={entry ? `${entry.tmdbUrl}-${entry.watchedOn}-${i}` : i} className="sbi-poster" style={{ '--lean': `${LEAN[i % LEAN.length]}deg` }}>
              {entry ? (
                <a
                  href={entry.tmdbUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sbi-poster__link"
                  aria-label={item.titles === false ? entry.title : undefined}
                >
                  <span className="sbi-poster__picture">
                    {entry.posterUrl && <img src={sized(entry.posterUrl)} alt="" decoding="async" draggable="false" />}
                  </span>
                  {item.titles !== false && (
                    <span className="sbi-poster__title">
                      {entry.title}
                      {entry.season != null && entry.episode != null && ` s${entry.season}e${entry.episode}`}
                    </span>
                  )}
                  {/* One tag at the poster's foot, the rest of the poster left clear: the episode (with
                      no title under the poster, it still says which one) and the rating */}
                  {(() => {
                    const episode = item.titles === false && entry.season != null && entry.episode != null;
                    if (!episode && entry.rating == null) return null;
                    return (
                      <span className="sbi-poster__tag">
                        {episode && (
                          <span>
                            <small>S</small>
                            <b>{entry.season}</b>
                            <small className="sbi-poster__gap">E</small>
                            <b>{entry.episode}</b>
                          </span>
                        )}
                        {episode && entry.rating != null && <i className="sbi-poster__dot" aria-hidden="true" />}
                        {entry.rating != null && (
                          <span>
                            <b>{entry.rating}</b>
                            <small>/10</small>
                          </span>
                        )}
                      </span>
                    );
                  })()}
                </a>
              ) : (
                <span className="sbi-poster__picture" />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}


/**
 * A patch filled in with a marker: strokes side by side, each a little off the last, uneven
 * at both ends, and darker where two overlap (they multiply, as marker ink does). A filter
 * of long streaks thins the ink along each stroke.
 */
function MarkerPatch({ item, common }) {
  const { color, ratio = 1, strokes = 9, across = false, seed = 1 } = item;
  let state = Math.imul(seed + 1, 0x9e3779b9);
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let r = Math.imul(state ^ (state >>> 15), 1 | state);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  const W = 100;
  const H = 100 * ratio;
  // Along the strokes' length and across them, whichever way they run
  const long = across ? W : H;
  const wide = across ? H : W;
  const step = wide / strokes;
  const id = `sbi-marker-${seed}-${strokes}`;
  const paths = Array.from({ length: strokes }, (_, i) => {
    const a = i * step - step * 0.12 + (random() - 0.5) * step * 0.2;
    const b = (i + 1) * step + step * 0.12 + (random() - 0.5) * step * 0.2;
    const start = random() * long * 0.09;
    const end = long - random() * long * 0.11;
    const lean = (random() - 0.5) * step * 0.3;
    const points = [
      [a, start + random() * 2],
      [b, start + random() * 2.5],
      [b + lean, end - random() * 3],
      [a + lean, end + random() * 2],
    ].map(([u, v]) => (across ? `${v.toFixed(1)},${u.toFixed(1)}` : `${u.toFixed(1)},${v.toFixed(1)}`));
    return <polygon key={i} points={points.join(' ')} opacity={0.62 + random() * 0.2} />;
  });
  return (
    <svg className="sbi sbi--marker" viewBox={`0 0 ${W} ${H}`} {...common} aria-hidden="true">
      <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency={across ? '0.012 0.5' : '0.5 0.012'} numOctaves="2" seed={seed} result="streaks" />
        <feColorMatrix in="streaks" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.55" result="thin" />
        <feComposite in="SourceGraphic" in2="thin" operator="in" result="inked" />
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed={seed + 7} result="wobble" />
        <feDisplacementMap in="inked" in2="wobble" scale="2.2" />
      </filter>
      <g fill={color} filter={`url(#${id})`} style={{ mixBlendMode: 'multiply' }}>
        {paths}
      </g>
    </svg>
  );
}

/**
 * A small drawing, as in a sketchbook: pencil lines that set it out, a marker fill that
 * multiplies with the paper, and an outline in ink, all a little unsteady.
 */
function Drawing({ item, common }) {
  const { color, accent } = item;
  const ink = '#2a2622';
  return (
    <svg className="sbi sbi--drawing" viewBox="0 0 100 52" {...common} aria-hidden="true">
      <filter id="sbi-drawing-hand" x="-5%" y="-10%" width="110%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="3" result="wobble" />
        <feDisplacementMap in="SourceGraphic" in2="wobble" scale="1.6" />
      </filter>
      <filter id="sbi-drawing-marker" x="-5%" y="-10%" width="110%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.015 0.6" numOctaves="2" seed="5" result="streaks" />
        <feColorMatrix in="streaks" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.5" result="thin" />
        <feComposite in="SourceGraphic" in2="thin" operator="in" result="inked" />
        <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="9" result="wobble" />
        <feDisplacementMap in="inked" in2="wobble" scale="1.8" />
      </filter>
      {/* pencil: the ground, the wheels' circles and the deck's line, drawn past their ends */}
      <g fill="none" stroke="#55565a" strokeWidth="0.35" opacity="0.55" filter="url(#sbi-drawing-hand)">
        <path d="M2 41.5 L99 40.5" />
        <path d="M10 22.5 L92 21.5" />
        <ellipse cx="27" cy="34" rx="8.5" ry="8" />
        <ellipse cx="74" cy="34" rx="8.5" ry="8" />
        <path d="M27 10 L27 46 M74 10 L74 46" />
      </g>
      {/* marker: the deck, the wheels and a shadow on the ground */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#sbi-drawing-marker)" style={{ mixBlendMode: 'multiply' }}>
        <path d="M5 13 Q10 21 20 22 L81 22 Q91 21 96 13" stroke={color} strokeWidth="5.2" opacity="0.85" />
        <path d="M22 44 L80 43.5" stroke="#8a8782" strokeWidth="3" opacity="0.5" />
        <circle cx="27" cy="34" r="5.6" fill={accent} opacity="0.9" />
        <circle cx="74" cy="34" r="5.6" fill={accent} opacity="0.9" />
      </g>
      {/* ink: the outline, the trucks and the wheels' bolts */}
      <g fill="none" stroke={ink} strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" filter="url(#sbi-drawing-hand)">
        <path d="M3.5 10.5 Q9 18.5 20 19.3 L81 19.3 Q91.5 18.5 97.5 10.5" />
        <path d="M4.5 15.5 Q10 24 20 24.8 L81 24.8 Q91 24 96.5 15.5" />
        <path d="M3.5 10.5 Q3 13 4.5 15.5 M97.5 10.5 Q98 13 96.5 15.5" />
        <path d="M23 25 L24.5 29 M31 25 L29.5 29 M70 25 L71.5 29 M78 25 L76.5 29" />
        <circle cx="27" cy="34" r="6" />
        <circle cx="74" cy="34" r="6" />
        <circle cx="27" cy="34" r="1.3" />
        <circle cx="74" cy="34" r="1.3" />
        <path d="M84 30 L93 30 M86 34.5 L97 34.5" strokeWidth="0.6" />
      </g>
    </svg>
  );
}
