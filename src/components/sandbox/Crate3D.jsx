import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

/*
 * Folding mini-crates built from code, with things kept inside. Each wall is an
 * extruded shape with the herringbone slots and hand holes cut out as real holes; a
 * thick lipped rim overhangs the walls, a raised frame surrounds the slot panel, and
 * mouldings run along the base band. Clean matte plastic (high roughness, grain bump).
 * CrateRender lights and photographs them into the sandbox's crate image.
 */

// Crate size in scene units: width (x), depth (z), height (y), wall thickness
const W = 4;
const D = 2.6;
const H = 1.9;
const T = 0.07;
const DIP = 0.22; // how far the long sides dip in the middle
const RIM = 0.11; // rim height
const LIP_OUT = 0.06; // rim overhang outside the wall
const LIP_IN = 0.03; // ...and inside
const SLOT = { w: 0.09, h: 0.32, skew: 0.22, pitch: 0.2, perHalf: 7 };
const BEVEL = {
  bevelEnabled: true,
  bevelThickness: 0.012,
  bevelSize: 0.012,
  bevelSegments: 2,
};

/** Resolve any CSS colour (incl. oklch) to sRGB hex via a 1px canvas */
function cssToHex(css) {
  const ctx = document
    .createElement('canvas')
    .getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/* ---------------------------------------------------------------- geometry */

/** Top edge of a long side, left to right: high corners, dipped middle */
const LONG_TOP = [
  [0, H],
  [0.55, H],
  [0.8, H - DIP],
  [W - 0.8, H - DIP],
  [W - 0.55, H],
  [W, H],
];

function slotPath(x, y, leanRight) {
  const { w, h, skew } = SLOT;
  const p = new THREE.Path();
  if (leanRight) {
    p.moveTo(x, y);
    p.lineTo(x + skew, y + h);
    p.lineTo(x + skew + w, y + h);
    p.lineTo(x + w, y);
  } else {
    p.moveTo(x + skew, y);
    p.lineTo(x, y + h);
    p.lineTo(x + w, y + h);
    p.lineTo(x + skew + w, y);
  }
  p.closePath();
  return p;
}

function roundedRect(target, x, y, w, h, r) {
  target.moveTo(x + r, y);
  target.lineTo(x + w - r, y);
  target.quadraticCurveTo(x + w, y, x + w, y + r);
  target.lineTo(x + w, y + h - r);
  target.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  target.lineTo(x + r, y + h);
  target.quadraticCurveTo(x, y + h, x, y + h - r);
  target.lineTo(x, y + r);
  target.quadraticCurveTo(x, y, x + r, y);
  return target;
}

/** Long side: dipped top edge, two rows of chevron slots, solid base band */
function longWall() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(W, 0);
  [...LONG_TOP].reverse().forEach(([x, y]) => s.lineTo(x, y));
  s.closePath();
  const half = SLOT.perHalf * SLOT.pitch;
  [1.1, 0.72].forEach((y, row) => {
    for (let i = 0; i < SLOT.perHalf; i++) {
      s.holes.push(
        slotPath(W / 2 - 0.16 - half + i * SLOT.pitch, y, row === 0)
      );
      s.holes.push(slotPath(W / 2 + 0.14 + i * SLOT.pitch, y, row === 1));
    }
  });
  return new THREE.ExtrudeGeometry(s, { depth: T, curveSegments: 6, ...BEVEL });
}

/** Short end: hand hole near the top, a row of upright vents */
function endWall() {
  const w = D - 2 * T;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(w, 0);
  s.lineTo(w, H);
  s.lineTo(0, H);
  s.closePath();
  s.holes.push(
    roundedRect(new THREE.Path(), w / 2 - 0.42, H - 0.52, 0.84, 0.26, 0.12)
  );
  for (let i = 0; i < 5; i++)
    s.holes.push(
      roundedRect(new THREE.Path(), 0.38 + i * 0.4, 0.78, 0.1, 0.5, 0.045)
    );
  return new THREE.ExtrudeGeometry(s, { depth: T, curveSegments: 8, ...BEVEL });
}

/** The thick rim along a long side's top edge, following the dip */
function longRim() {
  const s = new THREE.Shape();
  LONG_TOP.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  [...LONG_TOP].reverse().forEach(([x, y]) => s.lineTo(x, y - RIM));
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: T + LIP_OUT + LIP_IN,
    curveSegments: 4,
    ...BEVEL,
  });
}

/** Raised frame around the slot panel on the outside of a long side */
function slotFrame() {
  const x0 = 0.24;
  const y0 = 0.66;
  const w = W - 2 * x0;
  const h = 0.84;
  const s = roundedRect(new THREE.Shape(), x0, y0, w, h, 0.05);
  s.holes.push(
    roundedRect(
      new THREE.Path(),
      x0 + 0.05,
      y0 + 0.045,
      w - 0.1,
      h - 0.09,
      0.03
    )
  );
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.022,
    curveSegments: 6,
    ...BEVEL,
    bevelThickness: 0.006,
    bevelSize: 0.006,
  });
}

// Built once, shared by every crate
let shared = null;
function geometry() {
  if (!shared) {
    shared = {
      long: longWall(),
      end: endWall(),
      rim: longRim(),
      frame: slotFrame(),
    };
  }
  return shared;
}

/* ---------------------------------------------------------------- textures */

/** Fine noise used as a bump map: the grain that makes the plastic read as matte */
let grain = null;
function grainTexture() {
  if (grain) return grain;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 110 + Math.random() * 40;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grain = new THREE.CanvasTexture(canvas);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(3, 3);
  return grain;
}

/* ---------------------------------------------------------------- contents */

