// The life checks (CITY.md §15.3, §16 P7), run by tests/cities/wildwest.test.ts: draws per preset, what
// changes per frame, the halos by day and night, the tumbleweeds on Main Street, hits, the scripted
// crossing and the Mail's steam. Runs in Node (no WebGL, no canvas).
import * as THREE from 'three';
import { expect } from 'vitest';
import { Track } from '../../../world/track';
import { PRESETS } from '../../../render/quality';
import { cityKeys, createAtmosphere, evaluate, type Atmosphere } from '../../../render/tod';
import { SKY } from '../sky';
import type { CityExtra } from '../../artTypes';
import { ROUTES } from '../routes';
import { mailState, extras as railExtras } from '../art/rail';
import {
  extras, Halos, HALO_ON, HIT_HIDE, inGallery, lanes, laneCounts, PUFF, Puffs, STEAM_SLOTS, TUMBLE_COUNT, Tumbleweeds,
  tumbleweedGeometry, GLIDE_CLEAR,
} from '../art/life';
import { BOOT_HILL, CHURCH_YARD } from '../fixed/town';

const tracks = new Map<string, Track>();
const track = (id: string) => {
  if (!tracks.has(id)) tracks.set(id, new Track(ROUTES[id]()));
  return tracks.get(id)!;
};
const SPRINT = 'wildwest-sundown', LOOP = 'wildwest-goldspur';

const KEYS = cityKeys(SKY.keys);
function atmAt(hour: number): Atmosphere {
  const a = createAtmosphere();
  evaluate(a, hour, { t: 0, wet: 0, rain: 0, cloud: 0, fog: 0 }, 0, 0.3, KEYS);
  return a;
}

function camAt(x: number, y: number, z: number, lx: number, ly: number, lz: number) {
  const c = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 4000);
  c.position.set(x, y, z);
  c.lookAt(lx, ly, lz);
  c.updateMatrixWorld();
  return c;
}

/** Draw calls an extra adds (visible meshes in its object). */
function draws(x: CityExtra[]) {
  let n = 0;
  for (const e of x) e.object.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.visible) n++; });
  return n;
}

function disposeAll(x: CityExtra[]) { for (const e of x) e.dispose(); }

