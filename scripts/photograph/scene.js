/**
 * The photo itself, rendered in the browser by scripts/photograph/photograph.mjs.
 *
 * A 14-inch MacBook Pro, or a 6.7-inch iPhone Pro Max lying face up, on a desk, built to
 * their published sizes (device-frames geometry, in metres), the screen showing the page or
 * screenshot, lit and
 * reflected by a real room (a Poly Haven HDRI, also the backdrop), shot through a
 * physical camera: depth of field from the lens's circle of confusion, not a blur filter.
 *
 * Passes: the room alone (blurred as the lens would blur a wall 3 m away) → the device
 * with depth (each pixel blurred by its own circle of confusion) → composite → finish
 * (exposure, a tone curve that keeps the page's tones linear, a toe, warmth, vignette,
 * fringing at the edges, grain).
 *
 * window.__photoConfig comes from the driver; window.__photo reports back.
 */
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

const cfg = window.__photoConfig;
const W = cfg.width;
const H = cfg.height;
const MM = 0.001;

// ---------- The laptop, in mm: the 14-inch MacBook Pro (device-frames, k = 312.6 / 1552 mm
// per point) unless the shot gives another (cfg.laptop: a lid with no notch has its camera
// in the top bezel) ----------
const SPEC = cfg.laptop ?? {
  lid: { w: 312.6, h: 207.1, depth: 4.5, rTop: 4.83, rBottom: 1.21 },
  edge: 0.81,
  bezel: { side: 3.22, top: 3.22, bottom: 4.43 },
  screen: { w: 304.5, h: 197.8, rTop: 2.42 },
  notch: { w: 39.5, h: 6.45, r: 2.01, camera: 0.7 },
  base: { w: 312.6, d: 221.2, t: 11, r: 12 },
  trackpad: { w: 135, d: 82 },
};
const mm = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v * MM]));
const LID = mm(SPEC.lid);
const EDGE = SPEC.edge * MM;
const BEZEL = mm(SPEC.bezel);
const SCREEN = mm(SPEC.screen);
const NOTCH = SPEC.notch ? mm(SPEC.notch) : null;
const screenBottom = EDGE + BEZEL.bottom;

/** A rectangle with its own radius at the top corners and at the bottom ones */
function roundedRect(x0, y0, x1, y1, rTop, rBottom) {
  const s = new THREE.Shape();
  s.moveTo(x0 + rBottom, y0);
  s.lineTo(x1 - rBottom, y0);
  if (rBottom > 0) s.absarc(x1 - rBottom, y0 + rBottom, rBottom, -Math.PI / 2, 0, false);
  s.lineTo(x1, y1 - rTop);
  if (rTop > 0) s.absarc(x1 - rTop, y1 - rTop, rTop, 0, Math.PI / 2, false);
  s.lineTo(x0 + rTop, y1);
  if (rTop > 0) s.absarc(x0 + rTop, y1 - rTop, rTop, Math.PI / 2, Math.PI, false);
  s.lineTo(x0, y0 + rBottom);
  if (rBottom > 0) s.absarc(x0 + rBottom, y0 + rBottom, rBottom, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** Flat geometry for a shape, its UVs spread over the given rectangle (0…1) */
function flat(shape, x0, y0, w, h, segments = 24) {
  const g = new THREE.ShapeGeometry(shape, segments);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - x0) / w, (pos.getY(i) - y0) / h);
  return g;
}

