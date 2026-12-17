/**
 * IGDB's game covers come from Seen at twice their size (t_cover_big_2x, 528px wide); the
 * site shows them at most about 175px wide (the cover flow's front poster), so IGDB's 264px
 * size (t_cover_big) is plenty. TMDB's posters already come at w342 and pass unchanged.
 */
export function sized(url: string): string {
  return url.replace('/t_cover_big_2x/', '/t_cover_big/');
}

/** A poster or cover for a 48px tile (96px at 2x): TMDB's w154, IGDB's small cover at 2x */
export function thumb(url: string): string {
  return url.replace(/\/t\/p\/w\d+\//, '/t/p/w154/').replace(/\/t_cover_big(_2x)?\//, '/t_cover_small_2x/');
}

