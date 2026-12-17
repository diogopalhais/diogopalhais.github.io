import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Environment, Lightformer, OrthographicCamera } from '@react-three/drei';
import { EffectComposer, N8AO } from '@react-three/postprocessing';
import { Crate } from './Crate3D.jsx';

/*
 * Renders one crate at a time on a transparent background, from the same angle
 * as the crates drawn on the web page: front-on, turned a little so the left end
 * (and its hand hole) shows, and from slightly above so you see over the dip.
 * Each crate is rendered with its contents, so none of them look empty.
 * scripts/render-crates.mjs drives this page and saves each crate as a WebP.
 */

const RENDER = { width: 1200, height: 630 };
const AZIMUTH = -0.3; // radians: camera swung left of the front
const ELEVATION = 0.15; // radians: camera raised just above the rim
const DISTANCE = 30;

const MARGIN = 0.015; // fraction of the frame left empty around the crate

/** Aims the camera, then zooms and centres so the whole crate just fits the frame */
function Rig() {
  const { camera, scene, size } = useThree();
  const fitted = useRef(false);
  useEffect(() => {
    camera.position.set(
      Math.sin(AZIMUTH) * Math.cos(ELEVATION) * DISTANCE,
      Math.sin(ELEVATION) * DISTANCE,
      Math.cos(AZIMUTH) * Math.cos(ELEVATION) * DISTANCE
    );
    camera.lookAt(0, 0, 0);
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    fitted.current = false;
  }, [camera]);

  useFrame(() => {
    if (fitted.current) return;
    const box = new THREE.Box3().setFromObject(scene);
    if (box.isEmpty()) return;
    // Crate corners in camera space (orthographic, so this is a flat projection)
    camera.updateMatrixWorld();
    const inv = camera.matrixWorldInverse;
    const xs = [];
    const ys = [];
    for (const x of [box.min.x, box.max.x])
      for (const y of [box.min.y, box.max.y])
        for (const z of [box.min.z, box.max.z]) {
          const p = new THREE.Vector3(x, y, z).applyMatrix4(inv);
          xs.push(p.x);
          ys.push(p.y);
        }
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    camera.translateX((Math.max(...xs) + Math.min(...xs)) / 2);
    camera.translateY((Math.max(...ys) + Math.min(...ys)) / 2);
    camera.zoom = Math.min(size.width / (w * (1 + 2 * MARGIN)), size.height / (h * (1 + 2 * MARGIN)));
    camera.updateProjectionMatrix();
    fitted.current = true;
  });
  return null;
}

/** Exposes a tiny API for the render script: pick a crate, then grab the frame */
function Api({ crates, setIndex }) {
  const { gl } = useThree();
  useEffect(() => {
    window.__crateRender = {
      ids: crates.map((c) => c.id),
      async render(id) {
        setIndex(crates.findIndex((c) => c.id === id));
        // Let React swap the material, then give AO and shadows a few frames to settle
        for (let i = 0; i < 12; i++) await new Promise((r) => requestAnimationFrame(r));
        return gl.domElement.toDataURL('image/webp', 0.92);
      },
    };
  }, [crates, gl, setIndex]);
  return null;
}

export default function CrateRender({ crates }) {
  const [index, setIndex] = useState(0);
  const crate = crates[index];

  return (
    <div style={{ width: RENDER.width, height: RENDER.height }}>
      <Canvas
        shadows="soft"
        flat
        dpr={1}
        gl={{ antialias: false, alpha: true, preserveDrawingBuffer: true }}
        style={{ width: RENDER.width, height: RENDER.height }}
      >
        <OrthographicCamera makeDefault near={0.1} far={100} />
        <Rig />
        {/* Lit for the homepage's night sky: violet from the sky above, the pink of the
            clouds from below, a cool moonlight as the key (casting the shadows), and the
            clouds' pink and coral rising onto the lower faces and edges */}
        <hemisphereLight args={['#9a92d6', '#ff8cc0', 0.3]} />
        <directionalLight
          position={[3.5, 9, 5.5]}
          color="#ebe9ff"
          intensity={2.5}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-radius={6}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
        />
        <directionalLight position={[-5, 3, -2]} color="#a99cff" intensity={0.25} />
        <directionalLight position={[-1, -6, 2]} color="#ff62b6" intensity={0.5} />
        <directionalLight position={[2, -6, 1.5]} color="#ff6b3d" intensity={0.25} />
        <Environment resolution={256} environmentIntensity={0.75}>
          <Lightformer intensity={1} color="#c4c0ec" position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
          <Lightformer intensity={0.5} color="#a49be0" position={[-5, 2, 2]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
          <Lightformer intensity={0.35} color="#a49be0" position={[5, 2, -2]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} />
          <Lightformer intensity={0.6} color="#ff62b6" position={[0, -5, 1]} rotation-x={-Math.PI / 2} scale={[10, 6, 1]} />
        </Environment>

        {/* The crate, clean plastic, with what it holds */}
        <Crate key={crate.id} id={crate.id} colour={crate.colour} />

        <EffectComposer multisampling={8}>
          <N8AO aoRadius={0.5} distanceFalloff={0.5} intensity={1.8} quality="ultra" />
        </EffectComposer>
        <Api crates={crates} setIndex={setIndex} />
      </Canvas>
    </div>
  );
}
