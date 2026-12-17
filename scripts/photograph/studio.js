/**
 * A studio set for the photo (scene.js, with set: 'studio'): a black cabinet whose top is
 * a row of metal slats inside a glossy rim, its right side slatted too, a dim red light
 * inside showing between the slats; lit by one large soft box overhead (and a thin strip
 * for the edges), with real cast shadows, over a near-black backdrop that's lighter at the top.
 * In metres; the cabinet's top surface is at y = 0, its right edge at x = 0, its front at z = 0
 * (the phone is placed on it in the same coordinates).
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** The studio as the reflections see it: black, one big soft box, one thin strip. `dim`
 *  scales the lights, for the glass (a screen reflects the studio faintly) */
export function studioEnvironment(renderer, s, dim = 1) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const panel = (w, h, intensity, position) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(intensity), side: THREE.DoubleSide })
    );
    m.position.set(...position);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  panel(3.2, 1.6, s.key * dim, s.keyAt);
  panel(0.25, 2.4, s.strip * dim, s.stripAt);
  // An optional big overhead light, above and behind: what a flat metal surface (a laptop's
  // deck) reflects back to the camera, so it reads as metal, not black
  if (s.top) panel(4, 3, s.top * dim, s.topAt);
  // A faint floor bounce, so undersides aren't pure black
  panel(6, 6, s.bounce, [0, -3, 0]);
  return new THREE.PMREMGenerator(renderer).fromScene(scene, 0.02).texture;
}

/** The light that casts the shadows: from the soft box, soft-edged */
export function keyLight(s) {
  const light = new THREE.DirectionalLight(0xffffff, s.keyLight);
  light.position.set(...s.keyAt);
  light.castShadow = true;
  light.shadow.mapSize.set(4096, 4096);
  light.shadow.radius = 6;
  light.shadow.bias = -0.0002;
  light.shadow.normalBias = 0.002;
  Object.assign(light.shadow.camera, { left: -0.5, right: 0.5, top: 0.5, bottom: -0.5, near: 0.5, far: 8 });
  return light;
}

/** The cabinet */
export function buildCabinet(s) {
  const W = 0.9; // left to right
  const D = 0.44; // front to back
  const HEIGHT = 0.7;
  const RIM = 0.034; // the solid border round the top
  const PITCH = 0.03; // slat spacing
  const SLAT = { d: 0.009, h: 0.016 }; // nearly round rods
  const group = new THREE.Group();

  const metal = new THREE.MeshPhysicalMaterial({ color: 0x2a2a2c, metalness: 1, roughness: 0.15 });
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0a, metalness: 0.3, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 });
  const box = (w, h, d, r, material, x, y, z) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  // The rim: back, front, left and right, flush with the slats' tops
  box(W, 0.03, RIM, 0.004, lacquer, -W / 2, -0.015, -D + RIM / 2);
  box(W, 0.03, RIM, 0.004, lacquer, -W / 2, -0.015, -RIM / 2);
  box(RIM, 0.03, D, 0.004, lacquer, -W + RIM / 2, -0.015, -D / 2);
  box(RIM, 0.03, D, 0.006, lacquer, -RIM / 2, -0.015, -D / 2);

  // The slats, left to right between the rim's sides, stepping front to back
  for (let z = -D + RIM + PITCH / 2; z < -RIM; z += PITCH) {
    box(W - 2 * RIM, SLAT.h, SLAT.d, 0.0044, metal, -W / 2, -SLAT.h / 2, z);
  }

  // Inside: a dim red light, strongest towards the right, seen between the slats
  const glow = document.createElement('canvas');
  glow.width = 512;
  glow.height = 256;
  {
    const c = glow.getContext('2d');
    const g = c.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, '#000000');
    g.addColorStop(0.7, '#050000');
    g.addColorStop(1, '#2a0303');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 256);
  }
  const inside = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 2 * RIM, D - 2 * RIM),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glow), color: new THREE.Color(1, 1, 1).multiplyScalar(s.glow) })
  );
  inside.material.map.colorSpace = THREE.SRGBColorSpace;
  inside.rotation.x = -Math.PI / 2;
  inside.position.set(-W / 2, -0.09, -D / 2);
  group.add(inside);

  // The right side: vertical slats over the same red light, under a glossy band
  box(0.012, 0.05, D, 0.005, lacquer, -0.006, -0.055, -D / 2);
  for (let z = -D + 0.02; z < -0.01; z += PITCH) {
    box(0.01, HEIGHT - 0.1, 0.009, 0.003, metal, -0.005, -0.08 - (HEIGHT - 0.1) / 2, z);
  }
  const sideGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(D, HEIGHT - 0.1),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glow), color: new THREE.Color(1, 1, 1).multiplyScalar(s.glow) })
  );
  sideGlow.rotation.y = Math.PI / 2;
  sideGlow.position.set(-0.04, -0.08 - (HEIGHT - 0.1) / 2, -D / 2);
  group.add(sideGlow);

  // The cabinet's front and its other faces, closed
  const front = box(W, HEIGHT, 0.012, 0.004, lacquer, -W / 2, -HEIGHT / 2, -0.006);
  front.castShadow = false;

  return { group, top: 0 };
}

/** The backdrop: near black, lighter towards the top, as a sweep lit from above */
export const backdropShader = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; uniform vec2 centre; uniform float top; uniform float base;
  void main() {
    float d = length((vUv - centre) * vec2(1.0, 1.35));
    float k = pow(smoothstep(1.25, 0.0, d), 2.2);
    o = vec4(vec3(mix(base, top, k)), 1.0);
  }`;