async function loadTexture(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

async function main() {
  const canvas = document.querySelector('canvas');
  canvas.width = W;
  canvas.height = H;
  // With a transparent background the canvas keeps its alpha (premultiplied, as WebGL draws it)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, alpha: Boolean(cfg.transparent) });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

  // ---------- The light: a real room (an HDRI), or the studio ----------
  // The plain set borrows the studio's lights, with no cabinet: the phone alone over a dithered gradient
  const plain = cfg.set === 'plain';
  const studio = cfg.set === 'studio' || plain ? await import('./studio.js') : null;
  let hdr = null;
  let env;
  let glassEnv;
  let roomTurn = new THREE.Euler();
  if (studio) {
    env = studio.studioEnvironment(renderer, cfg.studio);
    glassEnv = studio.studioEnvironment(renderer, cfg.studio, cfg.studio.glassDim);
    renderer.shadowMap.enabled = !plain;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  } else {
    // ---------- The room ----------
    hdr = await new HDRLoader().loadAsync(cfg.hdri);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(renderer);
    env = pmrem.fromEquirectangular(hdr).texture;
    roomTurn = new THREE.Euler(0, THREE.MathUtils.degToRad(cfg.roomTurn), 0);

    // The glass (screen and bezel) reflects a copy of the room with its sun and windows
    // capped: a real screen shows the room faintly, not a blinding window across the text
    const capped = hdr.clone();
    {
      const src = hdr.image.data;
      const out = new Uint16Array(src.length);
      const cap = THREE.DataUtils.toHalfFloat(cfg.reflectionCap);
      const capValue = cfg.reflectionCap;
      for (let i = 0; i < src.length; i++) {
        out[i] = (i & 3) === 3 || THREE.DataUtils.fromHalfFloat(src[i]) <= capValue ? src[i] : cap;
      }
      capped.image = { data: out, width: hdr.image.width, height: hdr.image.height };
      capped.needsUpdate = true;
    }
    glassEnv = pmrem.fromEquirectangular(capped).texture;
  }

  // ---------- The screen's picture: composed by the page (desktop, menu bar, Safari, capture) ----------
  const screenImage = await loadTexture(cfg.screenTexture);
  const screenTex = new THREE.Texture(screenImage);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  screenTex.generateMipmaps = true;
  screenTex.minFilter = THREE.LinearMipmapLinearFilter;
  screenTex.needsUpdate = true;

  // The screen: it emits; the room only shows faintly on its glass, rising at grazing angles
  const screenMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: screenTex,
    emissiveIntensity: cfg.screenBrightness,
    roughness: 0.16,
    specularIntensity: 1,
    envMap: glassEnv,
    envMapRotation: roomTurn,
    envMapIntensity: cfg.glare,
  });

  // ---------- The laptop: the lid, hinged along y = 0, front face at z = 0, leaning back by the tilt ----------
  function buildLaptop() {
    const lid = new THREE.Group();
    const x0 = -LID.w / 2;
    const x1 = LID.w / 2;

    const aluminium = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(cfg.laptopColour ?? '#c9cbce'), metalness: 1, roughness: 0.34 });
    const bevel = 0.45 * MM;
    const shell = new THREE.Mesh(
      new THREE.ExtrudeGeometry(roundedRect(x0 + bevel, bevel, x1 - bevel, LID.h - bevel, LID.rTop - bevel, Math.max(LID.rBottom - bevel, 0.2 * MM)), {
        depth: LID.depth - 2 * bevel,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 4,
        curveSegments: 24,
      }),
      aluminium
    );
    shell.position.z = -(LID.depth - bevel);
    lid.add(shell);

    // Black glass, inside the metal edge, to the screen
    const glass = new THREE.Mesh(
      flat(roundedRect(x0 + EDGE, EDGE, x1 - EDGE, LID.h - EDGE, LID.rTop - EDGE, Math.max(LID.rBottom - EDGE, 0.1 * MM)), 0, 0, 1, 1),
      new THREE.MeshPhysicalMaterial({ color: 0x030303, roughness: 0.08, clearcoat: 0.6, clearcoatRoughness: 0.06, envMap: glassEnv, envMapRotation: roomTurn, envMapIntensity: cfg.bezelReflection })
    );
    glass.position.z = 0.02 * MM;
    lid.add(glass);

    // The screen: it emits; the room only shows faintly on its glass, rising at grazing angles
    const sx0 = -SCREEN.w / 2;
    const sy0 = screenBottom;
    const screen = new THREE.Mesh(
      flat(roundedRect(sx0, sy0, sx0 + SCREEN.w, sy0 + SCREEN.h, SCREEN.rTop, 0), sx0, sy0, SCREEN.w, SCREEN.h, 32),
      screenMaterial
    );
    screen.position.z = 0.04 * MM;
    lid.add(screen);

    // The notch hangs from the screen's top edge, the camera in it; with no notch, the
    // camera sits in the middle of the top bezel
    const top = sy0 + SCREEN.h;
    if (NOTCH) {
      const notch = new THREE.Mesh(
        flat(roundedRect(-NOTCH.w / 2, top - NOTCH.h, NOTCH.w / 2, top, 0, NOTCH.r), 0, 0, 1, 1),
        new THREE.MeshBasicMaterial({ color: 0x000000 })
      );
      notch.position.z = 0.06 * MM;
      lid.add(notch);
    }
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry((NOTCH ? NOTCH.camera : SPEC.camera * MM) / 2, 24),
      new THREE.MeshPhysicalMaterial({ color: 0x0b0e16, roughness: 0.1, clearcoat: 1 })
    );
    lens.position.set(0, NOTCH ? top - NOTCH.h / 2 : top + BEZEL.top / 2, 0.08 * MM);
    lid.add(lens);

    lid.rotation.x = -THREE.MathUtils.degToRad(cfg.lidTilt);
    lid.updateMatrixWorld(true);

    // ---------- The base, on a desk ----------
    // 312.6 × 221.2 mm, about 11 mm thick; the lid's hinge at its back edge. Its top sits
    // just under the lid's bottom edge (y = 0); it reaches towards the camera (+z)
    const BASE = mm(SPEC.base);
    const zBack = -LID.depth - 1 * MM;
    const zFront = zBack + BASE.d;
    const baseTop = -0.4 * MM;
    const baseBottom = baseTop - BASE.t;
    const laptop = new THREE.Group();
    {
      const b = 1.4 * MM; // the soft rounding of its edges
      const shape = roundedRect(-BASE.w / 2 + b, zBack + b, BASE.w / 2 - b, zFront - b, BASE.r - b, BASE.r - b);
      const g = new THREE.ExtrudeGeometry(shape, { depth: BASE.t - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 24 });
      g.rotateX(Math.PI / 2); // shape y → world z, extruded downwards
      const base = new THREE.Mesh(g, aluminium);
      base.position.y = baseTop - b;
      laptop.add(base);
    }

    // Keyboard: six rows (a half-height function row, then five), about 264 mm wide, from
    // about 9 mm in front of the hinge; black keys, slightly recessed, aluminium between
    {
      const KEY = 16.5 * MM;
      const GAP = 1.8 * MM;
      const WIDTH = 264 * MM;
      const rows = [
        { h: KEY / 2, keys: Array(14).fill(1) },
        { h: KEY, keys: [...Array(13).fill(1), 1.5] },
        { h: KEY, keys: [1.5, ...Array(13).fill(1)] },
        { h: KEY, keys: [1.75, ...Array(11).fill(1), 1.75] },
        { h: KEY, keys: [2.25, ...Array(10).fill(1), 2.25] },
        { h: KEY, keys: [1, 1, 1, 1.25, 5.25, 1.25, 1, 1, 1, 1] },
      ];
      const boxes = [];
      let z = zBack + LID.depth + 9 * MM;
      for (const row of rows) {
        const units = row.keys.reduce((a, b) => a + b, 0);
        const unit = (WIDTH - GAP * (row.keys.length - 1)) / units;
        let x = -WIDTH / 2;
        for (const k of row.keys) {
          boxes.push([x + (k * unit) / 2, z + row.h / 2, k * unit, row.h]);
          x += k * unit + GAP;
        }
        z += row.h + GAP;
      }
      const keys = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 0.6 * MM, 1),
        new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, roughness: 0.55 }),
        boxes.length
      );
      const m = new THREE.Matrix4();
      boxes.forEach(([x, zc, w, d], i) => {
        // Standing a hair proud of the deck (the deck is solid here, with no wells for them)
      m.compose(new THREE.Vector3(x, baseTop + 0.15 * MM, zc), new THREE.Quaternion(), new THREE.Vector3(w - 0.4 * MM, 1, d - 0.4 * MM));
        keys.setMatrixAt(i, m);
      });
      laptop.add(keys);

      // Trackpad: about 135 × 82 mm, 10 mm from the front edge, the same aluminium, a hairline round it
      const pad = mm(SPEC.trackpad);
      const pz1 = zFront - 10 * MM;
      const pz0 = pz1 - pad.d;
      const line = new THREE.Mesh(
        flat(roundedRect(-pad.w / 2 - 0.5 * MM, pz0 - 0.5 * MM, pad.w / 2 + 0.5 * MM, pz1 + 0.5 * MM, 4 * MM, 4 * MM), 0, 0, 1, 1),
        new THREE.MeshBasicMaterial({ color: 0x3a3b3e, side: THREE.DoubleSide })
      );
      const padTop = new THREE.Mesh(
        flat(roundedRect(-pad.w / 2, pz0, pad.w / 2, pz1, 4 * MM, 4 * MM), 0, 0, 1, 1),
        new THREE.MeshPhysicalMaterial({ color: new THREE.Color(cfg.laptopColour ?? '#c9cbce'), metalness: 1, roughness: 0.2, side: THREE.DoubleSide }) // a little glossier than the deck
      );
      for (const [mesh, lift] of [[line, 0.02], [padTop, 0.04]]) {
        mesh.rotation.x = Math.PI / 2;
        // rotation.x = +90° takes the shape's y to world +z (towards the front edge)
        mesh.position.y = baseTop + lift * MM;
        laptop.add(mesh);
      }
    }
    laptop.add(lid);
    return {
      group: laptop,
      onScreen: (u, v) => new THREE.Vector3(sx0 + u * SCREEN.w, sy0 + v * SCREEN.h, 0).applyMatrix4(lid.matrixWorld),
      screenHeight: SCREEN.h,
      extremes: () => [
        ...[[x0, 0], [x1, 0], [x0, LID.h], [x1, LID.h]].map(([x, y]) => new THREE.Vector3(x, y, 0).applyMatrix4(lid.matrixWorld)),
        new THREE.Vector3(-BASE.w / 2, baseTop, zFront),
        new THREE.Vector3(BASE.w / 2, baseTop, zFront),
      ],
      desk: { parent: laptop, y: baseBottom - 0.6 * MM, cx: 0, cz: (zBack + zFront) / 2, w: BASE.w, d: BASE.d },
    };
  }

  // ---------- The iPhone, lying face up on the desk ----------
  // The 6.7-inch Pro Max (device-frames: "iPhone 18 Pro Max"): case 77.98 × 163.43 mm, active
  // display 72.86 × 158.31 mm centred in it, the Dynamic Island 15.68 × 6.07 mm centred 7.91 mm
  // from the top, the corner curve as published. 8.75 mm thick, with rounded edges, buttons
  // standing 0.45 mm off its sides. It rests on its camera plateau, so its top sits a little
  // higher than its foot.
  function buildPhone() {
    const P = { w: 77.98 * MM, h: 163.43 * MM, t: 8.75 * MM };
    const ACTIVE = { w: 72.86 * MM, h: 158.31 * MM };
    // The top-left corner, from the top edge round to the side, in mm from its extreme
    const corner = [[19.43, 0], [13.9, 0.04], [8.46, 0.92], [3.8, 3.8], [0.92, 8.46], [0.04, 13.9], [0, 19.43]].map(([x, y]) => [x * MM, y * MM]);
    const smooth = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(24).map((p) => [p.x, p.y]);
    const rev = [...corner].reverse();
    // The case's outline, centred, y up, counter-clockwise
    const outline = [
      ...smooth(corner.map(([x, y]) => [-P.w / 2 + x, P.h / 2 - y])),
      ...smooth(rev.map(([x, y]) => [-P.w / 2 + x, -P.h / 2 + y])),
      ...smooth(corner.map(([x, y]) => [P.w / 2 - x, -P.h / 2 + y])),
      ...smooth(rev.map(([x, y]) => [P.w / 2 - x, P.h / 2 - y])),
    ];
    /** The outline moved inwards by d (the glass, the screen) */
    const inset = (pts, d) =>
      pts.map(([x, y], i) => {
        const [ax, ay] = pts[(i - 1 + pts.length) % pts.length];
        const [bx, by] = pts[(i + 1) % pts.length];
        const n1 = new THREE.Vector2(-(y - ay), x - ax).normalize();
        const n2 = new THREE.Vector2(-(by - y), bx - x).normalize();
        const n = n1.clone().add(n2).normalize();
        const k = d / Math.max(n.dot(n1), 0.3);
        return [x + n.x * k, y + n.y * k];
      });
    const shapeOf = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));

    const phone = new THREE.Group();
    const frameMaterial = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(cfg.phoneColour), metalness: 0.9, roughness: 0.3 });

    // Body, its edges rounded all round
    const b = 1.8 * MM;
    const body = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shapeOf(inset(outline, b)), { depth: P.t - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 8, curveSegments: 4 }),
      frameMaterial
    );
    body.position.z = -P.t / 2 + b;
    phone.add(body);

    // Black glass over the front, inside a hair of frame
    const front = P.t / 2;
    const glass = new THREE.Mesh(
      new THREE.ShapeGeometry(shapeOf(inset(outline, 0.75 * MM))),
      new THREE.MeshPhysicalMaterial({ color: 0x020202, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, envMap: glassEnv, envMapRotation: roomTurn, envMapIntensity: cfg.bezelReflection })
    );
    glass.position.z = front + 0.02 * MM;
    phone.add(glass);

    // The screen: the active area, inset evenly; the screenshot fitted by height, a sliver
    // cropped off its sides (never stretched)
    const sx0 = -ACTIVE.w / 2;
    const sy0 = -ACTIVE.h / 2;
    screenTex.repeat.set(cfg.screenCrop[1] - cfg.screenCrop[0], 1);
    screenTex.offset.set(cfg.screenCrop[0], 0);
    const screen = new THREE.Mesh(flat(shapeOf(inset(outline, (P.w - ACTIVE.w) / 2)), sx0, sy0, ACTIVE.w, ACTIVE.h), screenMaterial);
    screen.position.z = front + 0.04 * MM;
    phone.add(screen);

    // Dynamic Island
    const island = { w: 15.68 * MM, h: 6.07 * MM, y: P.h / 2 - 7.91 * MM };
    const pill = new THREE.Shape();
    pill.absarc(-island.w / 2 + island.h / 2, island.y, island.h / 2, Math.PI / 2, Math.PI * 1.5, false);
    pill.absarc(island.w / 2 - island.h / 2, island.y, island.h / 2, -Math.PI / 2, Math.PI / 2, false);
    const islandMesh = new THREE.Mesh(new THREE.ShapeGeometry(pill, 24), new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.2, clearcoat: 1, envMap: glassEnv, envMapRotation: roomTurn, envMapIntensity: cfg.bezelReflection }));
    islandMesh.position.z = front + 0.06 * MM;
    phone.add(islandMesh);

    // Buttons: action and volume on the left, the side button on the right
    const buttons = [
      [-1, 34.28, 6.9],
      [-1, 48.43, 11.2],
      [-1, 62.63, 11.2],
      [1, 55.53, 17.7],
    ];
    for (const [side, centre, length] of buttons) {
      const g = new THREE.CapsuleGeometry(1.1 * MM, length * MM - 2.2 * MM, 6, 12);
      const m = new THREE.Mesh(g, frameMaterial);
      m.scale.x = 0.45;
      m.position.set(side * (P.w / 2 - 0.05 * MM), P.h / 2 - centre * MM, 0);
      phone.add(m);
    }

    // Lying on the desk: face up, its top away from the camera, turned on the desk, resting
    // on the camera plateau (top raised a little)
    const lie = new THREE.Group();
    phone.rotation.x = -Math.PI / 2 - THREE.MathUtils.degToRad(0.6);
    phone.position.y = P.t / 2 + 0.3 * MM;
    lie.add(phone);
    lie.rotation.y = THREE.MathUtils.degToRad(cfg.phoneTurn);

    return {
      phone,
      group: lie,
      onScreen: (u, v) => new THREE.Vector3(sx0 + u * ACTIVE.w, sy0 + v * ACTIVE.h, front).applyMatrix4(phone.matrixWorld),
      screenHeight: ACTIVE.h,
      extremes: () => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => new THREE.Vector3((x * P.w) / 2, (y * P.h) / 2, front).applyMatrix4(phone.matrixWorld)),
      desk: { parent: lie, y: 0, cx: 0, cz: 0, w: P.w, d: P.h },
    };
  }

  // ---------- A browser window, alone ----------
  // The Safari window (toolbar and page, composed by screen.js) as one flat pane: rounded
  // corners and the hairline border macOS draws round a window in dark mode. Its size is
  // only a scale for the camera: 30 cm wide
  function buildBrowser() {
    const WIN = { w: 0.3, h: 0.3 * (cfg.window.height / cfg.window.width) };
    const r = WIN.w * (cfg.window.radius / cfg.window.width);
    const line = 0.25 * MM;
    const group = new THREE.Group();
    const border = new THREE.Mesh(
      flat(roundedRect(-WIN.w / 2 - line, -WIN.h / 2 - line, WIN.w / 2 + line, WIN.h / 2 + line, r + line, r + line), 0, 0, 1, 1),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(cfg.window.border) })
    );
    border.position.z = -0.05 * MM;
    const pane = new THREE.Mesh(flat(roundedRect(-WIN.w / 2, -WIN.h / 2, WIN.w / 2, WIN.h / 2, r, r), -WIN.w / 2, -WIN.h / 2, WIN.w, WIN.h, 24), screenMaterial);
    group.add(border, pane);
    const at = (u, v) => new THREE.Vector3(-WIN.w / 2 + u * WIN.w, -WIN.h / 2 + v * WIN.h, 0).applyMatrix4(pane.matrixWorld);
    return {
      group,
      onScreen: at,
      screenHeight: WIN.h,
      extremes: () => [at(0, 0), at(1, 0), at(0, 1), at(1, 1)],
      desk: { parent: group, y: -WIN.h / 2, cx: 0, cz: 0, w: WIN.w, d: 0.01 },
    };
  }

  // ---------- A desktop monitor, on its stand ----------
  // A generic 21.5-inch 16:9 office display, as Windows PCs come with, no maker's and no
  // logo: the picture 476 × 268 mm on an anti-glare panel with a thin black border round it,
  // in a matte black plastic frame, narrow at the top and sides with a chin at the bottom
  // (a small white power light at its right); a deeper housing behind; a tapered satin-metal
  // column with a cable slot, flaring into a thin base on the desk (y = 0) that reaches
  // forward under the screen. Its front face is at z = 0
  function buildMonitor() {
    const S = { w: 476 * MM, h: 267.8 * MM };
    const BORDER = 2 * MM; // the panel's black border round the picture, under its surface
    const B = { side: 6 * MM, top: 6 * MM, bottom: 19 * MM }; // the plastic frame
    const PANEL = { w: S.w + 2 * (BORDER + B.side), h: S.h + 2 * BORDER + B.top + B.bottom, depth: 16 * MM, r: 3 * MM };
    const LIFT = 120 * MM; // the panel's bottom edge above the desk
    // The base: its thickness at the back and at the front edge, and how far that edge bows out
    const BASE = { w: 240 * MM, d: 190 * MM, back: 14 * MM, front: 6 * MM, bow: 22 * MM };
    // The column: its width at the foot (before the rounded edge), front to back, its front face
    const NECK = { w: 60 * MM, d: 30 * MM, z: -PANEL.depth - 52 * MM };
    const group = new THREE.Group();
    // Matte black plastic for the frame and the mount
    const plastic = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(cfg.monitorColour ?? '#1b1c1f'), metalness: 0, roughness: 0.58, clearcoat: 0.12, clearcoatRoughness: 0.55 });
    const solid = (shape, depth, b, material) =>
      new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 24 }), material);

    // The panel: the frame, the housing behind it, the anti-glare panel and the picture
    const panel = new THREE.Group();
    panel.position.y = LIFT;
    const x0 = -PANEL.w / 2;
    const x1 = PANEL.w / 2;
    const bevel = 0.8 * MM;
    const body = solid(roundedRect(x0 + bevel, bevel, x1 - bevel, PANEL.h - bevel, PANEL.r - bevel, PANEL.r - bevel), PANEL.depth, bevel, plastic);
    body.position.z = -(PANEL.depth - bevel);
    panel.add(body);
    const housing = solid(roundedRect(x0 + 40 * MM, 30 * MM, x1 - 40 * MM, PANEL.h - 40 * MM, 30 * MM, 20 * MM), 36 * MM, 6 * MM, plastic);
    housing.position.z = -PANEL.depth - 34 * MM;
    panel.add(housing);
    // The panel's surface, the picture's black border included: matte, barely reflecting
    const px0 = -S.w / 2 - BORDER;
    const py0 = B.bottom;
    const surface = new THREE.Mesh(
      flat(roundedRect(px0, py0, px0 + S.w + 2 * BORDER, py0 + S.h + 2 * BORDER, 0, 0), 0, 0, 1, 1),
      new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.42, envMap: glassEnv, envMapRotation: roomTurn, envMapIntensity: 0.12 })
    );
    surface.position.z = 0.02 * MM;
    panel.add(surface);
    const sx0 = -S.w / 2;
    const sy0 = B.bottom + BORDER;
    const screen = new THREE.Mesh(flat(roundedRect(sx0, sy0, sx0 + S.w, sy0 + S.h, 0, 0), sx0, sy0, S.w, S.h, 32), screenMaterial);
    screen.position.z = 0.04 * MM;
    panel.add(screen);
    // The power light: a small white dot on the chin, at its right
    const led = new THREE.Mesh(new THREE.CircleGeometry(1.4 * MM, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.7) }));
    led.position.set(x1 - 24 * MM, B.bottom / 2, 0.05 * MM);
    panel.add(led);
    group.add(panel);

    // The stand, in dark satin metal: a mount plate on the housing; a column, narrowing as it
    // rises, its sides rounded, a slot through it for the cables; a collar flaring out where
    // it meets the base; a thin base, thickest under the column and tapering to a curved
    // front edge, standing on a dark rubber strip that shows as a shadow line under it
    const metal = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(cfg.standColour ?? '#3a3c41'), metalness: 0.42, roughness: 0.4, clearcoat: 0.25, clearcoatRoughness: 0.35 });
    const rubber = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, roughness: 0.9 });
    // The column faces the camera, away from the room's light: lighter and less metallic, so
    // it reads as the same grey as the base
    const columnMetal = metal.clone();
    columnMetal.color.multiplyScalar(2.2);
    columnMetal.metalness = 0.25;
    columnMetal.roughness = 0.5;
    const hinge = solid(roundedRect(-50 * MM, LIFT + PANEL.h * 0.3, 50 * MM, LIFT + PANEL.h * 0.64, 8 * MM, 8 * MM), 22 * MM, 2 * MM, plastic);
    hinge.position.z = NECK.z - 18 * MM; // from inside the housing to inside the column
    const FOOT = 1.6 * MM; // the rubber strip's height
    const baseT = (z) => THREE.MathUtils.lerp(BASE.back, BASE.front, THREE.MathUtils.clamp((z - (baseZ - BASE.d / 2)) / BASE.d, 0, 1));
    const baseZ = NECK.z + 50 * MM; // the base's centre, forward of the column
    const colZ = NECK.z - NECK.d / 2; // the column's centre, front to back
    const colFoot = FOOT + baseT(colZ); // the base's top under the column
    // The column, seen from the front: wider at its foot, the slot low in it
    const colTop = LIFT + PANEL.h * 0.55;
    const colShape = new THREE.Shape();
    {
      const wb = NECK.w / 2;
      const wt = NECK.w * 0.39;
      const r = 6 * MM;
      colShape.moveTo(-wb + r, colFoot - 2 * MM);
      colShape.lineTo(wb - r, colFoot - 2 * MM);
      colShape.quadraticCurveTo(wb, colFoot - 2 * MM, wb - 0.4 * MM, colFoot + r);
      colShape.lineTo(wt, colTop - r);
      colShape.quadraticCurveTo(wt, colTop, wt - r, colTop);
      colShape.lineTo(-wt + r, colTop);
      colShape.quadraticCurveTo(-wt, colTop, -wt, colTop - r);
      colShape.lineTo(-wb + 0.4 * MM, colFoot + r);
      colShape.quadraticCurveTo(-wb, colFoot - 2 * MM, -wb + r, colFoot - 2 * MM);
      const slot = new THREE.Path();
      // The slot, drawn 5 mm wider all round: the rounded edge takes that back
      const sw = 14 * MM; // half the slot's width
      const sy0 = colFoot + 18 * MM;
      const sy1 = colFoot + 68 * MM;
      slot.absarc(0, sy0 + sw, sw, Math.PI, 0, false);
      slot.lineTo(sw, sy1 - sw);
      slot.absarc(0, sy1 - sw, sw, 0, Math.PI, false);
      slot.lineTo(-sw, sy0 + sw);
      colShape.holes.push(slot);
    }
    const column = new THREE.Mesh(
      new THREE.ExtrudeGeometry(colShape, { depth: NECK.d - 10 * MM, bevelEnabled: true, bevelThickness: 5 * MM, bevelSize: 5 * MM, bevelSegments: 10, curveSegments: 32 }),
      columnMetal
    );
    column.position.z = colZ - (NECK.d - 10 * MM) / 2;
    // The collar: an oval flaring from the column's foot to the base
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 1, 64), columnMetal);
    collar.scale.set(NECK.w + 16 * MM, 7 * MM, NECK.d + 14 * MM);
    collar.position.set(0, colFoot + 3 * MM, colZ);
    // The base: narrower at the back, its front edge bowed forward, thinning towards the front
    const baseShape = new THREE.Shape();
    {
      const w = BASE.w / 2;
      const zb = baseZ - BASE.d / 2; // back
      const zf = baseZ + BASE.d / 2 - BASE.bow; // the front corners
      const wb = w * 0.78; // narrower at the back
      const rb = 24 * MM;
      const rf = 30 * MM;
      // In the shape, y is world z (the geometry is turned below)
      baseShape.moveTo(-wb + rb, zb);
      baseShape.lineTo(wb - rb, zb);
      baseShape.quadraticCurveTo(wb, zb, wb + (w - wb) * 0.15, zb + rb);
      baseShape.lineTo(w, zf - rf);
      baseShape.quadraticCurveTo(w, zf, w - rf, zf + rf * 0.25);
      baseShape.quadraticCurveTo(0, zf + BASE.bow * 2 - rf * 0.25, -w + rf, zf + rf * 0.25);
      baseShape.quadraticCurveTo(-w, zf, -w, zf - rf);
      baseShape.lineTo(-wb - (w - wb) * 0.15, zb + rb);
      baseShape.quadraticCurveTo(-wb, zb, -wb + rb, zb);
    }
    const slab = (shape, t, b) => {
      const g = new THREE.ExtrudeGeometry(shape, { depth: t - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 6, curveSegments: 32 });
      g.rotateX(Math.PI / 2); // shape y → world z, extruded downwards
      g.computeBoundingBox();
      g.translate(0, -g.boundingBox.min.y, 0); // its bottom at y = 0
      return g;
    };
    const baseGeometry = slab(baseShape, BASE.back, 2.4 * MM);
    {
      // Taper: every point's height scaled to the thickness at its depth
      const p = baseGeometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) / BASE.back) * baseT(p.getZ(i)));
      baseGeometry.computeVertexNormals();
    }
    const base = new THREE.Mesh(baseGeometry, metal);
    base.position.y = FOOT;
    // The rubber strip: the base's outline drawn in, under it
    const strip = new THREE.Mesh(slab(baseShape, FOOT + 0.4 * MM, 0.2 * MM), rubber);
    strip.scale.set(0.94, 1, 0.94);
    strip.position.z = baseZ * 0.06;
    group.add(hinge, column, collar, base, strip);

    const at = (u, v) => new THREE.Vector3(sx0 + u * S.w, sy0 + v * S.h, 0).applyMatrix4(panel.matrixWorld);
    const world = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(group.matrixWorld);
    return {
      group,
      onScreen: at,
      screenHeight: S.h,
      extremes: () => [
        world(x0, LIFT, 0), world(x1, LIFT, 0), world(x0, LIFT + PANEL.h, 0), world(x1, LIFT + PANEL.h, 0),
        world(-BASE.w / 2, 0, baseZ + BASE.d / 2), world(BASE.w / 2, 0, baseZ + BASE.d / 2),
      ],
      desk: { parent: group, y: 0, cx: 0, cz: baseZ, w: BASE.w, d: BASE.d },
    };
  }

  const device = cfg.device === 'iphone' ? buildPhone() : cfg.device === 'browser' ? buildBrowser() : cfg.device === 'monitor' ? buildMonitor() : buildLaptop();

  // The ground: in the studio, the cabinet (the phone on its slats, casting real shadows);
  // in the room, the desk
  let set = null;
  if (plain && device.phone) {
    // Upright, facing the camera, turned a little so its frame shows
    device.phone.position.set(0, 0, 0);
    device.phone.rotation.set(...cfg.plainPose.map((d) => THREE.MathUtils.degToRad(d)));
    device.group.rotation.set(0, 0, 0);
  } else if (plain) {
    // The laptop (open, turned about its hinge's centre) or the browser window, turned
    device.group.rotation.set(...cfg.plainPose.map((d) => THREE.MathUtils.degToRad(d)));
  } else if (studio) {
    set = studio.buildCabinet(cfg.studio);
    device.group.position.set(cfg.studio.phoneAt[0], set.top, cfg.studio.phoneAt[1]);
    device.group.traverse((m) => {
      if (m.isMesh) m.castShadow = m.receiveShadow = true;
    });
    set.group.add(studio.keyLight(cfg.studio));
  } else {
    // The desk: scanned oak veneer (Poly Haven, CC0) at its real size, fading out with
    // distance so it never shows an edge against the room
    const texLoader = new THREE.TextureLoader();
    const [diff, rough, normal] = await Promise.all([cfg.desk.diffuse, cfg.desk.roughness, cfg.desk.normal].map((u) => texLoader.loadAsync(u)));
    const DESK = 3.2; // metres across
    for (const t of [diff, rough, normal]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(DESK / cfg.desk.size, DESK / cfg.desk.size);
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    }
    diff.colorSpace = THREE.SRGBColorSpace;
    const fade = document.createElement('canvas');
    fade.width = fade.height = 512;
    {
      const c = fade.getContext('2d');
      const g = c.createRadialGradient(256, 256, 0, 256, 256, 256);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.4, '#fff');
      g.addColorStop(0.75, '#000');
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 512);
    }
    const desk = new THREE.Mesh(
      new THREE.PlaneGeometry(DESK, DESK),
      new THREE.MeshPhysicalMaterial({
        map: diff,
        roughnessMap: rough,
        normalMap: normal,
        roughness: 1,
        alphaMap: new THREE.CanvasTexture(fade),
        transparent: true,
      })
    );
    desk.rotation.x = -Math.PI / 2;
    desk.rotation.z = THREE.MathUtils.degToRad(cfg.desk.turn);
    desk.position.set(device.desk.cx, device.desk.y, device.desk.cz);
    device.desk.parent.add(desk);

    // A soft contact shadow under the device (the room's light alone casts none): the
    // footprint, blurred a little past its edges, darkest where it touches
    const SPREAD = 1.12;
    const shade = document.createElement('canvas');
    shade.width = 512;
    shade.height = Math.round((512 * device.desk.d) / device.desk.w);
    {
      const c = shade.getContext('2d');
      const m = (512 * (SPREAD - 1)) / 2 / SPREAD; // the footprint's margin in the canvas
      const my = (shade.height * (SPREAD - 1)) / 2 / SPREAD;
      const r = Math.min(512, shade.height) * 0.08;
      c.filter = `blur(${Math.round(m * 0.55)}px)`;
      c.fillStyle = '#fff';
      c.beginPath();
      c.roundRect(m * 0.9, my * 0.9, 512 - 1.8 * m, shade.height - 1.8 * my, r);
      c.fill();
    }
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(device.desk.w * SPREAD, device.desk.d * SPREAD),
      new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: new THREE.CanvasTexture(shade), transparent: true, opacity: cfg.shadow ?? 0.7, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(device.desk.cx, device.desk.y + 0.2 * MM, device.desk.cz);
    device.desk.parent.add(shadow);
  }

  const fgScene = new THREE.Scene();
  fgScene.environment = env;
  fgScene.environmentRotation.copy(roomTurn);
  fgScene.add(device.group);
  if (set) fgScene.add(set.group);
  device.group.updateMatrixWorld(true);

  const bgScene = new THREE.Scene();
  bgScene.background = hdr;
  bgScene.backgroundRotation.copy(roomTurn);
  bgScene.backgroundIntensity = cfg.roomIntensity;
  fgScene.environmentIntensity = cfg.roomIntensity;

  // ---------- The camera ----------
  // A point on the screen, from its UV (0…1, v from the bottom), in the world
  const onScreen = device.onScreen;
  const aim = onScreen(cfg.aim[0], cfg.aim[1]);
  const focus = onScreen(cfg.focus[0], cfg.focus[1]);
  const distance = cfg.distanceH * device.screenHeight;
  const camera = new THREE.PerspectiveCamera(cfg.fov, W / H, 0.02, 50);
  // A laptop: yaw round the screen, pitched level with the lid (perpendicular to its
  // vertical axis, so its edges stay parallel). A phone on the desk: an orbit round it,
  // its azimuth and its elevation above the desk
  const yaw = THREE.MathUtils.degToRad(cfg.orbit ? cfg.orbit.azimuth : cfg.yaw);
  const pitch = cfg.orbit
    ? THREE.MathUtils.degToRad(cfg.orbit.elevation)
    : (cfg.pitch ?? Math.atan(Math.tan(THREE.MathUtils.degToRad(cfg.lidTilt)) * Math.cos(yaw)));
  camera.position.copy(aim).add(new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(distance));
  camera.lookAt(aim);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();

  // ---------- Optics ----------
  // 35 mm equivalent: 24 mm tall frame; focal length from the vertical field of view
  const f = 12 * MM / Math.tan(THREE.MathUtils.degToRad(cfg.fov / 2));
  const N = cfg.aperture;
  const S1 = focus.clone().applyMatrix4(camera.matrixWorldInverse).z * -1; // along the axis
  const cocScale = (f * f) / (N * (S1 - f)) / (24 * MM) * H; // × |S2 − S1| / S2 = diameter in px
  const roomCoc = cocScale * Math.abs(cfg.roomDistance - S1) / cfg.roomDistance;

  // ---------- Targets ----------
  const half = { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace };
  const bgRT = new THREE.WebGLRenderTarget(W, H, half);
  const fgRT = new THREE.WebGLRenderTarget(W, H, { ...half, samples: cfg.msaa, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType) });
  const q = cfg.roomDownsample;
  const qa = new THREE.WebGLRenderTarget(Math.round(W / q), Math.round(H / q), half);
  const qb = new THREE.WebGLRenderTarget(Math.round(W / q), Math.round(H / q), half);
  const dofRT = new THREE.WebGLRenderTarget(W, H, half);
  const compRT = new THREE.WebGLRenderTarget(W, H, half);

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const vert = /* glsl */ `out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const pass = (fragmentShader, uniforms, target) => {
    quad.material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    renderer.setRenderTarget(target);
    renderer.render(quadScene, quadCam);
    quad.material.dispose();
  };

  // 1. The room, then blurred as the lens blurs a wall at roomDistance (a Gaussian with
  //    sigma ≈ a quarter of the circle's diameter, at reduced size)
  if (studio) {
    pass(studio.backdropShader, { centre: { value: new THREE.Vector2(...cfg.studio.backdropCentre) }, top: { value: cfg.studio.backdropTop }, base: { value: 0.0015 } }, bgRT);
  } else {
    renderer.setRenderTarget(bgRT);
    renderer.render(bgScene, camera);
  }
  pass(`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px;
    void main() { vec4 c = vec4(0.0); for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) c += texture(t, vUv + (vec2(x, y) - 1.5) * px); o = c / 16.0; }`,
    { t: { value: bgRT.texture }, px: { value: new THREE.Vector2(1 / W, 1 / H) } }, qa);
  const sigma = Math.max(roomCoc / 4 / q, 0.5);
  const gauss = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 dir; uniform float sigma;
    void main() { float r = ceil(sigma * 3.0); vec4 c = vec4(0.0); float w = 0.0;
      for (float i = -96.0; i <= 96.0; i += 1.0) { if (abs(i) > r) continue; float k = exp(-0.5 * i * i / (sigma * sigma)); c += texture(t, vUv + dir * i) * k; w += k; }
      o = c / w; }`;
  pass(gauss, { t: { value: qa.texture }, dir: { value: new THREE.Vector2(1 / qa.width, 0) }, sigma: { value: sigma } }, qb);
  pass(gauss, { t: { value: qb.texture }, dir: { value: new THREE.Vector2(0, 1 / qa.height) }, sigma: { value: sigma } }, qa);

  // 2. The device, with depth, on a clear ground
  renderer.setRenderTarget(fgRT);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(fgScene, camera);

  // Its depth of field: each pixel gathers its own circle of confusion
  // The largest circle anywhere on the device: at its corners, nearest and farthest
  const lidCorners = device.extremes();
  const maxCoc = Math.min(
    cfg.maxCoc ?? 64,
    Math.max(...lidCorners.map((p) => { const d = -p.clone().applyMatrix4(camera.matrixWorldInverse).z; return (cocScale * Math.abs(d - S1)) / d; })) + 2
  );
  pass(`precision highp float; in vec2 vUv; out vec4 o;
    uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 px; uniform float near; uniform float far;
    uniform float cocScale; uniform float S1; uniform float maxR;
    float radius(vec2 uv, float a) {
      if (a <= 0.0) return 0.0;
      float z = texture(tDepth, uv).x;
      float d = (near * far) / ((far - near) * z - far) * -1.0;
      return 0.5 * cocScale * abs(d - S1) / d;
    }
    float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    void main() {
      vec4 c0 = texture(tColor, vUv);
      float r0 = min(radius(vUv, c0.a), maxR);
      if (r0 < 0.5) { o = c0; return; }
      // Samples fill this pixel's own circle evenly (a Vogel spiral, turned at random per
      // pixel so what's left of the pattern becomes fine noise); a sample counts only if
      // its own circle reaches back here, so sharp things never smear into blurred ones
      vec4 sum = c0; float wsum = 1.0;
      const int N = 72; const float GOLDEN = 2.39996323;
      float turn = hash(gl_FragCoord.xy) * 6.2831853;
      for (int i = 1; i < N; i++) {
        float fi = float(i);
        float dist = r0 * sqrt((fi + 0.5) / float(N));
        float a = fi * GOLDEN + turn;
        vec2 uv = vUv + vec2(cos(a), sin(a)) * dist * px;
        vec4 c = texture(tColor, uv);
        float r = radius(uv, c.a);
        if (r >= dist || c.a <= 0.0) { sum += c; wsum += 1.0; }
      }
      o = sum / wsum;
    }`,
    {
      tColor: { value: fgRT.texture },
      tDepth: { value: fgRT.depthTexture },
      px: { value: new THREE.Vector2(1 / W, 1 / H) },
      near: { value: camera.near },
      far: { value: camera.far },
      cocScale: { value: cocScale },
      S1: { value: S1 },
      maxR: { value: maxCoc / 2 },
    },
    dofRT
  );

  // 3. Composite: the device over the blurred room
  pass(`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D fg; uniform sampler2D bg;
    void main() { vec4 f = texture(fg, vUv); vec3 b = texture(bg, vUv).rgb; o = vec4(f.rgb + b * (1.0 - f.a), 1.0); }`,
    { fg: { value: dofRT.texture }, bg: { value: qa.texture } }, compRT);

  if (plain) {
    // The phone's shadow on the background: its outline, blurred, offset away from the light
    pass(`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px;
      void main() { vec4 c = vec4(0.0); for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) c += texture(t, vUv + (vec2(x, y) - 1.5) * px); o = c / 16.0; }`,
      { t: { value: dofRT.texture }, px: { value: new THREE.Vector2(1 / W, 1 / H) } }, qa);
    const soft = cfg.plainBackground.shadowSoftness / q;
    pass(gauss, { t: { value: qa.texture }, dir: { value: new THREE.Vector2(1 / qa.width, 0) }, sigma: { value: soft } }, qb);
    pass(gauss, { t: { value: qb.texture }, dir: { value: new THREE.Vector2(0, 1 / qa.height) }, sigma: { value: soft } }, qa);

    // 4. Finish, plain: a gradient glowing up from the bottom, dithered in visible cells
    //    (an 8 × 8 Bayer matrix between a few steps of the gradient), the shadow dithered with
    //    it; the phone over it, finished like the photos, clean
    const bg = cfg.plainBackground;
    if (bg.style) {
      // A drawn background (backdrops.js), its colours and settings passed as uniforms
      const { backdrops } = await import('./backdrops.js');
      const srgb = (hex) => new THREE.Color(hex).convertLinearToSRGB();
      const uniforms = {
        fg: { value: dofRT.texture },
        shade: { value: qa.texture },
        shadowOffset: { value: new THREE.Vector2(...bg.shadowOffset) },
        shadowStrength: { value: bg.shadowStrength },
        exposure: { value: cfg.exposure },
        knee: { value: 0.8 },
        toe: { value: cfg.toe },
        cell: { value: (bg.cell * W) / 1000 },
        seed: { value: bg.seed },
        grainAmount: { value: bg.grain },
        transparent: { value: cfg.transparent ? 1 : 0 },
      };
      for (const [key, value] of Object.entries(bg.colours)) uniforms[key] = { value: srgb(value) };
      pass(`precision highp float; in vec2 vUv; out vec4 o;
        uniform sampler2D fg; uniform sampler2D shade; uniform vec2 shadowOffset; uniform float shadowStrength;
        uniform float exposure; uniform float knee; uniform float toe; uniform float transparent;
        ${backdrops[bg.style]}
        float curve(float x) { return x <= knee ? x : knee + (1.0 - knee) * (1.0 - exp(-(x - knee) / (1.0 - knee))); }
        float srgb(float x) { return x <= 0.0031308 ? 12.92 * x : 1.055 * pow(x, 1.0 / 2.4) - 0.055; }
        void main() {
          vec4 f = texture(fg, vUv);
          float sh = shadowStrength * texture(shade, vUv + shadowOffset).a;
          vec3 back = backdrop(vUv, gl_FragCoord.xy, sh);
          vec3 col = f.a > 0.0 ? f.rgb / f.a : vec3(0.0);
          col *= exposure;
          col = vec3(curve(col.r), curve(col.g), curve(col.b));
          col *= 1.0 - toe * pow(1.0 - clamp(col, 0.0, 1.0), vec3(4.0));
          vec3 phone = vec3(srgb(col.r), srgb(col.g), srgb(col.b));
          // Transparent: no background, the device over its shadow, the shadow as black at its
          // strength (so whatever the photo is laid on darkens under the device); premultiplied
          o = transparent > 0.5 ? vec4(phone * f.a, f.a + sh * (1.0 - f.a)) : vec4(mix(back, phone, f.a), 1.0);
        }`, uniforms, null);
    } else {
    pass(`precision highp float; in vec2 vUv; out vec4 o;
      uniform sampler2D fg; uniform sampler2D shade; uniform float aspect;
      uniform vec3 glow; uniform vec3 deep; uniform vec2 centre; uniform float reach; uniform float steps; uniform float cell;
      uniform vec2 shadowOffset; uniform float shadowStrength; uniform float exposure; uniform float knee; uniform float toe;
      float curve(float x) { return x <= knee ? x : knee + (1.0 - knee) * (1.0 - exp(-(x - knee) / (1.0 - knee))); }
      float srgb(float x) { return x <= 0.0031308 ? 12.92 * x : 1.055 * pow(x, 1.0 / 2.4) - 0.055; }
      const int M[64] = int[64](0,32,8,40,2,34,10,42, 48,16,56,24,50,18,58,26, 12,44,4,36,14,46,6,38, 60,28,52,20,62,30,54,22,
                                 3,35,11,43,1,33,9,41, 51,19,59,27,49,17,57,25, 15,47,7,39,13,45,5,37, 63,31,55,23,61,29,53,21);
      float bayer(vec2 p) { ivec2 i = ivec2(mod(p, 8.0)); return (float(M[i.y * 8 + i.x]) + 0.5) / 64.0; }
      void main() {
        vec4 f = texture(fg, vUv);
        vec2 c = (vUv - centre) * vec2(aspect, 1.0);
        float t = pow(clamp(1.0 - length(c) / reach, 0.0, 1.0), 1.5);
        t *= 1.0 - shadowStrength * texture(shade, vUv + shadowOffset).a;
        float q = floor(t * steps + bayer(floor(gl_FragCoord.xy / cell))) / steps;
        vec3 back = mix(deep, glow, q);
        vec3 col = f.a > 0.0 ? f.rgb / f.a : vec3(0.0);
        col *= exposure;
        col = vec3(curve(col.r), curve(col.g), curve(col.b));
        col *= 1.0 - toe * pow(1.0 - clamp(col, 0.0, 1.0), vec3(4.0));
        vec3 phone = vec3(srgb(col.r), srgb(col.g), srgb(col.b));
        o = vec4(mix(back, phone, f.a), 1.0);
      }`,
      {
        fg: { value: dofRT.texture },
        shade: { value: qa.texture },
        aspect: { value: W / H },
        glow: { value: new THREE.Color(bg.glow).convertLinearToSRGB() },
        deep: { value: new THREE.Color(bg.deep).convertLinearToSRGB() },
        centre: { value: new THREE.Vector2(...bg.centre) },
        reach: { value: bg.reach },
        steps: { value: bg.steps },
        cell: { value: (bg.cell * W) / 1000 }, // the same pattern at any size
        shadowOffset: { value: new THREE.Vector2(...bg.shadowOffset) },
        shadowStrength: { value: bg.shadowStrength },
        exposure: { value: cfg.exposure },
        knee: { value: 0.8 },
        toe: { value: cfg.toe },
      },
      null
    );
    }
  } else {
    // 4. Finish: exposure, a curve linear to the knee with a soft shoulder above, a small toe,
    //    warmth, vignette, fringing toward the edges, a hair of black lift, sRGB, grain
    pass(`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float aspect;
      uniform float exposure; uniform float knee; uniform float toe; uniform float warmth; uniform float vignette;
      uniform float fringe; uniform float lift; uniform float grain;
      float curve(float x) { return x <= knee ? x : knee + (1.0 - knee) * (1.0 - exp(-(x - knee) / (1.0 - knee))); }
      float srgb(float x) { return x <= 0.0031308 ? 12.92 * x : 1.055 * pow(x, 1.0 / 2.4) - 0.055; }
      float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
      void main() {
        vec2 c = (vUv - 0.5) * vec2(aspect, 1.0);
        float r = length(c) / length(vec2(aspect, 1.0) * 0.5);
        vec2 shift = normalize((vUv - 0.5) / px + 1e-6) * r * r * fringe * px;
        vec3 col = vec3(texture(t, vUv + shift).r, texture(t, vUv).g, texture(t, vUv - shift).b);
        col *= exposure;
        col *= vec3(1.0 + 0.06 * warmth, 1.0 + 0.01 * warmth, 1.0 - 0.08 * warmth);
        col = vec3(curve(col.r), curve(col.g), curve(col.b));
        col *= 1.0 - toe * pow(1.0 - clamp(col, 0.0, 1.0), vec3(4.0));
        col *= 1.0 - vignette * smoothstep(0.45, 1.15, r);
        col = lift + col * (1.0 - lift);
        vec3 s = vec3(srgb(col.r), srgb(col.g), srgb(col.b));
        float n = hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 17.3) - 1.0;
        s += n * grain * (0.6 + 0.4 * (1.0 - abs(2.0 * dot(s, vec3(0.333)) - 1.0)));
        o = vec4(clamp(s, 0.0, 1.0), 1.0);
      }`,
      {
        t: { value: compRT.texture },
        px: { value: new THREE.Vector2(1 / W, 1 / H) },
        aspect: { value: W / H },
        exposure: { value: cfg.exposure },
        knee: { value: 0.8 },
        toe: { value: cfg.toe },
        warmth: { value: cfg.warmth },
        vignette: { value: cfg.vignette },
        fringe: { value: cfg.fringe },
        lift: { value: cfg.lift },
        grain: { value: cfg.grain },
      },
      null
    );
  }

  // Where the screen and the focus point landed in the frame, for checking
  const project = (p) => {
    const v = p.clone().project(camera);
    return [Math.round((v.x * 0.5 + 0.5) * W), Math.round((1 - (v.y * 0.5 + 0.5)) * H)];
  };
  window.__photo = {
    done: true,
    image: canvas.toDataURL('image/png'),
    report: {
      focalLength: +(f / MM).toFixed(1),
      focusDistance: +S1.toFixed(3),
      cameraDistance: +distance.toFixed(3),
      pitch: +THREE.MathUtils.radToDeg(pitch).toFixed(2),
      roomBlurPx: Math.round(roomCoc),
      maxDeviceBlurPx: +maxCoc.toFixed(1),
      screenCorners: [onScreen(0, 1), onScreen(1, 1), onScreen(1, 0), onScreen(0, 0)].map(project),
      focusAt: project(focus),
    },
  };
}

main().catch((error) => {
  window.__photo = { done: true, error: String(error?.stack ?? error) };
});
