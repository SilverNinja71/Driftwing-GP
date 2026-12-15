// Scratch review checks of the per-tree scenery path (not part of the change; deleted after the review).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { placeScenery } from '../src/world/sceneryLayout';
import { buildScenery, createSceneryMaterial, SCENERY_SHADOW_LAYER } from '../src/world/scenery';
import { cityOf } from '../src/cities';
import { cityArt } from '../src/cities/art';

const MAX = 650;
const key = (x: number, z: number) => `${Math.fround(x)},${Math.fround(z)}`;
type IM = THREE.InstancedMesh;

function makeSun(focus: THREE.Vector3, elevation: number, azimuth: number, extent = 60) {
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  const cam = sun.shadow.camera;
  cam.left = -extent; cam.right = extent; cam.top = extent; cam.bottom = -extent;
  cam.near = 1; cam.far = 600;
  cam.updateProjectionMatrix();
  const dir = new THREE.Vector3(Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation), Math.cos(elevation) * Math.cos(azimuth));
  sun.target.position.copy(focus);
  sun.position.copy(focus).addScaledVector(dir, 250);
  return sun;
}

for (const id of ['japan-gates', 'amazon-canopy']) describe(`review: pertree on ${id}`, () => {
  const track = new Track(ROUTES[id]());
  const city = track.def.city;
  const items = placeScenery(track, 0.75);
  const kit = cityOf(city).kit.scenery;
  const geo0 = new Map(kit.kinds.map((k) => [k, cityArt(city).sceneryGeometry(k, 0)]));
  const casters = (kit.casters ?? kit.kinds).filter((k) => kit.kinds.includes(k) && !kit.shadowless.includes(k));
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 4000);
  const place = (i: number, turn = 0) => {
    const j = track.idx(i + Math.round(30 / track.ds));
    const dx = track.x[j] - track.x[i], dz = track.z[j] - track.z[i];
    const c = Math.cos(turn), s = Math.sin(turn);
    cam.position.set(track.x[i], track.y[i] + 2.5, track.z[i]);
    cam.lookAt(track.x[i] + dx * c - dz * s, track.y[j] + 1, track.z[i] + dx * s + dz * c);
    cam.updateMatrixWorld();
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sph = new THREE.Sphere();
  const sphereOf = (it: (typeof items)[number]) => {
    q.setFromAxisAngle(up, it.rot);
    m4.compose(new THREE.Vector3(it.x, it.y, it.z), q, new THREE.Vector3(it.scale, it.scale * it.stretch, it.scale));
    return sph.copy(geo0.get(it.kind)!.boundingSphere!).applyMatrix4(m4);
  };

  it('shadow copies: every near caster whose sphere meets the shadow camera is held once', () => {
    const sc = buildScenery(items, createSceneryMaterial(), true, city, { perTree: true });
    let reachingAll = 0;
    for (const [frac, elevation, azimuth] of [[0.2, 0.18, 0.4], [0.55, 1.1, 2.5], [0.8, 0.35, -2]]) {
      const i = Math.floor(track.n * frac);
      place(i);
      const focus = new THREE.Vector3(track.x[i], track.y[i], track.z[i]);
      const sun = makeSun(focus, elevation, azimuth);
      sc.update(cam, MAX, sun, 1080);
      sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.updateMatrices(sun);
      const frustum = sun.shadow.getFrustum();
      const held = new Map<string, number>();
      for (const o of sc.group.children as IM[]) {
        if (!o.name.startsWith('shadow-')) continue;
        expect(o.layers.mask).toBe(1 << SCENERY_SHADOW_LAYER);
        if (!o.visible) continue;
        const a = o.instanceMatrix.array;
        for (let k = 0; k < o.count; k++) { const kk = key(a[k * 16 + 12], a[k * 16 + 14]); held.set(kk, (held.get(kk) ?? 0) + 1); }
      }
      for (const [, c] of held) expect(c).toBe(1);
      let reaching = 0;
      for (const it of items) {
        if (it.far || !casters.includes(it.kind)) continue;
        if (!frustum.intersectsSphere(sphereOf(it))) continue;
        reaching++;
        expect(held.has(key(it.x, it.z)), `${it.kind} at ${it.x.toFixed(1)},${it.z.toFixed(1)}`).toBe(true);
      }
      reachingAll += reaching;
      console.log(`${id}: ${reaching} casters reach the shadow box, ${held.size} held`);
    }
    expect(reachingAll).toBeGreaterThan(0);
    sc.dispose();
  }, 120000);

  it('the chase camera\'s speed-dependent field of view: how many frames refill every kind', () => {
    const sc = buildScenery(items, createSceneryMaterial(), false, city, { perTree: true });
    const meshes = sc.group.children as IM[];
    // accelerate from 20 to 90 m/s at 6 m/s² on the road, 60 frames a second, with camera.ts's FOV ease
    const dt = 1 / 60;
    let speed = 20, s = track.n * 0.1 * track.ds, fovNow = 60 + 20 * 0.15;
    cam.fov = fovNow; cam.updateProjectionMatrix();
    let full = 0, half = 0, frames = 0, fovChanges = 0, prev: number[] | null = null, firstBumps = 0;
    for (let f = 0; f < 600; f++) {
      speed = Math.min(90, speed + 6 * dt);
      s += speed * dt;
      const i = track.idx(Math.floor(s / track.ds));
      place(i);
      const want = 60 + Math.min(speed, 90) * 0.15;
      fovNow += (want - fovNow) * (1 - Math.exp(-dt * 3));
      if (Math.abs(cam.fov - fovNow) > 0.01) { cam.fov = fovNow; cam.updateProjectionMatrix(); fovChanges++; }
      sc.update(cam, MAX, undefined, 1080);
      const v = meshes.map((m) => m.instanceMatrix.version);
      if (prev) {
        // a mesh refilled this frame bumps its version (if it holds any tree)
        const bumped = v.filter((x, k) => x !== prev![k]).length;
        if (f === 1) firstBumps = bumped;
        frames++;
        // full refill: every non-empty mesh bumped
        const nonEmpty = meshes.filter((m) => m.count > 0).length;
        if (bumped >= nonEmpty) full++; else half++;
      }
      prev = v;
    }
    console.log(`${id}: of ${frames} frames, ${full} refilled every non-empty kind mesh, ${half} refilled half; the projection changed on ${fovChanges} frames; first bumped ${firstBumps}`);
    // the same drive with a fixed lens
    const sc2 = buildScenery(items, createSceneryMaterial(), false, city, { perTree: true });
    const meshes2 = sc2.group.children as IM[];
    speed = 20; s = track.n * 0.1 * track.ds; cam.fov = 63; cam.updateProjectionMatrix();
    let full2 = 0, frames2 = 0; prev = null;
    for (let f = 0; f < 600; f++) {
      speed = Math.min(90, speed + 6 * dt);
      s += speed * dt;
      place(track.idx(Math.floor(s / track.ds)));
      sc2.update(cam, MAX, undefined, 1080);
      const v = meshes2.map((m) => m.instanceMatrix.version);
      if (prev) {
        frames2++;
        const bumped = v.filter((x, k) => x !== prev![k]).length;
        if (bumped >= meshes2.filter((m) => m.count > 0).length) full2++;
      }
      prev = v;
    }
    console.log(`${id}: fixed lens: of ${frames2} frames, ${full2} refilled every non-empty kind mesh`);
    sc.dispose(); sc2.dispose();
  }, 120000);

  it('a still camera (pause, countdown): refills and uploads every frame', () => {
    const sc = buildScenery(items, createSceneryMaterial(), false, city, { perTree: true });
    const meshes = sc.group.children as IM[];
    place(Math.floor(track.n * 0.3));
    sc.update(cam, MAX, undefined, 1080);
    let bytes = 0, bumps = 0;
    for (let f = 0; f < 10; f++) {
      const v = meshes.map((m) => [m.instanceMatrix.version, m.instanceColor?.version ?? 0]);
      sc.update(cam, MAX, undefined, 1080);
      meshes.forEach((m, k) => {
        if (m.instanceMatrix.version !== v[k][0]) { bumps++; bytes += m.count * 16 * 4; }
        if (m.instanceColor && m.instanceColor.version !== v[k][1]) bytes += m.count * 3 * 4;
      });
    }
    const total = meshes.reduce((n, m) => n + m.count, 0);
    console.log(`${id}: still camera, ${total} trees drawn: ${bumps / 10} meshes and ${(bytes / 10 / 1024).toFixed(0)} KiB re-uploaded per frame`);
    sc.dispose();
  });

  it('LOD: a long lens or a tall frame moves the switch out (as the cells path does)', () => {
    const sc = buildScenery(items, createSceneryMaterial(), false, city, { perTree: true });
    const lodAt = kit.lodAt ?? {};
    // a near tree of a kind with the base switch
    const it0 = items.find((it) => !it.far && lodAt[it.kind] === undefined && it.kind !== 'rock')!;
    if (!it0) { console.log(`${id}: every kind has its own lodAt; LOD lens check skipped`); sc.dispose(); return; }
    const s0 = sphereOf(it0).clone();
    const look = (gap: number, fov: number, frame = 1080) => {
      const c = new THREE.PerspectiveCamera(fov, 16 / 9, 0.5, 4000);
      c.position.copy(s0.center).add(new THREE.Vector3(s0.radius + gap, 0, 0));
      c.lookAt(s0.center);
      c.updateMatrixWorld();
      sc.update(c, MAX, undefined, frame);
      const det = sc.group.getObjectByName(`${it0.kind}-near`) as IM, simp = sc.group.getObjectByName(`${it0.kind}-near~1`) as IM;
      const has = (m: IM) => { for (let k = 0; k < m.count; k++) if (key(m.instanceMatrix.array[k * 16 + 12], m.instanceMatrix.array[k * 16 + 14]) === key(it0.x, it0.z)) return true; return false; };
      const d = has(det), s = has(simp);
      expect(d !== s, `${gap} m ${fov}° ${frame}px: detailed ${d} simple ${s}`).toBe(true);
      return s ? 'simple' : 'detailed';
    };
    expect(look(500, 60)).toBe('simple');
    expect(look(500, 15)).toBe('detailed');
    expect(look(500, 60)).toBe('simple');
    expect(look(500, 60, 2160)).toBe('detailed');
    sc.dispose();
  });
});
