// Loads the Blender-sculpted GLB hero models (f1_chassis.glb, turntable.glb) once via GLTFLoader,
// caches the parsed template geometries, and mounts per-car tinted instances onto CarVisual without
// touching the synchronous procedural buildCar() path (so Node tests and instant first frames stay intact).

import * as THREE from 'three';
import { assetUrl, loadAssetIndexes } from '../core/assets';
import type { CarVisual } from './carModel';
import type { CarSetup } from '../core/save';
import { refreshCarEnv } from '../render/carEnv';

let chassisPromise: Promise<THREE.Group | null> | null = null;
let turntablePromise: Promise<THREE.Group | null> | null = null;

async function loadGlb(id: string): Promise<THREE.Group | null> {
  if (typeof fetch !== 'function') return null;
  await loadAssetIndexes();
  const url = assetUrl('models', id);
  if (!url) return null;
  try {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync(url);
    return gltf.scene;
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

export interface BlenderShellHandle {
  syncSetup(setup: CarSetup): void;
  dispose(): void;
}

function applyFinish(mat: THREE.MeshPhysicalMaterial, setup: CarSetup) {
  mat.color.set(setup.paint);
  const fin = setup.finish;
  mat.metalness = fin === 'matte' ? 0.16 : fin === 'gloss' ? 0.08 : 0.62;
  mat.roughness = fin === 'matte' ? 0.62 : fin === 'gloss' ? 0.2 : 0.26;
  mat.clearcoat = fin === 'matte' ? 0 : 1;
  mat.clearcoatRoughness = fin === 'gloss' ? 0.03 : 0.045;
  mat.iridescence = fin === 'pearl' ? 0.72 : 0;
  mat.iridescenceIOR = 1.6;
}

/**
 * Asynchronously attaches the sculpted Blender F1 chassis GLB to a CarVisual, scaling it to the
 * car's exact wheelbase/width and binding its paint/accent/lights to the live car setup.
 * Keeps the procedural wheels, Driftwings, exhaust boost flame and contact shadow untouched.
 */
export function attachBlenderF1Shell(vis: CarVisual, initialSetup: CarSetup): BlenderShellHandle {
  let disposed = false;
  let currentSetup = initialSetup;
  let shellGroup: THREE.Group | null = null;
  const ownMaterials: THREE.Material[] = [];
  let paintMat: THREE.MeshPhysicalMaterial | null = null;
  let accentMat: THREE.MeshPhysicalMaterial | null = null;

  const syncSetup = (setup: CarSetup) => {
    currentSetup = setup;
    if (paintMat) applyFinish(paintMat, setup);
    if (accentMat) accentMat.color.set(setup.accent);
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
        envMapIntensity: 1.45,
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

      ownMaterials.push(paintMat, accentMat, carbonMat, helmetMat, visorMat, chromeMat);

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
      };

      const clone = template.clone(true);
      clone.name = 'blender-f1-shell';

      const def = vis.def;
      // Canonical GLB dimensions: length 5.0 m (axles at z=+1.50 / -1.50), width 2.04 m, wheelR 0.35 m
      const sx = def.width / 2.04;
      const sz = def.length / 4.95;
      const sy = THREE.MathUtils.clamp(def.wheelR / 0.35, 0.92, 1.06);
      const uMid = (def.axleF + def.axleR) / 2;
      clone.scale.set(sx, sy, sz);
      clone.position.set(0, 0, (uMid - 0.5) * def.length);

      clone.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const key = srcMat?.name || mesh.name;
        const mapped = matMap[key];
        if (mapped) mesh.material = mapped;
        mesh.castShadow = key === 'F1_Paint' || key === 'F1_Accent' || key === 'F1_Carbon';
        mesh.receiveShadow = true;
      });

      // Hide the procedural static bodywork once the sculpted Blender shell is mounted,
      // keeping the Driftwing pivots (wingL/wingR) and nitro exhaust flame (boost-flame) visible.
      for (const child of vis.body.children) {
        if (child === vis.wingL || child === vis.wingR || child.name === 'boost-flame') continue;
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
