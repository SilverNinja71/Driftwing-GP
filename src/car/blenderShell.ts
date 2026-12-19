// Loads the Blender-sculpted GLB hero models (f1_chassis.glb, turntable.glb) once via GLTFLoader,
// caches the parsed template geometries, and mounts per-car tinted instances onto CarVisual without
// touching the synchronous procedural buildCar() path (so Node tests and instant first frames stay intact).

import * as THREE from 'three';
import { assetUrl, loadAssetIndexes, loadModelScene } from '../core/assets';
import type { CarVisual } from './carModel';
import type { CarSetup } from '../core/save';
import { refreshCarEnv } from '../render/carEnv';
/** world/scenery.ts SCENERY_SHADOW_LAYER: only the sun's shadow camera draws it (kept local, no import cycle). */
export const SHELL_SHADOW_LAYER = 7;

/** The low-poly copy the sun's shadow camera draws in place of the full body (one per GLB, shared). */
const shadowProxyMat = new THREE.MeshBasicMaterial({ name: 'F1_Shadow', side: THREE.DoubleSide });

let chassisPromise: Promise<THREE.Group | null> | null = null;
let turntablePromise: Promise<THREE.Group | null> | null = null;

async function loadGlb(id: string): Promise<THREE.Group | null> {
  if (typeof fetch !== 'function') return null;
  await loadAssetIndexes();
  const url = assetUrl('models', id);
  if (!url) return null;
  try {
    return await loadModelScene(url);
  } catch (err) {
    console.warn(`Driftwing GP: Blender model "${id}" could not load; using procedural mesh.`, err);
    return null;
  }
}

function getChassisTemplate(): Promise<THREE.Group | null> {
  chassisPromise ??= loadGlb('f1_chassis');
  return chassisPromise;
}

export function loadBlenderTurntable(): Promise<THREE.Group | null> {
  turntablePromise ??= loadGlb('turntable').then((scene) => {
    if (!scene) return null;
    scene.name = 'blender-turntable';
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.receiveShadow = true;
      m.castShadow = false;
    });
    return scene;
  });
  return turntablePromise;
}

/** How far (metres) a car is drawn in full before its lighter copy takes over. At this range the full
 *  body's extra detail is under a pixel, and its lettering is a few pixels tall. */
export const SHELL_LOD_DISTANCE = 55;
/** The parts both levels share (small, or the accent stripes that carry the car's colour). */
const LOD_SHARED = new Set(['F1_Visor', 'F1_BrakeLight', 'F1_DecalAccent']);

/** Splits the mounted shell into a near level (the full body) and a far level (the GLB's <part>_LOD
 *  copies plus the shared small parts), swapped by three.js's LOD as the camera moves. */
function splitDistantLevel(clone: THREE.Object3D) {
  const parts = clone.getObjectByName('F1_Paint')?.parent;
  if (!parts) return;
  const near = new THREE.Group(), far = new THREE.Group();
  near.name = 'shell-near';
  far.name = 'shell-far';
  for (const c of [...parts.children]) {
    if (c.name === 'F1_ShadowProxy') continue;
    if (c.name.endsWith('_LOD')) { far.add(c); continue; }
    near.add(c);
    if (LOD_SHARED.has(c.name)) far.add(c.clone());
  }
  const lod = new THREE.LOD();
  lod.name = 'shell-lod';
  lod.addLevel(near, 0);
  lod.addLevel(far, SHELL_LOD_DISTANCE, 0.08);
  parts.add(lod);
}

/** Where the shell's suspension meets its wheels (car frame, before the car's own scale). */
interface ShellWheel { trackF: number; trackR: number; radius: number; widthF: number; widthR: number }

/** Moves and sizes the game's wheels to sit on the shell's uprights: the wheels keep spinning,
 *  steering and riding the suspension as before (CarView poses them from `radius`). */
function fitWheels(vis: CarVisual, fit: ShellWheel, sx: number, sy: number) {
  const def = vis.def;
  const radius = fit.radius * sy;
  const k = radius / def.wheelR;
  for (const w of vis.wheels) {
    const side = w.left ? 1 : -1;
    w.pivot.position.x = side * (w.front ? fit.trackF : fit.trackR) * sx;
    const width = (w.front ? fit.widthF : fit.widthR) * sx;
    w.pivot.scale.set(width / def.tyreW, k, k);
    w.radius = radius;
    w.pivot.position.y = radius;
  }
}

