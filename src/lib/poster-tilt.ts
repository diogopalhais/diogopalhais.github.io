/**
 * Makes a poster's layers follow the cursor (poster.css does the moving): the pointer's
 * place over `area`, from -1 to 1 on each axis, goes onto the poster as --mx and --my at
 * most once a frame, with --lift at 1 while it's there; all go back to 0 when it leaves.
 * The CSS transitions ease every step. Mouse and pen only (a touch has nothing to hover),
 * and never with reduced motion.
 * Returns a function that undoes it.
 */
export function attachPosterTilt(area: HTMLElement, poster: HTMLElement): () => void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  let frame = 0;
  let x = 0;
  let y = 0;
  let lift = 0;

  const paint = () => {
    frame = 0;
    poster.style.setProperty('--mx', x.toFixed(3));
    poster.style.setProperty('--my', y.toFixed(3));
    poster.style.setProperty('--lift', String(lift));
  };

  const move = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    const r = area.getBoundingClientRect();
    if (!r.width || !r.height) return;
    x = Math.max(-1, Math.min(1, ((event.clientX - r.left) / r.width) * 2 - 1));
    y = Math.max(-1, Math.min(1, ((event.clientY - r.top) / r.height) * 2 - 1));
    lift = 1;
    if (!frame) frame = requestAnimationFrame(paint);
  };

  const leave = () => {
    x = 0;
    y = 0;
    lift = 0;
    if (!frame) frame = requestAnimationFrame(paint);
  };

  area.addEventListener('pointermove', move);
  area.addEventListener('pointerleave', leave);
  return () => {
    cancelAnimationFrame(frame);
    area.removeEventListener('pointermove', move);
    area.removeEventListener('pointerleave', leave);
  };
}
