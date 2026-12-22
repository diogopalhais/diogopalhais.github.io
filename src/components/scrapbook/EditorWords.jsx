/**
 * The fields the scrapbook's editor (ScrapbookEditor.jsx, in dev only) has for words and
 * links. Words are typed as they're kept in scrapbook.ts, with their marks in them
 * (**highlighted**, [a link](/work/): ScrapbookItem.jsx has them all); the buttons over the
 * field put a mark round what's selected, or the word the caret is in, and take it off again.
 */
import { useId, useRef, useState } from 'react';
import { linkTo } from './links.js';

const TOOLS = [
  {
    name: 'Highlight',
    open: '**',
    close: '**',
    sample: <mark>A</mark>,
    keys: '⇧⌘H',
  },
  {
    name: 'Heavier ink',
    open: '!!',
    close: '!!',
    sample: <b>B</b>,
    keys: '⌘B',
  },
  { name: 'Underline', open: '__', close: '__', sample: <u>U</u>, keys: '⌘U' },
  { name: 'Cross out', open: '~~', close: '~~', sample: <s>S</s>, keys: '⇧⌘X' },
  {
    name: 'Ring',
    open: '((',
    close: '))',
    sample: <span className="sbe-ring">O</span>,
    keys: '⇧⌘O',
  },
];
const LINK = /\[([^\]\n]+)\]\(([^()\s]+)\)/g;

/** What a button works on: the selection without the spaces at its ends, or the caret's word */
function reach(text, start, end) {
  if (start === end) {
    while (start > 0 && !/\s/.test(text[start - 1])) start -= 1;
    while (end < text.length && !/\s/.test(text[end])) end += 1;
  }
  while (start < end && /\s/.test(text[start])) start += 1;
  while (end > start && /\s/.test(text[end - 1])) end -= 1;
  return [start, end];
}

/** The text with a mark put round start to end (each line on its own: a mark ends with its
 * line), or taken off when it's there; and what to select after it */
export function toggleMark(text, from, to, open, close) {
  const [start, end] = reach(text, from, to);
  if (start === end) return null;
  const words = text.slice(start, end);
  // Round the selection already, just outside it or just inside
  if (
    text.slice(start - open.length, start) === open &&
    text.slice(end, end + close.length) === close
  ) {
    return {
      text:
        text.slice(0, start - open.length) +
        words +
        text.slice(end + close.length),
      start: start - open.length,
      end: end - open.length,
    };
  }
  const inside = words.slice(open.length, words.length - close.length);
  if (
    words.length > open.length + close.length &&
    words.startsWith(open) &&
    words.endsWith(close) &&
    !inside.includes(open)
  ) {
    return {
      text: text.slice(0, start) + inside + text.slice(end),
      start,
      end: start + inside.length,
    };
  }
  const put = words
    .split('\n')
    .map((line) => (line.trim() ? open + line.trim() + close : line))
    .join('\n');
  // (one line: its words stay selected, so another mark can go on them)
  const shift = words.includes('\n') ? 0 : open.length;
  return {
    text: text.slice(0, start) + put + text.slice(end),
    start: start + shift,
    end: start + put.length - shift,
  };
}

/** The link in the words that start to end touches, if any */
export function linkAt(text, start, end) {
  for (const match of text.matchAll(LINK)) {
    if (start < match.index + match[0].length && end > match.index)
      return {
        start: match.index,
        end: match.index + match[0].length,
        words: match[1],
        to: match[2],
      };
    if (
      start === end &&
      start >= match.index &&
      start <= match.index + match[0].length
    )
      return {
        start: match.index,
        end: match.index + match[0].length,
        words: match[1],
        to: match[2],
      };
  }
  return null;
}

const NOT_A_LINK =
  'Type a web address, an email, or a page here such as /work/ or #scrapbook/media.';

