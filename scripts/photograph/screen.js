/**
 * The picture on the laptop's screen, at the panel's pixels (3024 × 1964, 2× its 1512 × 982
 * points): a dark desktop under a macOS menu bar with no background (light text, since the
 * desktop is dark), a Safari window filling the rest, its toolbar tinted to the page (in
 * dark mode with light ink, `dark`), and
 * the page as captured. The menu bar and toolbar are drawn here, an approximation of the
 * real ones: only system items, the domain actually captured.
 *
 * window.__screenConfig comes from the driver; window.__screen reports back.
 */
const cfg = window.__screenConfig;
const S = 2; // pixels per point
const W = 1512;
// The whole screen, or (`windowOnly`) just the Safari window: its toolbar and the page
const H = cfg.windowOnly ? 52 + 893 : 982;
const MENU = 37;
const TOOLBAR = 52;
const NOTCH_W = 196; // points: 39.5 mm at 0.2014 mm per point

const canvas = document.createElement('canvas');
canvas.width = W * S;
canvas.height = H * S;
const ctx = canvas.getContext('2d');
ctx.scale(S, S);

const font = (size, weight = 400) => `${weight} ${size}px -apple-system, system-ui, sans-serif`;

/** The Apple menu glyph, drawn as a shape (the font character only exists on Apple systems) */
function apple(x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0.5, 0.3);
  ctx.bezierCurveTo(0.62, 0.21, 0.95, 0.2, 0.93, 0.55);
  ctx.bezierCurveTo(0.92, 0.8, 0.78, 1.0, 0.66, 0.98);
  ctx.bezierCurveTo(0.58, 0.97, 0.55, 0.93, 0.5, 0.93);
  ctx.bezierCurveTo(0.45, 0.93, 0.42, 0.97, 0.34, 0.98);
  ctx.bezierCurveTo(0.22, 1.0, 0.06, 0.8, 0.06, 0.55);
  ctx.bezierCurveTo(0.06, 0.2, 0.38, 0.21, 0.5, 0.3);
  ctx.fill();
  // The bite
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(1.02, 0.5, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  // The leaf
  ctx.beginPath();
  ctx.ellipse(0.6, 0.1, 0.13, 0.07, -Math.PI / 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stroke(color, width = 1.4) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

async function main() {
  const page = new Image();
  page.src = cfg.capture;
  await page.decode();
  await document.fonts.ready;

  if (!cfg.windowOnly) {
    // ---------- Desktop: dark, quiet, behind the menu bar ----------
    const desk = ctx.createLinearGradient(0, 0, W, H);
    desk.addColorStop(0, '#1b2029');
    desk.addColorStop(1, '#2a303b');
    ctx.fillStyle = desk;
    ctx.fillRect(0, 0, W, H);

    // ---------- Menu bar: no background, light text over the dark desktop ----------
    const ink = 'rgba(255,255,255,0.92)';
    const mid = MENU / 2;
    apple(18, mid - 8, 15, ink);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    ctx.font = font(13, 700);
    let x = 46;
    ctx.fillText('Safari', x, mid + 0.5);
    x += ctx.measureText('Safari').width + 20;
    ctx.font = font(13, 400);
    for (const item of ['File', 'Edit', 'View', 'History', 'Bookmarks', 'Window', 'Help']) {
      ctx.fillText(item, x, mid + 0.5);
      x += ctx.measureText(item).width + 20;
    }
    if (x > W / 2 - NOTCH_W / 2) throw new Error('menu runs under the notch');

    // Right: battery, Wi-Fi, Spotlight, Control Centre, then the date and time
    ctx.textAlign = 'right';
    ctx.font = font(13, 400);
    const clock = cfg.clock;
    let r = W - 14;
    ctx.fillText(clock, r, mid + 0.5);
    r -= ctx.measureText(clock).width + 20;
    ctx.textAlign = 'left';
    // Control Centre: two toggles
    stroke(ink, 1.3);
    roundRect(r - 16, mid - 6, 16, 5, 2.5); ctx.stroke();
    roundRect(r - 16, mid + 1, 16, 5, 2.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(r - 12.5, mid - 3.5, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r - 3.5, mid + 3.5, 1.6, 0, Math.PI * 2); ctx.fill();
    r -= 36;
    // Spotlight
    ctx.beginPath(); ctx.arc(r - 9, mid - 1.5, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r - 5.3, mid + 2.2); ctx.lineTo(r - 1.5, mid + 6); ctx.stroke();
    r -= 34;
    // Wi-Fi
    stroke(ink, 1.6);
    for (const [rad, a] of [[11, 0.9], [7.2, 0.9], [3.6, 0.9]]) {
      ctx.beginPath();
      ctx.arc(r - 9, mid + 6, rad, Math.PI * (1.5 - a / 3), Math.PI * (1.5 + a / 3));
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(r - 9, mid + 5.6, 1.3, 0, Math.PI * 2); ctx.fill();
    r -= 40;
    // Battery
    stroke('rgba(255,255,255,0.55)', 1.1);
    roundRect(r - 25, mid - 5.5, 22, 11, 3); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    roundRect(r - 2, mid - 2, 1.6, 4, 0.8); ctx.fill();
    ctx.fillStyle = ink;
    roundRect(r - 23, mid - 3.5, 13, 7, 1.6); ctx.fill();
  }

  // Where the window starts: under the menu bar, or at the top when it's the window alone
  const TOP = cfg.windowOnly ? 0 : MENU;
  // ---------- Safari, filling the rest: rounded top corners, toolbar tinted to the page ----------
  const tint = cfg.toolbar;
  ctx.save();
  roundRect(0, TOP, W, H - TOP, cfg.windowOnly ? 12 : [10, 10, 0, 0]);
  ctx.clip();
  ctx.fillStyle = tint;
  ctx.fillRect(0, TOP, W, TOOLBAR);
  ctx.fillStyle = cfg.dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, TOP + TOOLBAR - 0.5, W, 0.5);
  ctx.drawImage(page, 0, TOP + TOOLBAR, W, (page.height / page.width) * W);
  ctx.restore();

  const ty = TOP + TOOLBAR / 2;
  // Window buttons
  for (const [i, c] of ['#ff5f57', '#febc2e', '#28c840'].entries()) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(22 + i * 20, ty, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 0.5; ctx.stroke();
  }
  // Safari's ink: dark on a light page, light on a dark one
  const grey = cfg.dark ? '#a1a1a6' : '#6e6e73';
  const faint = cfg.dark ? '#5a5a5f' : '#b8b8bd';
  // Sidebar
  stroke(grey, 1.4);
  roundRect(96, ty - 7.5, 20, 15, 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(103, ty - 7.5); ctx.lineTo(103, ty + 7.5); ctx.stroke();
  // Back, forward (nothing to go forward to)
  ctx.beginPath(); ctx.moveTo(146, ty - 6.5); ctx.lineTo(140, ty); ctx.lineTo(146, ty + 6.5); ctx.stroke();
  stroke(faint, 1.4);
  ctx.beginPath(); ctx.moveTo(170, ty - 6.5); ctx.lineTo(176, ty); ctx.lineTo(170, ty + 6.5); ctx.stroke();

  // The address, with no field behind it: privacy shield, page menu, lock and domain,
  // translate, reload
  ctx.font = font(13, 500);
  const domain = cfg.domain;
  const dw = ctx.measureText(domain).width;
  const cx = W / 2;
  const startX = cx - dw / 2;
  ctx.fillStyle = cfg.dark ? '#f5f5f7' : '#1d1d1f';
  ctx.fillText(domain, startX, ty + 0.5);
  // Lock
  stroke(grey, 1.3);
  ctx.fillStyle = grey;
  roundRect(startX - 17, ty - 1.5, 9, 7, 1.5); ctx.fill();
  ctx.beginPath(); ctx.arc(startX - 12.5, ty - 2, 3, Math.PI, 0); ctx.stroke();
  // Page menu
  stroke(grey, 1.3);
  roundRect(startX - 46, ty - 6.5, 15, 13, 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(startX - 42.5, ty - 1.5); ctx.lineTo(startX - 34.5, ty - 1.5); ctx.moveTo(startX - 42.5, ty + 2); ctx.lineTo(startX - 36.5, ty + 2); ctx.stroke();
  // Privacy shield
  ctx.beginPath();
  ctx.moveTo(startX - 66, ty - 7);
  ctx.quadraticCurveTo(startX - 61, ty - 5, startX - 57, ty - 6.5);
  ctx.lineTo(startX - 57, ty);
  ctx.quadraticCurveTo(startX - 57.5, ty + 5, startX - 61.5, ty + 7);
  ctx.quadraticCurveTo(startX - 65.5, ty + 5, startX - 66, ty);
  ctx.closePath();
  ctx.stroke();
  // Translate
  const ex = startX + dw + 14;
  roundRect(ex, ty - 6.5, 13, 13, 2.5); ctx.stroke();
  ctx.font = font(8.5, 600);
  ctx.fillStyle = grey;
  ctx.textAlign = 'center';
  ctx.fillText('A', ex + 6.5, ty + 0.5);
  ctx.textAlign = 'left';
  // Reload
  ctx.beginPath(); ctx.arc(ex + 34, ty, 6, Math.PI * 0.35, Math.PI * 1.85); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ex + 37.5, ty - 7.5); ctx.lineTo(ex + 39.3, ty - 4.6); ctx.lineTo(ex + 36, ty - 3.4); ctx.stroke();

  // Right: share, new tab, tab overview
  const rx = W - 24;
  // Tab overview: a square behind a square
  roundRect(rx - 9, ty - 9.5, 13, 13, 3); ctx.stroke();
  ctx.fillStyle = tint;
  roundRect(rx - 13, ty - 6.5, 13, 13, 3); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rx - 48, ty - 7); ctx.lineTo(rx - 48, ty + 7); ctx.moveTo(rx - 55, ty); ctx.lineTo(rx - 41, ty); ctx.stroke();
  // Share: a box open at the top, an arrow up out of it
  ctx.beginPath(); ctx.moveTo(rx - 84, ty - 2); ctx.lineTo(rx - 87, ty - 2); ctx.lineTo(rx - 87, ty + 8); ctx.lineTo(rx - 73, ty + 8); ctx.lineTo(rx - 73, ty - 2); ctx.lineTo(rx - 76, ty - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rx - 80, ty + 3); ctx.lineTo(rx - 80, ty - 9); ctx.moveTo(rx - 83.5, ty - 5.5); ctx.lineTo(rx - 80, ty - 9); ctx.lineTo(rx - 76.5, ty - 5.5); ctx.stroke();

  window.__screen = { done: true, image: canvas.toDataURL('image/png') };
}

main().catch((error) => {
  window.__screen = { done: true, error: String(error?.stack ?? error) };
});
