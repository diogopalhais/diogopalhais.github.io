/**
 * Spotify Now Playing Worker
 *
 * Cloudflare Worker that fetches the currently playing track (or podcast episode)
 * from Spotify. Returns JSON with its info, or { isPlaying: false } when nothing is
 * playing, with the last thing heard in `lastPlayed` (the paused track, or the latest
 * from the listening history; that needs the token to carry the
 * user-read-recently-played scope, and is simply left out when it doesn't). When
 * something goes wrong it says what, in an `error` field, instead of passing a failure
 * off as silence (no secrets are ever included).
 */

async function getAccessToken(env) {
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization:
        'Basic ' + btoa(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`),
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: env.SPOTIFY_REFRESH_TOKEN,
    }),
  });

  const data = await response.json().catch(() => ({}));
  // e.g. "invalid_grant": the refresh token was revoked or has expired
  if (!response.ok || !data.access_token) {
    throw new Error(`spotify token refresh failed: ${data.error ?? response.status}${data.error_description ? ` (${data.error_description})` : ''}`);
  }
  return data;
}

/** A track or podcast episode as the site shows it */
function describe(item) {
  const isEpisode = item.type === 'episode';
  return {
    title: item.name,
    artist: isEpisode ? item.show?.name : item.artists.map((artist) => artist.name).join(', '),
    album: isEpisode ? item.show?.name : item.album.name,
    albumImage: (isEpisode ? item.images : item.album.images)?.[0]?.url,
    songUrl: item.external_urls.spotify,
  };
}

/** The latest track in the listening history, or undefined if it can't be read */
async function getLastPlayed(access_token) {
  const response = await fetch('https://api.spotify.com/v1/me/player/recently-played?limit=1', {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  // 401/403: the token wasn't granted user-read-recently-played
  if (!response.ok) return undefined;
  const data = await response.json();
  const latest = data.items?.[0];
  return latest?.track ? { ...describe(latest.track), playedAt: latest.played_at } : undefined;
}

async function getNowPlaying(env) {
  const { access_token } = await getAccessToken(env);
  const nothing = async () => ({ isPlaying: false, lastPlayed: await getLastPlayed(access_token) });

  // Podcast episodes only come back when asked for alongside tracks
  const response = await fetch(
    'https://api.spotify.com/v1/me/player/currently-playing?additional_types=track,episode',
    {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    }
  );

  // 204: nothing is playing at all
  if (response.status === 204) {
    return nothing();
  }

  if (!response.ok) {
    throw new Error(`spotify api error: ${response.status}`);
  }

  const song = await response.json();

  if (!song.item) {
    return nothing();
  }

  // Paused: what's paused is the last thing played, as of now
  if (!song.is_playing) {
    return { isPlaying: false, lastPlayed: { ...describe(song.item), playedAt: new Date().toISOString(), paused: true } };
  }

  return { isPlaying: true, ...describe(song.item) };
}

export default {
  async fetch(request, env) {
    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // Handle preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      const data = await getNowPlaying(env);

      return new Response(JSON.stringify(data), {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=30',
          ...corsHeaders,
        },
      });
    } catch (error) {
      return new Response(JSON.stringify({ isPlaying: false, error: error.message }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
          ...corsHeaders,
        },
      });
    }
  },
};

