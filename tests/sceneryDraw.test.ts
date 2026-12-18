import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { placeScenery } from '../src/world/sceneryLayout';
import { buildScenery, createSceneryMaterial, SCENERY_SHADOW_LAYER } from '../src/world/scenery';

const track = new Track(ROUTES['japan-gates']());
const items = placeScenery(track, 0.75);
const MAX = 650; // Medium's scenery distance

/** the race camera's lens, the view the switch distance is set for */
const raceCam = () => new THREE.PerspectiveCamera(60);
const meshes = (group: THREE.Group) => group.children as THREE.InstancedMesh[];
/** the near cells' detailed meshes, each with its simple twin */
function pairs(group: THREE.Group) {
  const byName = new Map(meshes(group).map((m) => [m.name, m]));
  return meshes(group)
    .filter((m) => /^\w+-n/.test(m.name) && !m.name.endsWith('~1'))
    .map((detailed) => ({ detailed, simple: byName.get(`${detailed.name}~1`)! }));
}
const matrixKey = (a: ArrayLike<number>, i: number) => Array.from({ length: 16 }, (_, k) => a[i * 16 + k]).join(',');

/** A sun set up as sky.ts does: 250 m out along the light, looking at the focus. */
function makeSun(focus: THREE.Vector3, elevation: number, azimuth: number, extent = 60) {
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  const cam = sun.shadow.camera;
  cam.left = -extent; cam.right = extent; cam.top = extent; cam.bottom = -extent;
  cam.near = 1; cam.far = 600;
  cam.updateProjectionMatrix();
  const dir = new THREE.Vector3(Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation), Math.cos(elevation) * Math.cos(azimuth));
  const aim = (at: THREE.Vector3) => {
    sun.target.position.copy(at);
    sun.position.copy(at).addScaledVector(dir, 250);
  };
  aim(focus);
  return { sun, aim };
}

/** Every caster tree of a visible near cell that reaches the shadow camera's box must be in its
 *  kind's shadow set, and the sets must hold nothing else that could. */
function checkShadowSets(group: THREE.Group, sun: THREE.DirectionalLight) {
  sun.updateMatrixWorld();
  sun.target.updateMatrixWorld();
  sun.shadow.updateMatrices(sun);
  const frustum = sun.shadow.getFrustum();
  const sets = new Map(meshes(group).filter((m) => m.name.startsWith('shadow-')).map((m) => [m.name.slice(7), m]));
  const held = new Map<string, Set<string>>();
  for (const [kind, set] of sets) {
    expect(set.layers.mask).toBe(1 << SCENERY_SHADOW_LAYER);
    expect(set.castShadow).toBe(true);
    const keys = new Set<string>();
    for (let i = 0; i < set.count; i++) keys.add(matrixKey(set.instanceMatrix.array, i));
    held.set(kind, keys);
  }
  expect(sets.has('shrub')).toBe(false); // shrubs never cast shadows
  let reaching = 0, inSets = 0;
  const m = new THREE.Matrix4(), s = new THREE.Sphere();
  for (const { detailed, simple } of pairs(group)) {
    expect(detailed.castShadow).toBe(false);
    expect(simple.castShadow).toBe(false);
    const kind = detailed.name.split('-')[0];
    if (kind === 'shrub') continue;
    const visible = detailed.visible || simple.visible;
    for (let i = 0; i < detailed.count; i++) {
      detailed.getMatrixAt(i, m);
      s.copy(detailed.geometry.boundingSphere!).applyMatrix4(m);
      const has = held.get(kind)!.has(matrixKey(detailed.instanceMatrix.array, i));
      if (has) inSets++;
      if (!visible) { expect(has).toBe(false); continue; }
      if (frustum.intersectsSphere(s)) { reaching++; expect(has).toBe(true); }
    }
  }
  let total = 0;
  for (const set of sets.values()) total += set.count;
  expect(total).toBe(inSets); // no tree twice, nothing that isn't a tree of a near cell
  return { reaching, total };
}

