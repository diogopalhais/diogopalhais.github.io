import { useEffect, useState } from 'react';
import { siSpotify } from 'simple-icons';
import './NowPlaying.css';

/*
 * What I'm listening to on Spotify, as one small line under the homepage's weather line: the
 * song and its artist, then the album's cover as a record turning (Spotify's logo on its edge),
 * the whole line a link to the song. The record is at the line's far end, grey and faint, so it
 * doesn't sit under the weather icon and pull the eye from it; it takes its colour under the
 * pointer.
 * Only while something plays: paused, stopped or unknown, there is no line. Read from a
 * Cloudflare Worker that asks Spotify, again every 30 seconds while the tab is open.
 */
const WORKER_URL = 'https://spotify-now-playing.palhais-diogo.workers.dev';
const EVERY = 30_000;

export default function NowPlaying() {
  // The track playing, or null for none
  const [track, setTrack] = useState(null);

  useEffect(() => {
    let timer = 0;
    let stopped = false;

    const check = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(WORKER_URL);
        const reply = await res.json();
        if (!stopped) setTrack(reply?.isPlaying && reply.title ? reply : null);
      } catch {
        if (!stopped) setTrack(null);
      }
    };

    check();
    timer = window.setInterval(check, EVERY);
    document.addEventListener('visibilitychange', check);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  if (!track) return null;

  return (
    <a className="playing" href={track.songUrl} target="_blank" rel="noopener noreferrer" title={`${track.title} by ${track.artist}, on Spotify`}>
      <span className="sr-only">Listening to </span>
      <span className="playing__title">{track.title}</span>
      <span className="playing__by">
        <span className="sr-only"> by </span>
        {track.artist}
      </span>
      <span className="sr-only"> on Spotify (opens in a new tab)</span>
      <Record cover={track.albumImage} />
    </a>
  );
}

/** The album's cover pressed into a record, turning while it plays (a plain black one when
 *  there is no cover), with Spotify's logo on its edge */
function Record({ cover }) {
  return (
    <span className="playing__cover" aria-hidden="true">
      <span className="playing__record">
        <span className="playing__disc">{cover && <img src={cover} alt="" width="22" height="22" decoding="async" />}</span>
      </span>
      <svg className="playing__spotify" viewBox="0 0 24 24">
        <path fill={`#${siSpotify.hex}`} d={siSpotify.path} />
      </svg>
    </span>
  );
}
