import { posterTitleSize } from '@/data/posters';
import PosterLabel from './PosterLabel.jsx';
import './poster.css';

/**
 * A project's poster: its screen in a phone and/or a laptop, drawn in CSS (no device
 * artwork), on its own background, with an eyebrow, the name and a line about it. One
 * component for everywhere: Astro renders it as plain HTML on /dev/poster and in the
 * sandbox, the work page's carousel renders it inside its island. Sizes and layers are in
 * poster.css; lib/poster-tilt.ts makes the layers follow the cursor.
 *
 * Both screens are drawn whenever they're known, and `device` decides which show, so a page
 * can switch between them. Pass the screen URLs (lib/poster-screens.ts makes them).
 * The words come as a headline, or as a label in the studio look; `allLooks` draws both,
 * for pages that switch looks (the sandbox, /dev/poster), and the CSS shows the right one.
 */
// How many thin layers make up the phone's body behind its front: its side, 24 × 4 poster
// pixels deep, a little chunkier than life so it reads at a glance
const PLATES = Array.from({ length: 24 }, (_, i) => i + 1);
// The laptop's lid and base, the same way (studio look; see poster.css)
const LID_PLATES = Array.from({ length: 6 }, (_, i) => i + 1);
const BASE_PLATES = Array.from({ length: 12 }, (_, i) => i + 1);
// A Windows desktop's taskbar: the pinned apps after Start, as plain tiles
const TASKBAR_APPS = [1, 2, 3, 4];

/**
 * @param {{ poster: any, phone?: string, laptop?: string, titleSize?: number, allLooks?: boolean }} props
 */
export default function ProjectPoster({ poster, phone, laptop, titleSize = posterTitleSize(poster.title), allLooks = false }) {
  const showPhone = Boolean(phone) && poster.device !== 'macbook';
  const showLaptop = Boolean(laptop) && poster.device !== 'iphone';
  const layout = showPhone && showLaptop ? 'both' : showLaptop ? 'macbook' : 'iphone';
  const look = poster.look ?? 'flat';
  // The studio look is the tilted phone, set in a room: it shares the phone's build
  const studio = look === 'studio';
  // A Windows laptop: its screenshot is an app's window, shown open on a Windows desktop
  const windows = poster.os === 'windows';
  const style = { '--ink': poster.ink ?? '#f4f2ee' };
  // In the studio, the background is the wall's colour; the floor and shadows come from it
  if (studio) style['--wall'] = poster.background;
  if (poster.shadeTurn != null) style['--turn'] = poster.shadeTurn;
  if (poster.frame) style['--frame'] = poster.frame;
  if (poster.angle != null) style['--angle'] = `${poster.angle}deg`;

  return (
    <div
      className={`poster poster--${layout} ${studio ? 'poster--tilted poster--studio' : `poster--${look}`}${windows ? ' poster--windows' : ''}`}
      data-poster={poster.slug}
      style={style}
    >
      <div className="poster__bg" data-part="bg" style={studio ? undefined : { background: poster.background }}>
        {/* Studio: the floor, and the phone's shadow on the wall and the floor (see poster.css) */}
        <span className="room__floor" aria-hidden="true" />
        <span className="room__shade" data-part="shade" aria-hidden="true">
          <span className="room__shade-wall" />
          <span className="room__shade-floor" />
          <span className="room__contact" />
          <span className="room__shade-laptop" />
          <span className="room__contact-laptop" />
        </span>
      </div>

      <div className="poster__text" data-part="text" hidden={poster.text === false}>
        {(!studio || allLooks) && (
          <>
            <p className="poster__eyebrow" data-part="eyebrow" hidden={!poster.eyebrow}>
              {poster.eyebrow}
            </p>
            <p className="poster__title" data-part="title" style={{ fontSize: `calc(${titleSize} * var(--u))` }}>
              {poster.title}
            </p>
            <p className="poster__tagline" data-part="tagline" hidden={!poster.tagline}>
              {poster.tagline}
            </p>
          </>
        )}
        {/* The studio's words are an industrial label down the side (PosterLabel.jsx) */}
        {(studio || allLooks) && <PosterLabel poster={poster} />}
      </div>

      <div className="poster__stage">
        <div className="laptop" data-part="laptop" hidden={!showLaptop}>
          <div className="laptop__lid">
            {/* The lid's aluminium back, layer by layer (studio look) */}
            <span className="laptop__shell" aria-hidden="true">
              {LID_PLATES.map((k) => (
                <span key={k} className="laptop__plate" style={{ '--k': k }} />
              ))}
            </span>
            <div className="laptop__screen">
              {windows ? (
                <div className="desktop" aria-hidden="true">
                  <span className="desktop__wallpaper" />
                  {laptop && <img className="desktop__window" src={laptop} alt="" draggable="false" />}
                  <span className="desktop__taskbar">
                    <span className="desktop__start" />
                    <span className="desktop__search" />
                    {TASKBAR_APPS.map((k) => (
                      <span key={k} className="desktop__app" style={{ '--k': k }} />
                    ))}
                    <span className="desktop__clock">16:44</span>
                  </span>
                </div>
              ) : (
                // A web page: in a dark browser window, open on the desktop under the menu bar
                <div className="browser" aria-hidden="true">
                  <span className="browser__menubar" />
                  <span className="browser__window">
                    <span className="browser__bar">
                      <span className="browser__lights">
                        <span />
                        <span />
                        <span />
                      </span>
                      <span className="browser__address">{poster.site}</span>
                    </span>
                    {laptop && <img className="browser__page" src={laptop} alt="" draggable="false" />}
                  </span>
                </div>
              )}
              <span className="laptop__notch" hidden={windows} />
            </div>
          </div>
          <div className="laptop__base">
            {/* Studio: the base lies flat, its keyboard and trackpad on top, its body below */}
            <span className="laptop__slab" aria-hidden="true">
              {BASE_PLATES.map((k) => (
                <span key={k} className="laptop__plate" style={{ '--k': k }} />
              ))}
            </span>
            <span className="laptop__keys" aria-hidden="true" />
            <span className="laptop__pad" aria-hidden="true" />
          </div>
        </div>

        {/* The phone's shadow on the wall behind it (tilted look; see poster.css). It sits in
            the same 3D stage as the phone, so it always lines up with it */}
        <div className="poster__cast" data-part="cast" aria-hidden="true" hidden={!showPhone} />

        <div className="phone" data-part="phone" hidden={!showPhone}>
          {/* The body behind the front, layer by layer (tilted look; see poster.css) */}
          <span className="phone__body" aria-hidden="true">
            {PLATES.map((k) => (
              <span key={k} className="phone__plate" style={{ '--k': k }} />
            ))}
          </span>
          <div className="phone__screen">
            {phone && <img src={phone} alt="" draggable="false" />}
            <span className="phone__island" />
          </div>
        </div>
      </div>
    </div>
  );
}
