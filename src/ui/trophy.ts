// The winner's trophy on the results sheet: the Blender model (public/models/trophy.glb, built
// by scripts/blender/build_models.py) when the build has one, else a cup made here. It's drawn
// once into a picture by a small renderer of its own, so nothing in the race's pipeline changes,
// and the picture is kept for the session.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { assetUrl } from '../core/assets';

let pending: Promise<HTMLCanvasElement | null> | null = null;

/** A gold cup with swept wings for handles, on a two-tier base of green marble. */
function drawnTrophy(): THREE.Group {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xf0bd55, metalness: 1, roughness: 0.2 });
  const marble = new THREE.MeshStandardMaterial({ color: 0x0f3328, metalness: 0, roughness: 0.22 });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, y = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y;
    g.add(m);
    return m;
  };
  add(new THREE.BoxGeometry(0.6, 0.15, 0.6), marble, 0.075);
  add(new THREE.BoxGeometry(0.44, 0.12, 0.44), marble, 0.21);
  add(new THREE.BoxGeometry(0.3, 0.065, 0.012), gold, 0.075).position.z = 0.305;
  // stem, bowl and lip in one turned profile, up the outside and back down the inside
  const prof = [
    [0.001, 0.27], [0.15, 0.27], [0.15, 0.29], [0.06, 0.33], [0.045, 0.36], [0.04, 0.48],
    [0.06, 0.52], [0.05, 0.55], [0.12, 0.6], [0.2, 0.68], [0.25, 0.8], [0.27, 0.93],
    [0.29, 0.96], [0.275, 0.97], [0.255, 0.94], [0.235, 0.82], [0.18, 0.71], [0.001, 0.66],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  add(new THREE.LatheGeometry(prof, 48), gold);
  // the wings, swept out and up from the bowl, feathered along the trailing edge
  const wing = (s: number) => {
    const w = new THREE.Shape();
    const p = (x: number, y: number) => [x * s, y] as const;
    w.moveTo(...p(0, -0.07));
    w.quadraticCurveTo(...p(0.17, -0.06), ...p(0.29, 0.17));
    w.lineTo(...p(0.24, 0.15)); w.lineTo(...p(0.23, 0.1));
    w.lineTo(...p(0.18, 0.09)); w.lineTo(...p(0.17, 0.05));
    w.lineTo(...p(0.11, 0.05)); w.lineTo(...p(0.1, 0.02));
    w.lineTo(...p(0, 0.03));
    w.closePath();
    const geo = new THREE.ExtrudeGeometry(w, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2 });
    geo.translate(s * 0.235, 0.78, -0.011);
    add(geo, gold);
  };
  wing(1);
  wing(-1);
  return g;
}

async function modelTrophy(): Promise<THREE.Object3D | null> {
  const url = assetUrl('models', 'trophy');
  if (!url) return null;
  try {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    return (await new GLTFLoader().loadAsync(url)).scene;
  } catch (err) {
    console.warn("Driftwing GP: the trophy model didn't load, so the drawn one is used.", err);
    return null;
  }
}

/** Draw the model at a three-quarter angle into a size × size picture with a clear background. */
function picture(model: THREE.Object3D, size: number): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  scene.environment = env.texture;
  const key = new THREE.DirectionalLight(0xfff0d8, 2.4);
  key.position.set(1.5, 3, 2.5);
  const rim = new THREE.DirectionalLight(0x9fd8ff, 1.2);
  rim.position.set(-2, 1.5, -2);
  scene.add(key, rim);

  // stand it on the floor, a metre tall, centred
  const box = new THREE.Box3().setFromObject(model);
  const dims = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  const k = 1 / Math.max(dims.y, dims.x * 0.9, dims.z * 0.9, 1e-3);
  const holder = new THREE.Group();
  model.position.set(-mid.x, -box.min.y, -mid.z);
  holder.add(model);
  holder.scale.setScalar(k);
  holder.rotation.y = -0.45;
  scene.add(holder);
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
  cam.position.set(0, 0.95, 2.35);
  cam.lookAt(0, 0.5, 0);
  renderer.render(scene, cam);

  const out = document.createElement('canvas');
  out.width = out.height = size;
  out.getContext('2d')?.drawImage(canvas, 0, 0);
  // the picture is all that's kept: free the renderer and its context now
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry.dispose();
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
      mat.dispose();
    }
  });
  env.dispose();
  pmrem.dispose();
  room.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  return out;
}

/** The trophy picture (made the first time it's asked for), or null if it can't be drawn. */
export function trophyPicture(size = 320): Promise<HTMLCanvasElement | null> {
  pending ??= modelTrophy().then((m) => picture(m ?? drawnTrophy(), size), () => null);
  return pending;
}
