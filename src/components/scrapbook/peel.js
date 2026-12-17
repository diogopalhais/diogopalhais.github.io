/**
 * Turns one leaf as paper turns: lifted by its lower outer corner and folded over along a
 * line that sweeps across the sheet to the spine, not swung flat like a door.
 *
 * While it runs, the leaf lies flat and its two faces are placed by hand. The face still
 * down is cut off at the fold; the other is laid over it, mirrored in the fold line. Only
 * transforms change from frame to frame, so the pages are not painted again.
 *
 * Who calls it: Scrapbook.jsx, for a turn of a single paper leaf. Without it a leaf turns
 * on its hinge (the CSS transition), which is what covers and runs of leaves still do.
 */

// The corner is pulled to where it is going as by a spring that does not overshoot: away
// fast, then ever slower. STIFF is how fast, per second: a turn is all but over in a second.
// While a pointer holds the corner, it follows the pointer, more tightly (HELD)
const STIFF = 10;
const HELD = 32;

const css = (m) => `matrix(${m.a}, ${m.b}, ${m.c}, ${m.d}, ${m.e}, ${m.f})`;

/** The half of the plane past a line through `at`, on the side `normal` points to */
const half = (at, normal, reach) =>
  new DOMMatrix()
    .translate(at[0], at[1])
    .rotate((Math.atan2(normal[1], normal[0]) * 180) / Math.PI)
    .translate(0, -reach / 2);

/**
 * @param leaf the leaf's element
 * @param forward true when it turns from the right to the left
 * @param lift how far above the others to hold it, in px
 * @param rest how high it lies on its stack before the turn and after it, in px
 * @param delay how long it waits first, in ms: in a run of leaves, each starts after the last
 * @param quick how many times faster than usual it folds over (a jump to a far page)
 * @param order its place in that run, and count, how many are in it. A leaf that starts
 *   earlier lies above the later ones where it is still down, and under them once it is over.
 * @param hold true when a pointer holds the corner: it goes where `to` says until `release`
 * @returns end(), which ends the turn at once; to(far), where a held corner should be, from
 *   1 (not turned) to 0 (turned); release(over), to let it go, over or back; far() and
 *   speed(), where the corner is and how fast it moves
 */