// Inside the walls and under the top corners, so contents never change a crate's
// outline (the pre-rendered crates all share one framing) or poke through a crate
// stacked on top. Floor top sits at y = T.
const FLOOR = T;

/** A matte box: papers, folders, books, tapes */
function Block({ size, position, rotation = [0, 0, 0], color, roughness = 0.9 }) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  );
}

/** Something standing upright on the floor, leaning a little: y is its height */
const standing = (x, z, [w, h, d], lean = 0, turn = 0) => ({
  size: [w, h, d],
  position: [x, FLOOR + (h / 2) * Math.cos(lean), z],
  rotation: [0, turn, lean],
});

/** Gear: boxed kit standing on the floor, a case on top, and a coiled cable */
function Gear() {
  return (
    <group>
      <Block color="#f1ede4" {...standing(-0.9, -0.2, [1.1, 0.95, 0.9])} />
      <Block color="#2b2b2b" {...standing(-0.85, -0.2, [0.9, 0.5, 0.75])} position={[-0.85, FLOOR + 0.95 + 0.25, -0.2]} rotation={[0, 0.2, 0]} />
      <Block color="#d8d3c8" {...standing(0.5, -0.35, [1.2, 1.45, 0.8], 0, -0.15)} />
      <mesh position={[1.2, FLOOR + 0.1, 0.45]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.38, 0.06, 12, 40]} />
        <meshStandardMaterial color="#1f1f1f" roughness={0.6} />
      </mesh>
    </group>
  );
}

// Which crate holds what (keys are the pre-rendered crate ids: the ones the site shows)
const CONTENTS = { web3: Gear };

function Contents({ id }) {
  const Kept = CONTENTS[id];
  return Kept ? <Kept /> : null;
}

/* ---------------------------------------------------------------- scene */

export function Crate({ id, colour }) {
  const geo = geometry();

  const plastic = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: cssToHex(colour),
        roughness: 0.88,
        metalness: 0,
        bumpMap: grainTexture(),
        bumpScale: 0.35,
      }),
    [colour]
  );
  const inside = useMemo(() => {
    const m = plastic.clone();
    m.color.multiplyScalar(0.82);
    return m;
  }, [plastic]);

  const ribs = Array.from({ length: 8 }, (_, i) => -W / 2 + 0.3 + i * 0.49);
  const P = (props) => (
    <mesh material={plastic} castShadow receiveShadow {...props} />
  );

  return (
    <group>
      {/* Long walls (front, back) and their thick rims */}
      <P geometry={geo.long} position={[-W / 2, 0, D / 2 - T]} />
      <P geometry={geo.long} position={[-W / 2, 0, -D / 2]} />
      <P geometry={geo.rim} position={[-W / 2, 0, D / 2 - T - LIP_IN]} />
      <P geometry={geo.rim} position={[-W / 2, 0, -D / 2 - LIP_OUT]} />

      {/* Raised frames around the slot panels */}
      <P geometry={geo.frame} position={[-W / 2, 0, D / 2]} />
      <P
        geometry={geo.frame}
        position={[W / 2, 0, -D / 2]}
        rotation={[0, Math.PI, 0]}
      />

      {/* Short ends between the long walls, with straight rims */}
      <P
        geometry={geo.end}
        rotation={[0, Math.PI / 2, 0]}
        position={[-W / 2, 0, D / 2 - T]}
      />
      <P
        geometry={geo.end}
        rotation={[0, Math.PI / 2, 0]}
        position={[W / 2 - T, 0, D / 2 - T]}
      />
      {[-1, 1].map((sx) => (
        <RoundedBox
          key={sx}
          args={[T + LIP_OUT + LIP_IN, RIM, D + 2 * LIP_OUT]}
          radius={0.014}
          smoothness={2}
          material={plastic}
          castShadow
          receiveShadow
          position={[
            sx * (W / 2 - T / 2 + (LIP_OUT - LIP_IN) / 2),
            H - RIM / 2,
            0,
          ]}
        />
      ))}

      {/* Floor, a shade darker where less light reaches */}
      <mesh material={inside} position={[0, T / 2, 0]} receiveShadow>
        <boxGeometry args={[W - 2 * T, T, D - 2 * T]} />
      </mesh>

      {/* Corner posts */}
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => (
        <RoundedBox
          key={`${sx}${sz}`}
          args={[0.14, H - RIM, 0.14]}
          radius={0.02}
          smoothness={2}
          material={plastic}
          castShadow
          receiveShadow
          position={[sx * (W / 2 - 0.05), (H - RIM) / 2, sz * (D / 2 - 0.05)]}
        />
      ))}

      {/* Base-band mouldings on both long sides: ledge, foot, upright ribs, boss */}
      {[1, -1].map((side) => (
        <group key={side} position={[0, 0, side * (D / 2 + 0.012)]}>
          <RoundedBox
            args={[W - 0.1, 0.05, 0.035]}
            radius={0.01}
            smoothness={2}
            material={plastic}
            castShadow
            position={[0, 0.62, 0]}
          />
          <RoundedBox
            args={[W - 0.06, 0.08, 0.04]}
            radius={0.012}
            smoothness={2}
            material={plastic}
            castShadow
            position={[0, 0.04, 0]}
          />
          {ribs.map((x) => (
            <RoundedBox
              key={x}
              args={[0.04, 0.42, 0.022]}
              radius={0.008}
              smoothness={2}
              material={plastic}
              position={[x, 0.34, 0]}
            />
          ))}
          <mesh
            material={plastic}
            position={[0, 1.07, side * 0.01]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.07, 0.075, 0.03, 24]} />
          </mesh>
        </group>
      ))}

      {/* What's kept in it, seen through the slots and over the dip */}
      <Contents id={id} />
    </group>
  );
}
