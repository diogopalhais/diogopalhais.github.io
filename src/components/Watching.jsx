import { useState, useEffect } from 'react';

const API_URL = 'https://api.seen.diogopalhais.xyz/api/v1/public/recent';
const LIMIT = 6;

async function fetchRecent(type, limit) {
  const res = await fetch(`${API_URL}?type=${type}&limit=${limit}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const items = Array.isArray(json.items) ? json.items : [];
  // The API filters by type; keep a client-side guard so a mixed payload never leaks across sections.
  return items.filter((i) => i.mediaType === type).slice(0, limit);
}

export default function Watching({ limit = LIMIT }) {
  const [movies, setMovies] = useState(null);
  const [shows, setShows] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const [m, t] = await Promise.allSettled([fetchRecent('movie', limit), fetchRecent('tv', limit)]);
      if (cancelled) return;
      if (m.status === 'rejected' || t.status === 'rejected') {
        console.error('Failed to fetch watch history:', m.reason ?? t.reason);
        setError(true);
      }
      setMovies(m.status === 'fulfilled' ? m.value : []);
      setShows(t.status === 'fulfilled' ? t.value : []);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [limit]);

  if (movies === null || shows === null) {
    return <LoadingSkeleton count={limit} />;
  }

  const emptyMessage = (what) => (error ? 'Could not load watch history right now' : `No ${what} logged yet`);

  return (
    <div className="space-y-12">
      <section>
        <SectionHeader icon="🎬" title="Recently Watched Movies" />
        {movies.length > 0 ? (
          <Grid items={movies} />
        ) : (
          <EmptyState message={emptyMessage('movies')} />
        )}
      </section>

      <section>
        <SectionHeader icon="📺" title="Recently Watched Shows" />
        {shows.length > 0 ? (
          <Grid items={shows} />
        ) : (
          <EmptyState message={emptyMessage('shows')} />
        )}
      </section>

      {/* Attribution, required by the TMDB API terms */}
      <div className="pt-2 text-center">
        <p className="text-text-muted text-xs">
          Metadata from{' '}
          <a
            href="https://www.themoviedb.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-accent transition-colors"
          >
            TMDB
          </a>
          . This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
      </div>
    </div>
  );
}

function Grid({ items }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
      {items.map((item) => (
        <WatchCard key={`${item.tmdbUrl}-${item.watchedOn}-${item.season}-${item.episode}`} item={item} />
      ))}
    </div>
  );
}

function SectionHeader({ icon, title }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <span className="text-sm">{icon}</span>
      <h3 className="text-text-muted text-sm font-medium tracking-wider uppercase">{title}</h3>
    </div>
  );
}

function WatchCard({ item }) {
  const isShow = item.mediaType === 'tv';
  const episodeLabel =
    isShow && item.season != null && item.episode != null
      ? `S${String(item.season).padStart(2, '0')}E${String(item.episode).padStart(2, '0')}`
      : null;

  return (
    <a
      href={item.tmdbUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="group border-border/50 bg-card/50 hover:border-accent/30 relative overflow-hidden rounded-xl border transition-all"
      title={`${item.title}${item.year ? ` (${item.year})` : ''}`}
    >
      <div className="aspect-[2/3]">
        {item.posterUrl ? (
          <img
            src={item.posterUrl}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="bg-border text-text-muted flex h-full w-full items-center justify-center">
            <FilmIcon className="h-8 w-8" />
          </div>
        )}
      </div>

      {/* Rating badge */}
      {item.rating != null && (
        <div className="absolute top-2 right-2 flex items-center gap-0.5 rounded-full bg-black/70 px-1.5 py-0.5 backdrop-blur-sm">
          <span className="text-xs text-amber-400">★</span>
          <span className="text-xs font-semibold text-white">{item.rating}</span>
        </div>
      )}

      {/* Episode badge (shows only) */}
      {episodeLabel && (
        <div className="absolute top-2 left-2 rounded-full bg-black/70 px-1.5 py-0.5 backdrop-blur-sm">
          <span className="text-xs font-medium text-white">{episodeLabel}</span>
        </div>
      )}

      {/* Title overlay */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-3 pt-10">
        <p className="truncate text-xs font-medium text-white">{item.title}</p>
        <p className="flex items-center justify-between text-xs text-white/60">
          <span>{item.year}</span>
          {item.watchedOn && <time dateTime={item.watchedOn}>{formatWatchedOn(item.watchedOn)}</time>}
        </p>
      </div>
    </a>
  );
}

/** "2026-09-13" -> "13 Sep", or "13 Sep 2025" when not the current year. */
function formatWatchedOn(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return '';
  const date = new Date(Date.UTC(y, m - 1, d));
  const sameYear = y === new Date().getFullYear();
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
    timeZone: 'UTC',
  });
}

function LoadingSkeleton({ count = LIMIT }) {
  return (
    <div className="space-y-12">
      {[0, 1].map((section) => (
        <div key={section}>
          <div className="bg-border mb-4 h-4 w-40 animate-pulse rounded" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
            {[...Array(count)].map((_, i) => (
              <div key={i} className="bg-border aspect-[2/3] animate-pulse rounded-xl" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="border-border/50 bg-card/30 rounded-xl border border-dashed p-8 text-center">
      <FilmIcon className="text-text-muted/50 mx-auto h-8 w-8" />
      <p className="text-text-muted mt-2 text-sm">{message}</p>
    </div>
  );
}

function FilmIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 01-1.125-1.125M3.375 19.5h1.5C5.496 19.5 6 18.996 6 18.375m-3.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-1.5A1.125 1.125 0 0118 18.375M20.625 4.5H3.375m17.25 0c.621 0 1.125.504 1.125 1.125M20.625 4.5h-1.5C18.504 4.5 18 5.004 18 5.625m3.75 0v1.5c0 .621-.504 1.125-1.125 1.125M3.375 4.5c-.621 0-1.125.504-1.125 1.125M3.375 4.5h1.5C5.496 4.5 6 5.004 6 5.625m-3.75 0v1.5c0 .621.504 1.125 1.125 1.125m0 0h1.5m-1.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125m1.5-3.75C5.496 8.25 6 7.746 6 7.125v-1.5M4.875 8.25C5.496 8.25 6 8.754 6 9.375v1.5m0-5.25v5.25m0-5.25C6 5.004 6.504 4.5 7.125 4.5h9.75c.621 0 1.125.504 1.125 1.125m1.125 2.625h1.5m-1.5 0A1.125 1.125 0 0118 7.125v-1.5m1.125 2.625c-.621 0-1.125.504-1.125 1.125v1.5m2.625-2.625c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125M18 5.625v5.25M7.125 12h9.75m-9.75 0A1.125 1.125 0 016 10.875M7.125 12C6.504 12 6 12.504 6 13.125m0-2.25C6 11.496 5.496 12 4.875 12M18 10.875c0 .621-.504 1.125-1.125 1.125M18 10.875c0 .621.504 1.125 1.125 1.125m-2.25 0c.621 0 1.125.504 1.125 1.125m-12 5.25v-5.25m0 5.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125m-12 0v-1.5c0-.621-.504-1.125-1.125-1.125M18 18.375v-5.25m0 5.25v-1.5c0-.621.504-1.125 1.125-1.125M18 13.125v1.5c0 .621.504 1.125 1.125 1.125M18 13.125c0-.621.504-1.125 1.125-1.125M6 13.125v1.5c0 .621-.504 1.125-1.125 1.125M6 13.125C6 12.504 5.496 12 4.875 12m-1.5 0h1.5m-1.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125M19.125 12h1.5m0 0c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125m-17.25 0h1.5m14.25 0h1.5"
      />
    </svg>
  );
}