describe('scenery drawing', () => {
  it('draws far-off near cells with the simple trees, from the same buffers', () => {
    const sc = buildScenery(items, createSceneryMaterial(), true, track.def.city);
    const cam = raceCam();
    const i = Math.floor(track.n * 0.3);
    cam.position.set(track.x[i], track.y[i] + 1.5, track.z[i]);
    sc.update(cam, MAX);
    let simple = 0, detailed = 0;
    for (const p of pairs(sc.group)) {
      expect(p.simple.instanceMatrix).toBe(p.detailed.instanceMatrix);
      expect(p.simple.instanceColor).toBe(p.detailed.instanceColor);
      expect(p.simple.count).toBe(p.detailed.count);
      expect(p.simple.geometry.getAttribute('position').count).toBeLessThan(p.detailed.geometry.getAttribute('position').count);
      expect(p.detailed.visible && p.simple.visible).toBe(false);
      const s = p.detailed.boundingSphere!;
      const gap = cam.position.distanceTo(s.center) - s.radius;
      if (p.simple.visible) {
        simple++;
        // the cherry trees (Japan's kit lodAt: 95 m on Medium) turn simple sooner than the rest
        expect(gap).toBeGreaterThan(p.detailed.name.startsWith('blossom') ? 95 : MAX * 0.6);
      } else if (p.detailed.visible) {
        detailed++;
        expect(gap).toBeLessThanOrEqual(MAX * 0.6 + 8);
      }
    }
    expect(simple).toBeGreaterThan(0);
    expect(detailed).toBeGreaterThan(0);
    sc.dispose();
    expect(sc.group.children.length).toBe(0);
  });

  it('waits 8 m past the switch distance before turning a cell simple', () => {
    const sc = buildScenery(items, createSceneryMaterial(), false, track.def.city);
    const p = pairs(sc.group)[0];
    const s = p.detailed.boundingSphere!;
    const cam = raceCam();
    const at = (gap: number) => {
      cam.position.copy(s.center).add(new THREE.Vector3(s.radius + gap, 0, 0));
      sc.update(cam, 1000); // near cells show to 900 m; the switch is at 600 m
    };
    const line = 1000 * 0.6;
    at(line + 4);
    expect(p.detailed.visible).toBe(true);
    expect(p.simple.visible).toBe(false);
    at(line + 9);
    expect(p.simple.visible).toBe(true);
    at(line + 1);
    expect(p.simple.visible).toBe(true);
    at(line - 1);
    expect(p.detailed.visible).toBe(true);
    sc.dispose();
  });

  it('moves the switch out as far as a long lens or a tall frame magnifies the trees', () => {
    const sc = buildScenery(items, createSceneryMaterial(), false, track.def.city);
    const p = pairs(sc.group)[0];
    const s = p.detailed.boundingSphere!;
    /** what the pair draws seen from `gap` metres off through a `fov`° lens on a `frame`-px frame */
    const look = (gap: number, fov: number, frame?: number) => {
      const cam = new THREE.PerspectiveCamera(fov);
      cam.position.copy(s.center).add(new THREE.Vector3(s.radius + gap, 0, 0));
      sc.update(cam, MAX, undefined, frame);
      expect(p.detailed.visible !== p.simple.visible).toBe(true);
      return p.simple.visible ? 'simple' : 'detailed';
    };
    // the race camera swaps at 390 m on Medium, and no nearer on a smaller frame or a wider lens
    expect(look(500, 60)).toBe('simple');
    expect(look(500, 92, 720)).toBe('simple');
    expect(look(500, 40, 540)).toBe('simple');
    // photo mode's 15° lens shows trees 4.4 times as tall: 500 m off they keep their detail
    expect(look(500, 15)).toBe('detailed');
    expect(look(500, 60)).toBe('simple');
    // so does a photo drawn 2160 px tall
    expect(look(500, 60, 2160)).toBe('detailed');
    // a 50° lens shows them 1.24 times as tall: the switch moves to 483 m, and its lag to 10 m
    expect(look(475, 50)).toBe('detailed');
    expect(look(495, 50)).toBe('simple');
    expect(look(486, 50)).toBe('simple');
    expect(look(479, 50)).toBe('detailed');
    sc.dispose();
  });

  it('gives the shadow map exactly the trees that can land in it', () => {
    const sc = buildScenery(items, createSceneryMaterial(), true, track.def.city);
    const cam = raceCam();
    let nearTrees = 0;
    for (const p of pairs(sc.group)) if (!p.detailed.name.startsWith('shrub')) nearTrees += p.detailed.count;
    for (const [frac, elevation, azimuth] of [[0.2, 0.18, 0.4], [0.55, 1.1, 2.5], [0.8, 0.35, -2]]) {
      const i = Math.floor(track.n * frac);
      const focus = new THREE.Vector3(track.x[i], track.y[i], track.z[i]);
      cam.position.copy(focus).add(new THREE.Vector3(0, 3, 0));
      const { sun, aim } = makeSun(focus, elevation, azimuth);
      sc.update(cam, MAX, sun);
      const first = checkShadowSets(sc.group, sun);
      expect(first.reaching).toBeGreaterThan(0);
      expect(first.total).toBeLessThan(nearTrees / 4);
      // a short move keeps the set; a longer one gathers it again, still complete
      const sets = meshes(sc.group).filter((m) => m.name.startsWith('shadow-'));
      const before = sets.map((set) => set.instanceMatrix.version);
      const j = i + Math.round(4 / track.ds);
      const near = new THREE.Vector3(track.x[j], track.y[j], track.z[j]);
      aim(near);
      cam.position.copy(near).add(new THREE.Vector3(0, 3, 0));
      sc.update(cam, MAX, sun);
      expect(sets.map((set) => set.instanceMatrix.version)).toEqual(before);
      checkShadowSets(sc.group, sun);
      const k = i + Math.round(60 / track.ds);
      const further = new THREE.Vector3(track.x[k], track.y[k], track.z[k]);
      aim(further);
      cam.position.copy(further).add(new THREE.Vector3(0, 3, 0));
      sc.update(cam, MAX, sun);
      expect(sets.map((set) => set.instanceMatrix.version)).not.toEqual(before);
      checkShadowSets(sc.group, sun);
    }
    sc.dispose();
  });

  it('casts no tree shadows from cells out of sight, or when the sun casts none', () => {
    const sc = buildScenery(items, createSceneryMaterial(), true, track.def.city);
    const i = Math.floor(track.n * 0.4);
    const focus = new THREE.Vector3(track.x[i], track.y[i], track.z[i]);
    const { sun } = makeSun(focus, 0.5, 1);
    const cam = raceCam();
    cam.position.copy(focus).add(new THREE.Vector3(5000, 0, 0)); // far from the focus: its cells are out of sight
    sc.update(cam, MAX, sun);
    checkShadowSets(sc.group, sun);
    cam.position.copy(focus);
    sc.update(cam, MAX, sun);
    expect(checkShadowSets(sc.group, sun).total).toBeGreaterThan(0);
    sun.castShadow = false;
    sc.update(cam, MAX, sun);
    for (const m of meshes(sc.group)) if (m.name.startsWith('shadow-')) expect(m.visible).toBe(false);
    sc.dispose();
  });
});