export interface BlenderShellHandle {
  syncSetup(setup: CarSetup): void;
  dispose(): void;
}

function applyFinish(mat: THREE.MeshPhysicalMaterial, setup: CarSetup) {
  mat.color.set(setup.paint);
  const fin = setup.finish;
  // the deep Driftwing colours read as paint, not chrome: less metal, a little more roughness
  mat.metalness = fin === 'matte' ? 0.16 : fin === 'gloss' ? 0.08 : 0.45;
  mat.roughness = fin === 'matte' ? 0.62 : fin === 'gloss' ? 0.2 : 0.3;
  mat.clearcoat = fin === 'matte' ? 0 : 1;
  mat.clearcoatRoughness = fin === 'gloss' ? 0.03 : 0.045;
  mat.iridescence = fin === 'pearl' ? 0.72 : 0;
  mat.iridescenceIOR = 1.6;
}

/**
 * Asynchronously attaches the sculpted Blender F1 chassis GLB to a CarVisual, scaling it to the
 * car's exact wheelbase/width and binding its paint/accent/lights to the live car setup.
 * Keeps the procedural wheels, Driftwings and contact shadow untouched (the nitro flames are
 * drawn for every car at once by BoostFx, at the car's exhausts).
 */
export function attachBlenderF1Shell(vis: CarVisual, initialSetup: CarSetup): BlenderShellHandle {
  let disposed = false;
  let currentSetup = initialSetup;
  let shellGroup: THREE.Group | null = null;
  const ownMaterials: THREE.Material[] = [];
  let paintMat: THREE.MeshPhysicalMaterial | null = null;
  let accentMat: THREE.MeshPhysicalMaterial | null = null;
  let stripeMat: THREE.MeshStandardMaterial | null = null;

  const syncSetup = (setup: CarSetup) => {
    currentSetup = setup;
    if (paintMat) applyFinish(paintMat, setup);
    if (accentMat) accentMat.color.set(setup.accent);
    if (stripeMat) stripeMat.color.set(setup.accent);
  };

  if (vis.def.f1) {
    void getChassisTemplate().then((template) => {
      if (disposed || !template) return;

      // Per-car lightweight PBR materials (geometries stay shared with the cached GLB template)
      paintMat = new THREE.MeshPhysicalMaterial({
        color: currentSetup.paint,
        metalness: 0.62,
        roughness: 0.26,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.0,
      });
      applyFinish(paintMat, currentSetup);

      accentMat = new THREE.MeshPhysicalMaterial({
        color: currentSetup.accent,
        metalness: 0.35,
        roughness: 0.24,
        clearcoat: 0.9,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.3,
      });

      const carbonMat = new THREE.MeshPhysicalMaterial({
        color: 0x101318,
        metalness: 0.24,
        roughness: 0.38,
        clearcoat: 0.6,
        clearcoatRoughness: 0.14,
        envMapIntensity: 0.75,
      });

      const helmetMat = new THREE.MeshPhysicalMaterial({
        color: 0xf1f3f7,
        metalness: 0.2,
        roughness: 0.14,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.35,
      });

      const visorMat = new THREE.MeshPhysicalMaterial({
        color: 0x0b2238,
        metalness: 0.96,
        roughness: 0.06,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        iridescence: 0.8,
        iridescenceIOR: 1.5,
        envMapIntensity: 1.7,
      });

      const chromeMat = new THREE.MeshStandardMaterial({
        color: 0xe6e9ef,
        metalness: 1,
        roughness: 0.12,
        envMapIntensity: 1.4,
      });

      // the livery decals: lettering and logo stay white; the stripes take the car's accent colour
      const decalSrc = (name: string) => {
        let found: THREE.MeshStandardMaterial | null = null;
        template.traverse((o) => {
          const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
          if (m && !Array.isArray(m) && m.name === name) found = m;
        });
        return found as THREE.MeshStandardMaterial | null;
      };
      const decal = (src: THREE.MeshStandardMaterial | null, offset: number) => {
        // the lettering and stripes are seen at a slant from the chase camera: filter them
        // anisotropically, or they blur into the paint (three.js clamps this to the GPU's limit)
        if (src?.map && src.map.anisotropy < 8) { src.map.anisotropy = 8; src.map.needsUpdate = true; }
        const m = new THREE.MeshStandardMaterial({
          map: src?.map ?? null, transparent: true, depthWrite: false, roughness: 0.3, metalness: 0.12,
          polygonOffset: true, polygonOffsetFactor: offset, polygonOffsetUnits: offset, envMapIntensity: 1.2,
        });
        return m;
      };
      const letterMat = decal(decalSrc('F1_DecalWhite'), -2);
      stripeMat = decal(decalSrc('F1_DecalAccent'), -1);
      stripeMat.color.set(currentSetup.accent);
      stripeMat.metalness = 0.35;

      ownMaterials.push(paintMat, accentMat, carbonMat, helmetMat, visorMat, chromeMat, letterMat, stripeMat);

      const matMap: Record<string, THREE.Material> = {
        F1_Paint: paintMat,
        F1_Accent: accentMat,
        F1_Carbon: carbonMat,
        F1_Helmet: helmetMat,
        F1_Visor: visorMat,
        F1_Chrome: chromeMat,
        // Share the car's live headMat / tailMat so dusk headlights and braking rain-light animate automatically
        F1_HeadLight: vis.headMat,
        F1_BrakeLight: vis.tailMat,
        F1_DecalWhite: letterMat,
        F1_DecalAccent: stripeMat,
      };

      const clone = template.clone(true);
      clone.name = 'blender-f1-shell';

      const def = vis.def;
      // Canonical GLB frame: axles at z = +1.50 / -1.50, ground at y = 0. The 2026 body is scaled as one
      // piece to the car's wheelbase, so it keeps its proportions; its wheel track and wheel size ride in
      // the GLB's extras (scripts/models/f1-shell), and the game's own wheels move in to meet them.
      const fit = (template.children[0]?.userData?.wheel ?? template.userData?.wheel) as ShellWheel | undefined;
      const sz = def.length / 4.95;
      const sx = fit ? sz : def.width / 2.04;
      const sy = fit ? sz : THREE.MathUtils.clamp(def.wheelR / 0.35, 0.92, 1.06);
      const uMid = (def.axleF + def.axleR) / 2;
      clone.scale.set(sx, sy, sz);
      clone.position.set(0, 0, (uMid - 0.5) * def.length);
      if (fit) fitWheels(vis, fit, sx, sy);

      // A shadow-only proxy (about 2K triangles in place of 37K) stands in for the body in the sun's
      // shadow pass: the main camera never draws it, and the full body stops casting.
      const hasProxy = !!clone.getObjectByName('F1_ShadowProxy');
      const hasLod = !!clone.getObjectByName('F1_Paint_LOD');
      clone.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        if (mesh.name === 'F1_ShadowProxy' || (mesh.material as THREE.Material)?.name === 'F1_Shadow') {
          mesh.material = shadowProxyMat;
          mesh.layers.set(SHELL_SHADOW_LAYER);
          mesh.castShadow = true;
          mesh.receiveShadow = false;
          return;
        }
        const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const key = srcMat?.name || mesh.name;
        const mapped = matMap[key];
        if (mapped) mesh.material = mapped;
        const isDecal = key === 'F1_DecalWhite' || key === 'F1_DecalAccent';
        mesh.castShadow = !hasProxy && !isDecal && (key === 'F1_Paint' || key === 'F1_Accent' || key === 'F1_Carbon');
        mesh.receiveShadow = !isDecal;
        if (isDecal) mesh.renderOrder = key === 'F1_DecalWhite' ? 2 : 1;
      });

      if (hasLod) splitDistantLevel(clone);

      // Hide the procedural static bodywork once the sculpted Blender shell is mounted,
      // keeping the Driftwing pivots (wingL/wingR) visible.
      for (const child of vis.body.children) {
        if (child === vis.wingL || child === vis.wingR) continue;
        child.visible = false;
      }

      vis.body.add(clone);
      shellGroup = clone;
      // the car's reflections and night fill were collected before the shell loaded
      refreshCarEnv(vis.root);
    });
  }

  return {
    syncSetup,
    dispose() {
      disposed = true;
      if (shellGroup) {
        shellGroup.removeFromParent();
        shellGroup = null;
      }
      for (const m of ownMaterials) m.dispose();
      ownMaterials.length = 0;
      paintMat = null;
      accentMat = null;
    },
  };
}
