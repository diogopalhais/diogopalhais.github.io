import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import type { MoodboardItem } from '../data/moodboard';

/**
 * Moodboard — a scattered board of draggable cards (photos, polaroids,
 * stickers, notes, quotes). Drag to move, click to open a detail panel,
 * keyboard: focus an item, arrow keys to nudge, Enter/Space for details.
 *
 * Positions live in state as percentages of the board so the layout scales.
 */

interface Position {
  x: number;
  y: number;
}

interface DragState {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  origin: Position;
  moved: boolean;
  boardW: number;
  boardH: number;
  itemW: number;
  itemH: number;
}

export interface MoodboardProps {
  items: MoodboardItem[];
  /** CSS aspect-ratio for the board on small screens */
  aspectMobile?: string;
  /** CSS aspect-ratio for the board on md+ screens */
  aspectDesktop?: string;
  /** Show the reset button once things have been moved */
  allowReset?: boolean;
  className?: string;
}

const DRAG_THRESHOLD = 4;
const KEY_STEP = 2;

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

const hasDetail = (item: MoodboardItem) => Boolean(item.description || item.href);

export default function Moodboard({
  items,
  aspectMobile = '4 / 5',
  aspectDesktop = '2 / 1',
  allowReset = true,
  className = '',
}: MoodboardProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dragRef = useRef<DragState | null>(null);

  const initialPositions = useMemo(
    () => Object.fromEntries(items.map((i) => [i.id, { x: i.x, y: i.y }])) as Record<string, Position>,
    [items],
  );

  const [positions, setPositions] = useState<Record<string, Position>>(initialPositions);
  const [order, setOrder] = useState<string[]>(() => items.map((i) => i.id));
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    // Let the intro animation play once, then drop it so drags are instant.
    const t = window.setTimeout(() => setEntered(true), items.length * 60 + 700);
    return () => window.clearTimeout(t);
  }, [items.length]);

  const activeItem = activeId ? items.find((i) => i.id === activeId) ?? null : null;

  useEffect(() => {
    if (!activeItem) return;
    closeRef.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setActiveId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeItem]);

  const bringToFront = useCallback((id: string) => {
    setOrder((prev) => (prev[prev.length - 1] === id ? prev : [...prev.filter((x) => x !== id), id]));
  }, []);

  const moveTo = useCallback((id: string, x: number, y: number, itemW: number, itemH: number, boardW: number, boardH: number) => {
    const maxX = 100 - (itemW / boardW) * 100;
    const maxY = 100 - (itemH / boardH) * 100;
    setPositions((prev) => ({
      ...prev,
      [id]: { x: clamp(x, 0, Math.max(maxX, 0)), y: clamp(y, 0, Math.max(maxY, 0)) },
    }));
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>, id: string) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const board = boardRef.current;
    if (!board) return;
    const el = e.currentTarget;
    const boardRect = board.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    const origin = positions[id] ?? { x: 0, y: 0 };

    dragRef.current = {
      id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origin,
      moved: false,
      boardW: boardRect.width,
      boardH: boardRect.height,
      itemW: rect.width,
      itemH: rect.height,
    };
    el.setPointerCapture(e.pointerId);
    bringToFront(id);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!d.moved) {
      d.moved = true;
      setDraggingId(d.id);
      setDirty(true);
    }
    moveTo(d.id, d.origin.x + (dx / d.boardW) * 100, d.origin.y + (dy / d.boardH) * 100, d.itemW, d.itemH, d.boardW, d.boardH);
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>, item: MoodboardItem, cancelled = false) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    dragRef.current = null;
    setDraggingId(null);
    if (!d.moved && !cancelled && hasDetail(item)) setActiveId(item.id);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>, item: MoodboardItem) => {
    const board = boardRef.current;
    if (!board) return;
    const step = e.shiftKey ? KEY_STEP * 4 : KEY_STEP;
    const pos = positions[item.id] ?? { x: 0, y: 0 };
    const rect = e.currentTarget.getBoundingClientRect();
    const boardRect = board.getBoundingClientRect();
    const nudge = (dx: number, dy: number) => {
      e.preventDefault();
      bringToFront(item.id);
      setDirty(true);
      moveTo(item.id, pos.x + dx, pos.y + dy, rect.width, rect.height, boardRect.width, boardRect.height);
    };
    switch (e.key) {
      case 'ArrowLeft':
        return nudge(-step, 0);
      case 'ArrowRight':
        return nudge(step, 0);
      case 'ArrowUp':
        return nudge(0, -step);
      case 'ArrowDown':
        return nudge(0, step);
      case 'Enter':
      case ' ':
        if (hasDetail(item)) {
          e.preventDefault();
          bringToFront(item.id);
          setActiveId(item.id);
        }
        return;
      default:
        return;
    }
  };

  const reset = () => {
    setPositions(initialPositions);
    setOrder(items.map((i) => i.id));
    setDirty(false);
  };

  return (
    <div
      ref={boardRef}
      className={`moodboard ${entered ? 'moodboard--settled' : ''} ${className}`}
      style={{ ['--mb-aspect-mobile' as string]: aspectMobile, ['--mb-aspect-desktop' as string]: aspectDesktop }}
    >
      {items.map((item, index) => {
        const pos = positions[item.id] ?? { x: item.x, y: item.y };
        const z = order.indexOf(item.id) + 1;
        const isDragging = draggingId === item.id;
        const interactive = hasDetail(item);
        return (
          <div
            key={item.id}
            role={interactive ? 'button' : undefined}
            tabIndex={0}
            aria-label={item.title ?? item.alt ?? item.body ?? item.id}
            className={`mb-item mb-item--${item.type} ${isDragging ? 'is-dragging' : ''} ${interactive ? 'has-detail' : ''}`}
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              width: `clamp(64px, ${item.width}%, 380px)`,
              zIndex: z,
              ['--mb-rotate' as string]: `${item.rotate ?? 0}deg`,
              ['--mb-delay' as string]: `${index * 60}ms`,
            }}
            onPointerDown={(e) => onPointerDown(e, item.id)}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => endDrag(e, item)}
            onPointerCancel={(e) => endDrag(e, item, true)}
            onKeyDown={(e) => onKeyDown(e, item)}
          >
            <ItemContent item={item} />
          </div>
        );
      })}

      {allowReset && dirty && (
        <button type="button" className="mb-reset" onClick={reset} aria-label="Reset positions">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h5M20 20v-5h-5M5.6 9A7.5 7.5 0 0 1 19 10.5M18.4 15A7.5 7.5 0 0 1 5 13.5" />
          </svg>
          reset
        </button>
      )}

      {activeItem && (
        <div className="mb-overlay" onPointerDown={() => setActiveId(null)}>
          <div
            className="mb-detail"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`mb-detail-title-${activeItem.id}`}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <button ref={closeRef} type="button" className="mb-detail__close" onClick={() => setActiveId(null)} aria-label="Close">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <DetailMedia item={activeItem} />
            <div className="mb-detail__text">
              {activeItem.title && (
                <h4 id={`mb-detail-title-${activeItem.id}`} className="mb-detail__title">
                  {activeItem.title}
                </h4>
              )}
              {activeItem.body && !activeItem.description && <p className="mb-detail__body">{activeItem.body}</p>}
              {activeItem.description && <p className="mb-detail__body">{activeItem.description}</p>}
              {activeItem.href && (
                <a
                  href={activeItem.href}
                  className="mb-detail__link"
                  {...(activeItem.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                >
                  {activeItem.href.startsWith('http') ? 'Visit' : 'Read more'}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M17 7H7M17 7V17" />
                  </svg>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ItemContent({ item }: { item: MoodboardItem }) {
  const [failed, setFailed] = useState(false);
  const onError = () => setFailed(true);

  // Image missing (not added yet, or a bad path): show the emoji as a sticker instead of a broken image.
  if (failed && item.type !== 'note' && item.type !== 'quote') {
    return (
      <div className="mb-sticker">
        <span aria-hidden="true">{item.emoji ?? '🖼️'}</span>
      </div>
    );
  }

  switch (item.type) {
    case 'photo':
      return (
        <img
          src={item.src}
          alt={item.alt ?? item.title ?? ''}
          draggable={false}
          loading="lazy"
          onError={onError}
          className={`mb-photo ${item.round ? 'is-round' : ''}`}
        />
      );
    case 'polaroid':
      return (
        <figure className="mb-polaroid">
          <img src={item.src} alt={item.alt ?? item.title ?? ''} draggable={false} loading="lazy" onError={onError} />
          {item.title && <figcaption>{item.title}</figcaption>}
        </figure>
      );
    case 'sticker':
      return (
        <div className={`mb-sticker ${item.src ? 'mb-sticker--image' : ''}`}>
          {item.src ? (
            <img src={item.src} alt={item.alt ?? item.title ?? ''} draggable={false} loading="lazy" onError={onError} />
          ) : (
            <span aria-hidden="true">{item.emoji}</span>
          )}
        </div>
      );
    case 'note':
      return (
        <div className="mb-note">
          {item.title && <span className="mb-note__title">{item.title}</span>}
          {item.body && <p>{item.body}</p>}
        </div>
      );
    case 'quote':
      return (
        <blockquote className="mb-quote">
          <p>{item.body}</p>
        </blockquote>
      );
    default:
      return null;
  }
}

function DetailMedia({ item }: { item: MoodboardItem }) {
  const [failed, setFailed] = useState(false);
  if (item.src && !failed) {
    return (
      <img
        src={item.src}
        alt={item.alt ?? item.title ?? ''}
        onError={() => setFailed(true)}
        className={`mb-detail__image ${item.round ? 'is-round' : ''}`}
      />
    );
  }
  return item.emoji ? <div className="mb-detail__emoji">{item.emoji}</div> : null;
}