export function peel(leaf, forward, { lift, rest, delay = 0, order = 0, count = 1, hold = false, quick = 1 }) {
  const clips = [...leaf.querySelectorAll(':scope > .scrapbook__clip')];
  const [front, back] = clips;
  if (!front || !back) return { end() {}, to() {}, release() {}, far: () => 0, speed: () => 0 };
  const W = leaf.offsetWidth;
  const H = leaf.offsetHeight;
  // A clip reaches as far as the sheet can: no further, or the browser holds huge layers
  const reach = Math.ceil(Math.hypot(W, H) * 2.1);
  const down = forward ? front : back;
  const over = forward ? back : front;
  const face = (clip) => clip.querySelector(':scope > .scrapbook__face');

  // Shading on the sheet that comes over: dark in the fold, then a line of light
  const shade = document.createElement('div');
  shade.className = 'scrapbook__peel-shade';
  shade.style.height = `${reach}px`;
  // (in a box the page's size: a page with cardstock does not cut what is on it at its edge)
  const page = document.createElement('div');
  page.className = 'scrapbook__peel-page';
  page.append(shade);
  face(over).append(page);
  // Its shadow on what lies under it
  const cast = document.createElement('div');
  cast.className = 'scrapbook__peel-cast';
  Object.assign(cast.style, { width: `${W}px`, height: `${H}px` });
  over.prepend(cast);

  // The leaf's index tab is part of the sheet: one copy of it stays with the side still down,
  // one goes over with the other side, and the fold cuts both, as it does the faces
  const tabs = [...leaf.querySelectorAll(':scope > .scrapbook__tab')].flatMap((tab) =>
    [down, over].map((clip) => {
      const behind = clip === back;
      const ghost = document.createElement('div');
      ghost.className = 'scrapbook__tab-ghost';
      ghost.style.cssText = `width:${tab.offsetWidth}px;height:${tab.offsetHeight}px;--c:${tab.style.getPropertyValue('--c')};--on:${tab.style.getPropertyValue('--on')}`;
      const label = document.createElement('span');
      label.className = 'scrapbook__tab-face';
      if (behind) label.dataset.back = '';
      label.textContent = tab.textContent.slice(0, tab.textContent.length / 2);
      ghost.append(label);
      // On the back of the sheet it sticks out the other way
      return { ghost, clip, at: [behind ? -tab.offsetWidth : W, tab.offsetTop] };
    }),
  );

  // Held above the other leaves, it would look larger (it is nearer the eye): it is made
  // smaller by as much, about the point the eye looks at, so it does not jump as it rises
  const lifted = (() => {
    const book = leaf.parentElement;
    const stage = leaf.closest('.scrapbook__stage');
    const z = lift - order * 0.1;
    if (!book || !stage) return () => `translateZ(${z}px)`;
    const view = stage.getBoundingClientRect();
    const box = book.getBoundingClientRect();
    const k = box.width / book.offsetWidth || 1;
    const depth = parseFloat(getComputedStyle(stage).perspective) || 2400;
    const eye = [(view.left + view.width / 2 - (box.left + box.width / 2)) / k, (view.top + view.height / 2 - (box.top + box.height / 2)) / k];
    // It looks as large as it did on the stack it left, then as it will on the one it joins
    return (e) => {
      const by = (depth - k * z) / (depth - k * (rest[0] + (rest[1] - rest[0]) * e));
      return `translate(${eye[0]}px, ${eye[1]}px) scale(${by}) translate(${-eye[0]}px, ${-eye[1]}px) translateZ(${z}px)`;
    };
  })();

  // Until its turn comes, it stays as it was
  leaf.style.setProperty('--peel-leaf', leaf.style.transform);
  leaf.dataset.hold = '';
  const above = 0.5 + count * 0.1 + order * 0.2;
  const begin = () => {
    leaf.style.setProperty('--peel-leaf', lifted(0));
    delete leaf.dataset.hold;
    leaf.dataset.peel = '';
    for (const { ghost, clip } of tabs) clip.append(ghost);
    for (const clip of clips) {
      clip.style.width = `${reach / 2}px`;
      clip.style.height = `${reach}px`;
      Object.assign(face(clip).style, { width: `${W}px`, height: `${H}px` });
    }
  };

  let frame = 0;
  let done = false;
  let begun = false;
  const start = performance.now() + delay;
  // How much of the way the corner still has to go, how fast that changes, and where it is pulled to
  let far = 1;
  let speed = 0;
  let goal = hold ? 1 : 0;
  let held = hold;
  let last = start;

  const draw = () => {
    leaf.style.setProperty('--peel-leaf', lifted(1 - far));
    // The corner's path: across to the far side, rising a little on the way. Never quite
    // flat at either end: a fold needs a line to fold on
    const across = Math.min(Math.max(2 * far - 1, -0.999999), 0.99997);
    const turn = Math.acos(across);
    const corner = [W * across, H - W * 0.085 * Math.sin(turn) ** 2];
    const dx = W - corner[0];
    const dy = H - corner[1];
    const length = Math.hypot(dx, dy);
    const n = [dx / length, dy / length];
    const m = [(W + corner[0]) / 2, (H + corner[1]) / 2];
    // Mirroring in the fold line
    const a11 = 1 - 2 * n[0] * n[0];
    const a12 = -2 * n[0] * n[1];
    const a22 = 1 - 2 * n[1] * n[1];
    const k = 2 * (m[0] * n[0] + m[1] * n[1]);
    const b = [k * n[0], k * n[1]];

    // Where each face lies on the leaf, and the side of the fold both are kept to
    const laid = forward ? new DOMMatrix() : new DOMMatrix().translate(-W, 0);
    const folded = forward
      ? new DOMMatrix([-a11, -a12, a12, a22, a11 * W + b[0], a12 * W + b[1]])
      : new DOMMatrix([-a11, a12, -a12, a22, -b[0], b[1]]);
    const side = forward ? half(m, [-n[0], -n[1]], reach) : half([-m[0], m[1]], [n[0], -n[1]], reach);
    const back = side.inverse();

    down.style.transform = css(side);
    face(down).style.transform = css(back.multiply(laid));
    over.style.transform = `translateZ(${above}px) ${css(side)}`;
    face(over).style.transform = css(back.multiply(folded));

    const height = Math.sin(turn);
    cast.style.transform = face(over).style.transform;
    cast.style.opacity = height.toFixed(3);
    for (const { ghost, clip, at } of tabs) ghost.style.transform = css(new DOMMatrix(face(clip).style.transform).translate(at[0], at[1]));
    const strip = forward ? half([W - m[0], m[1]], [-n[0], n[1]], reach) : half(m, n, reach);
    shade.style.transform = css(strip.scale((W * (0.1 + 0.3 * height)) / 100, 1));
    shade.style.opacity = Math.min(1, height * 1.6).toFixed(3);
  };

  const end = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    page.remove();
    cast.remove();
    for (const { ghost } of tabs) ghost.remove();
    for (const clip of clips) {
      clip.removeAttribute('style');
      for (const key of ['width', 'height', 'transform']) face(clip).style.removeProperty(key);
    }
    // Back to the hinge, already turned: with no transition, or it would swing there
    leaf.style.transition = 'none';
    delete leaf.dataset.peel;
    delete leaf.dataset.hold;
    leaf.style.removeProperty('--peel-leaf');
    void leaf.offsetWidth;
    requestAnimationFrame(() => leaf.style.removeProperty('transition'));
  };

  const tick = (now) => {
    if (now >= start) {
      if (!begun) begin();
      begun = true;
      // The spring, in steps of 4 ms at most (a long frame must not throw it)
      let time = Math.min(now - last, 64) / 1000;
      last = now;
      const stiff = held ? HELD : STIFF * quick;
      while (time > 0) {
        const step = Math.min(time, 0.004);
        speed += (-stiff * stiff * (far - goal) - 2 * stiff * speed) * step;
        far = Math.min(1, Math.max(0, far + speed * step));
        time -= step;
      }
      draw();
    }
    if (held || Math.abs(far - goal) > 0.0006) frame = requestAnimationFrame(tick);
    else end();
  };
  if (!delay) tick(start);
  else frame = requestAnimationFrame(tick);
  return {
    end,
    to: (where) => {
      goal = Math.min(1, Math.max(0, where));
    },
    release: (over) => {
      held = false;
      goal = over ? 0 : 1;
    },
    far: () => far,
    speed: () => speed,
  };
}