export const TESTS: [string, () => void][] = [
  ['the tumbleweed is 160 triangles and the counts are 6 / 12 / 24 / 32', () => {
    const g = tumbleweedGeometry();
    expect(g.getAttribute('position').count / 3).toBe(160);
    expect(TUMBLE_COUNT).toEqual({ low: 6, medium: 12, high: 24, ultra: 32 });
    for (const id of [SPRINT, LOOP]) {
      const ls = lanes(id);
      for (const n of Object.values(TUMBLE_COUNT)) expect(laneCounts(ls, n).reduce((a, b) => a + b, 0)).toBe(n);
      // Main Street (the grid and the town views) gets the biggest share
      expect(ls[0].id).toBe('main');
      expect(laneCounts(ls, 12)[0]).toBeGreaterThanOrEqual(6);
    }
  }],

  ['no tumbleweed lane comes within 40 m of the church yard or Boot Hill (D34)', () => {
    for (const id of [SPRINT, LOOP]) for (const l of lanes(id)) {
      // the lane's swept area: its spawn line carried along dir for len, widened by the weave and a weed
      for (let u = 0; u <= 1; u += 0.05) for (let v = 0; v <= 1; v += 0.05) {
        const x = l.a[0] + (l.b[0] - l.a[0]) * u + l.dir[0] * l.len * v;
        const z = l.a[1] + (l.b[1] - l.a[1]) * u + l.dir[1] * l.len * v;
        const m = l.weave + 1;
        const dx = Math.max(CHURCH_YARD.x0 - x, 0, x - CHURCH_YARD.x1), dz = Math.max(CHURCH_YARD.z0 - z, 0, z - CHURCH_YARD.z1);
        expect(Math.hypot(dx, dz) - m, `${id} ${l.id} by the church yard`).toBeGreaterThan(40);
        expect(Math.hypot(x - BOOT_HILL.x, z - BOOT_HILL.z) - BOOT_HILL.r - m, `${id} ${l.id} by Boot Hill`).toBeGreaterThan(40);
      }
    }
  }],
  ['Medium is 3 draws at night, 2 by day; Low drops the halos and the devils', () => {
    const night = atmAt(22), day = atmAt(12);
    const cam = camAt(0, 124, 60, 0, 121, 0);
    for (const id of [SPRINT, LOOP]) {
      const t = track(id);
      const med = extras(t, { preset: PRESETS.medium, shadows: true, renderer: null });
      expect(med.map((e) => e.object.name)).toEqual(['wildwest-tumbleweeds', 'wildwest-puffs', 'wildwest-halos']);
      for (const e of med) e.update?.(1, night, cam, undefined);
      expect(draws(med)).toBeLessThanOrEqual(3);
      for (const e of med) e.update?.(2, day, cam, undefined);
      expect(draws(med)).toBeLessThanOrEqual(2);
      disposeAll(med);
      const low = extras(t, { preset: PRESETS.low, shadows: true, renderer: null });
      expect(low.map((e) => e.object.name)).toEqual(['wildwest-tumbleweeds', 'wildwest-puffs']);
      const kinds = (low[1].object as THREE.Mesh).geometry.getAttribute('iKind') as THREE.BufferAttribute;
      for (let i = 0; i < kinds.count; i++) expect(kinds.getX(i)).toBeLessThan(PUFF.devilColumn);
      expect((low[0].object as THREE.InstancedMesh).count).toBe(6);
      disposeAll(low);
      // the devils are there on Medium: two on the sprint, one on the loop
      const p = new Puffs(t, 'medium', { slots: [new THREE.Vector4()], next: 0 });
      expect(p.devils.length).toBe(id === SPRINT ? 2 : 1);
      p.dispose();
    }
  }],

  ['per frame: only uniforms and at most 32 tumbleweed matrices change', () => {
    const t = track(SPRINT);
    const x = extras(t, { preset: PRESETS.ultra, shadows: true, renderer: null });
    const weeds = x[0].object as THREE.InstancedMesh;
    expect(weeds.count).toBeLessThanOrEqual(32);
    const versions = () => x.slice(1).flatMap((e) => Object.values((e.object as THREE.Mesh).geometry.attributes).map((a) => (a as THREE.BufferAttribute).version));
    const before = versions(), mv = weeds.instanceMatrix.version;
    const atm = atmAt(19.4), cam = camAt(0, 124, 60, 0, 121, 0), focus = new THREE.Vector3(0, 120.5, 40);
    for (let f = 0; f < 120; f++) for (const e of x) e.update?.(f / 60, atm, cam, focus);
    expect(versions()).toEqual(before);
    expect(weeds.instanceMatrix.version - mv).toBe(120);
    expect(weeds.instanceMatrix.count).toBeLessThanOrEqual(32);
    // shadows only on High and up
    expect(weeds.castShadow).toBe(true);
    x[0].setShadows!(false);
    expect(weeds.castShadow).toBe(false);
    disposeAll(x);
    const med = extras(t, { preset: PRESETS.medium, shadows: true, renderer: null });
    expect(med[0].object.castShadow).toBe(false);
    disposeAll(med);
  }],

  ['halos: nothing by day, every light at night; the gallery stays lit', () => {
    const lights = [
      { kind: 'post' as const, x: -12, y: 123.9, z: 10 },
      { kind: 'lantern' as const, x: -1350, y: 161, z: -553 },
      { kind: 'forge' as const, x: -25.5, y: 121, z: -96 },
    ];
    const h = new Halos(lights);
    expect(h.count).toBe(3);
    for (const hour of [9, 12, 15, 17]) {
      const a = atmAt(hour);
      expect(a.lights).toBeLessThan(HALO_ON);
      h.update(hour, a);
      expect(h.mesh.visible).toBe(false);
    }
    h.update(0, atmAt(22));
    expect(h.mesh.visible).toBe(true);
    expect(h.uniforms.uLights.value).toBe(1);
    expect(inGallery(lights[1])).toBe(true);
    expect(inGallery(lights[0])).toBe(false);
    h.dispose();
  }],

  ['tumbleweeds roll on Main Street in the grid view, on the ground, clear of the glide', () => {
    for (const id of [SPRINT, LOOP]) {
      const t = track(id);
      const w = new Tumbleweeds(t, 'medium', false, { slots: [new THREE.Vector4()], next: 0 });
      const cam = camAt(500, 200, 500, 0, 0, 0); // off the grid: no scripted crossing
      let sum = 0, most = 0, frames = 0;
      for (let time = 0; time < 120; time += 0.5, frames++) {
        w.update(time, cam);
        let n = 0;
        for (let k = 0; k < w.count; k++) {
          if (!w.shown[k]) continue;
          if (Math.abs(w.px[k]) < 7 && w.pz[k] < 40 && w.pz[k] > -40) n++;
          const g = t.ground(w.px[k], w.pz[k], t.nearestGlobal(w.px[k], w.pz[k]));
          expect(w.py[k] - g.y).toBeGreaterThan(-0.05);
          expect(w.py[k] - g.y).toBeLessThan(2.2);
          for (const gate of t.gates) {
            const d = Math.hypot(w.px[k] - gate.start[0], w.pz[k] - gate.start[2]);
            expect(d > GLIDE_CLEAR || Math.hypot(w.px[k] - gate.target[0], w.pz[k] - gate.target[2]) > GLIDE_CLEAR).toBe(true);
          }
        }
        sum += n; most = Math.max(most, n);
      }
      expect(sum / frames).toBeGreaterThan(0.8);
      expect(most).toBeGreaterThanOrEqual(2);
      w.dispose();
    }
  }],

  ['a hit hides the weed for 4 s and leaves a dust puff', () => {
    const ring = { slots: [new THREE.Vector4(0, 0, 0, -1e9), new THREE.Vector4(0, 0, 0, -1e9)], next: 0 };
    const w = new Tumbleweeds(track(SPRINT), 'medium', false, ring);
    const cam = camAt(500, 200, 500, 0, 0, 0);
    let time = 10;
    w.update(time, cam);
    let k = 0;
    while (k < w.count && !w.shown[k]) k++;
    expect(k).toBeLessThan(w.count);
    const focus = new THREE.Vector3(w.px[k], w.py[k], w.pz[k]);
    w.update(time, cam, focus);
    expect(w.shown[k]).toBe(0);
    expect(ring.slots[0].w).toBe(time);
    expect(ring.slots[0].x).toBeCloseTo(focus.x, 3);
    time += HIT_HIDE - 0.5;
    w.update(time, cam);
    expect(w.shown[k]).toBe(0);
    expect(w.hidden(k, time)).toBe(true);
    expect(w.hidden(k, time + 1)).toBe(false);
    w.dispose();
  }],

  ['the scripted crossing passes 12 m ahead of the pole car, west to east', () => {
    const t = track(SPRINT);
    const w = new Tumbleweeds(t, 'medium', false, { slots: [new THREE.Vector4()], next: 0 });
    const si = t.startIndex;
    const cam = camAt(t.x[si], t.y[si] + 3, t.z[si] + 8, t.x[si], t.y[si], t.z[si] - 20);
    const k = w.scripted;
    expect(k).toBe(0);
    let crossed = false, lastX = -Infinity;
    for (let time = 30; time < 45; time += 0.05) {
      w.update(time, cam);
      if (!w.shown[k]) continue;
      if (time > 32.2 && time < 39) {
        expect(w.px[k]).toBeGreaterThanOrEqual(lastX);
        lastX = w.px[k];
      }
      if (Math.abs(w.px[k]) < 0.3 && time > 32 && time < 40) {
        expect(w.pz[k]).toBeCloseTo(t.z[si] - 12, 0);
        crossed = true;
      }
    }
    expect(crossed).toBe(true);
    w.dispose();
  }],

  ['steam follows the Mail: the ring fills at its stack, and the glide lines are set', () => {
    const t = track(SPRINT);
    const rail = railExtras(t, { preset: PRESETS.medium, shadows: false, renderer: null });
    const p = new Puffs(t, 'medium', { slots: [new THREE.Vector4()], next: 0 });
    const atm = atmAt(18.6);
    const cam = camAt(0, 124, 60, 0, 121, 0);
    const focus = new THREE.Vector3();
    // the focus car runs up the road at 25 m/s from the grid: the Mail leaves and chuffs
    for (let f = 0; f < 900; f++) {
      const time = f / 60, i = t.idx(t.startIndex + Math.round((time * 25) / t.ds));
      focus.set(t.x[i], t.y[i] + 0.5, t.z[i]);
      for (const e of rail) e.update?.(time, atm, cam, focus);
      p.update(time, atm);
    }
    const m = mailState();
    expect(m.active).toBe(true);
    expect(m.speed).toBeGreaterThan(5);
    const live = p.uniforms.uSteam.value.filter((v) => v.w > 15 - 4);
    expect(live.length).toBeGreaterThan(8);
    expect(live.length).toBeLessThanOrEqual(STEAM_SLOTS);
    // the newest puff leaves the stack; older ones lie back along the line behind it
    const newest = live.reduce((a, b) => (b.w > a.w ? b : a));
    expect(Math.hypot(newest.x - m.x, newest.z - m.z)).toBeLessThan(m.speed * 0.2 + 2);
    for (const v of live) expect(Math.hypot(v.x - m.x, v.z - m.z)).toBeLessThan(m.speed * 4.5 + 10);
    disposeAll(rail);
    for (let i = 0; i < 2; i++) expect(p.uniforms.uGlideA.value[i].w).toBe(i < t.gates.length ? 1 : 0);
    expect(t.gates.length).toBeGreaterThan(0);
    // the chimneys smoke at dusk, not at noon
    p.update(15.1, atmAt(12));
    expect(p.uniforms.uChimney.value).toBe(0);
    p.update(15.2, atmAt(20));
    expect(p.uniforms.uChimney.value).toBe(1);
    // a rewind forgets the steam in flight
    p.update(1, atm);
    expect(p.uniforms.uSteam.value.filter((v) => v.w > 1.5).length).toBe(0);
    p.dispose();
  }],
];