/** Words with their marks: `lines` keeps them as a list, one a line */
export function Words({
  label,
  value,
  onChange,
  links = true,
  lines = false,
  rows = 3,
}) {
  const field = useRef(null);
  const id = useId();
  const [link, setLink] = useState(null);
  const [error, setError] = useState('');
  const text = lines ? value.join('\n') : value;
  const change = (next) => onChange(lines ? next.split('\n') : next);

  const put = ({ text: next, start, end }) => {
    change(next);
    // (once React has written the new words, which moves the caret to the end)
    requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.setSelectionRange(start, end);
    });
  };
  const mark = ({ open, close }) => {
    const { selectionStart, selectionEnd } = field.current;
    const next = toggleMark(text, selectionStart, selectionEnd, open, close);
    if (next) put(next);
    else field.current.focus();
  };
  const openLink = () => {
    const { selectionStart, selectionEnd } = field.current;
    setError('');
    const there = linkAt(text, selectionStart, selectionEnd);
    if (there) return setLink({ ...there, has: true });
    const [start, end] = reach(text, selectionStart, selectionEnd);
    const words = text.slice(start, end);
    if (words.includes('\n'))
      return setError('A link stays on one line: select words on one line.');
    if (/[[\]]/.test(words))
      return setError("A link's words can't have square brackets in them.");
    setLink({ start, end, words, to: '', has: false });
  };
  const putLink = () => {
    const to = linkTo(link.to);
    if (!to) return setError(NOT_A_LINK);
    if (!link.words.trim())
      return setError('Type the words that show the link.');
    // (a round bracket in the address would end the link early)
    const written = `[${link.words}](${to.replace(/\(/g, '%28').replace(/\)/g, '%29')})`;
    setLink(null);
    setError('');
    put({
      text: text.slice(0, link.start) + written + text.slice(link.end),
      start: link.start + written.length,
      end: link.start + written.length,
    });
  };
  const dropLink = () => {
    setLink(null);
    setError('');
    put({
      text: text.slice(0, link.start) + link.words + text.slice(link.end),
      start: link.start,
      end: link.start + link.words.length,
    });
  };

  const onKeyDown = (event) => {
    if (!(event.metaKey || event.ctrlKey)) return;
    const key = event.key.toLowerCase();
    const tool = event.shiftKey
      ? { h: 0, x: 3, o: 4 }[key]
      : { b: 1, u: 2 }[key];
    if (tool !== undefined) mark(TOOLS[tool]);
    else if (key === 'k' && links && !event.shiftKey) openLink();
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  // Enter puts the link in, Escape leaves it
  const onLinkKey = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      putLink();
    } else if (event.key === 'Escape') {
      setLink(null);
      setError('');
      field.current?.focus();
    }
  };

  return (
    <div className="sbe-field" data-wide>
      <label htmlFor={id}>{label}</label>
      <div
        className="sbe-tools"
        role="toolbar"
        aria-label={`Marks for ${label}`}
      >
        {TOOLS.map((tool) => (
          // (pressed without taking the focus, so the selection stays)
          <button
            key={tool.name}
            type="button"
            title={`${tool.name} (${tool.keys})`}
            aria-label={tool.name}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => mark(tool)}
          >
            {tool.sample}
          </button>
        ))}
        {links && (
          <button
            type="button"
            title="Link (⌘K)"
            aria-expanded={Boolean(link)}
            onPointerDown={(event) => event.preventDefault()}
            onClick={openLink}
          >
            Link
          </button>
        )}
      </div>
      <textarea
        id={id}
        ref={field}
        data-sbe-words
        rows={rows}
        value={text}
        onChange={(event) => change(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {link && (
        <div className="sbe-link">
          <label className="sbe-field">
            <span>words</span>
            <input
              type="text"
              value={link.words}
              onChange={(event) =>
                setLink({
                  ...link,
                  words: event.target.value.replace(/[[\]]/g, ''),
                })
              }
              onKeyDown={onLinkKey}
            />
          </label>
          <label className="sbe-field">
            <span>goes to</span>
            <input
              type="text"
              inputMode="url"
              autoFocus
              value={link.to}
              placeholder="example.com or /work/"
              onChange={(event) => setLink({ ...link, to: event.target.value })}
              onKeyDown={onLinkKey}
            />
          </label>
          <div className="sbe-row">
            <button type="button" onClick={putLink} data-main>
              {link.has ? 'Change link' : 'Add link'}
            </button>
            {link.has && (
              <button type="button" onClick={dropLink}>
                Remove link
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setLink(null);
                setError('');
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {error && (
        <p className="sbe-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Where the whole thing goes when it's clicked */
export function LinkField({ value, onChange, hint }) {
  const id = useId();
  const [checked, setChecked] = useState(false);
  const wrong = checked && value && !linkTo(value);
  return (
    <div className="sbe-field" data-wide>
      <label htmlFor={id}>link, for the whole thing</label>
      <input
        id={id}
        type="text"
        inputMode="url"
        value={value ?? ''}
        placeholder="none (example.com or /work/)"
        aria-invalid={wrong || undefined}
        aria-describedby={wrong ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value || undefined)}
        onBlur={() => {
          setChecked(true);
          // Written in full once it's left: example.com is kept as https://example.com
          const to = linkTo(value);
          if (to && to !== value) onChange(to);
        }}
      />
      {wrong && (
        <p className="sbe-error" id={`${id}-error`} role="alert">
          {NOT_A_LINK}
        </p>
      )}
      {!wrong && value && hint && <p className="sbe-hint">{hint}</p>}
    </div>
  );
}

/** A few choices side by side, one of them picked */
export function Choice({ label, options, value, onChange }) {
  return (
    <div className="sbe-field" data-wide role="group" aria-label={label}>
      <span>{label}</span>
      <div className="sbe-choice">
        {options.map(([option, name, sample]) => (
          <button
            key={name}
            type="button"
            aria-pressed={value === option}
            data-sample={sample}
            onClick={() => onChange(option)}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
