// The life checks (CITY.md §15.3, §16 P7), run by tests/cities/wildwest.test.ts: draws per preset, what
// changes per frame, the halos by day and night, the tumbleweeds on Main Street, hits, the scripted
// crossing and the Mail's steam; Tier 1b's motes, birds and mist, and the flight zones they keep out
// of. Runs in Node (no WebGL, no canvas).
import * as THREE from 'three';
import { expect } from 'vitest';
import { Track } from '../../../world/track';
import { PRESETS } from '../../../render/quality';
import { cityKeys, createAtmosphere, evaluate, type Atmosphere } from '../../../render/tod';
import { SKY } from '../sky';
import type { CityExtra } from '../../artTypes';
import { ROUTES } from '../routes';
import { mailState, extras as railExtras, idlerSteam } from '../art/rail';
import {
  extras, Halos, HALO_ON, HIT_HIDE, inGallery, lanes, laneCounts, PUFF, Puffs, STEAM_SLOTS, TUMBLE_COUNT, Tumbleweeds,
  tumbleweedGeometry, twigTexture, TWIG_COVER, GLIDE_CLEAR, keepOuts, keptOut, KEEP_MAX, GLIDE_KEEP, Motes, MOTE_MAX, MOTE_COUNT, MOTHS_PER_LAMP,
  Birds, BIRD, BIRD_COUNT, birdGeometry, Mist, mistSheets, mistOpacity,
} from '../art/life';
import { cityLights } from '../lights';
import { rampFlightZones } from '../../../world/placements';
import { DAWN_HAZE, DAWN_YAW } from '../events';
import { GULLY } from '../terrain';
import { BOOT_HILL, CHURCH_YARD } from '../fixed/town';

const tracks = new Map<string, Track>();
const track = (id: string) => {
  if (!tracks.has(id)) tracks.set(id, new Track(ROUTES[id]()));
  return tracks.get(id)!;
};
const SPRINT = 'wildwest-sundown', LOOP = 'wildwest-goldspur';

const KEYS = cityKeys(SKY.keys);
function atmAt(hour: number, fog = 0, yaw = 0): Atmosphere {
  const a = createAtmosphere();
  evaluate(a, hour, { t: 0, wet: 0, rain: 0, cloud: 0, fog }, yaw, 0.3, KEYS);
  return a;
}
/** First Light at race progress p (5.6 -> 6.67 h through DAWN_HAZE). */
function firstLight(p: number) {
  const i = p < 0.5 ? 0 : 1, k0 = DAWN_HAZE[i], k1 = DAWN_HAZE[i + 1];
  return atmAt(5.6 + (6.67 - 5.6) * p, k0.fog + (k1.fog - k0.fog) * (p - k0.t) / (k1.t - k0.t), DAWN_YAW);
}

function camAt(x: number, y: number, z: number, lx: number, ly: number, lz: number) {
  const c = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 4000);
  c.position.set(x, y, z);
  c.lookAt(lx, ly, lz);
  c.updateMatrixWorld();
  return c;
}

/** Draw calls an extra adds (visible meshes and points in its object). */
function draws(x: CityExtra[]) {
  let n = 0;
  for (const e of x) e.object.traverse((o) => { if (((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints) && o.visible) n++; });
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

  ['the tumbleweed shades round, its UVs cross the seam, its core is small and its twigs hold at every mip (L9)', () => {
    const g = tumbleweedGeometry();
    const p = g.getAttribute('position'), nr = g.getAttribute('normal'), uv = g.getAttribute('uv');
    const half = p.count / 2; // the shell, then the core
    for (let i = 0; i < p.count; i++) {
      const n = [nr.getX(i), nr.getY(i), nr.getZ(i)];
      expect(Math.hypot(n[0], n[1], n[2])).toBeCloseTo(1, 5);
      // the normal is the vertex's direction from the centre, give or take the ellipsoid's squash and lumps
      const d = Math.hypot(p.getX(i), p.getY(i), p.getZ(i));
      expect((n[0] * p.getX(i) + n[1] * p.getY(i) + n[2] * p.getZ(i)) / d).toBeGreaterThan(0.97);
      if (i >= half) expect(d).toBeLessThanOrEqual(0.25);
    }
    // no shell triangle spans more than half a turn of u (the seam once smeared the texture across one)
    for (let t = 0; t < half; t += 3) {
      const us = [uv.getX(t), uv.getX(t + 1), uv.getX(t + 2)];
      expect(Math.max(...us) - Math.min(...us)).toBeLessThan(0.6);
    }
    const tex = twigTexture();
    for (const m of tex.mipmaps as unknown as { data: Uint8Array; width: number }[]) {
      if (m.width < 4) continue;
      let pass = 0;
      for (let i = 0; i < m.width * m.width; i++) if (m.data[i * 4 + 3] >= 0.4 * 255) pass++;
      expect(pass / (m.width * m.width), `mip ${m.width}`).toBeCloseTo(TWIG_COVER, 1);
    }
    tex.dispose(); g.dispose();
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
  ['Medium is at most 5 draws (+1 mist at dawn on the loop); Low drops the halos and the devils', () => {
    const night = atmAt(22), day = atmAt(12), dusk = atmAt(18.8);
    const cam = camAt(0, 124, 60, 0, 121, 0);
    const T1 = ['wildwest-tumbleweeds', 'wildwest-puffs', 'wildwest-halos'], T1B = ['wildwest-motes', 'wildwest-birds'];
    for (const id of [SPRINT, LOOP]) {
      const t = track(id);
      const mist = id === LOOP ? ['wildwest-mist'] : [];
      const med = extras(t, { preset: PRESETS.medium, shadows: true, renderer: null });
      expect(med.map((e) => e.object.name)).toEqual([...T1, ...T1B, ...mist]);
      for (const [time, atm] of [[1, night], [2, day], [3, dusk]] as const) {
        for (const e of med) e.update?.(time, atm, cam, undefined);
        expect(draws(med), `${id} at ${atm.hour}`).toBeLessThanOrEqual(5);
      }
      for (const e of med) e.update?.(4, day, cam, undefined);
      expect(draws(med)).toBeLessThanOrEqual(4); // no halos by day
      // First Light's start: everything at once, plus the mist on the loop
      for (const e of med) e.update?.(5, firstLight(0), cam, undefined);
      expect(draws(med)).toBe(id === LOOP ? 6 : 5);
      disposeAll(med);
      const low = extras(t, { preset: PRESETS.low, shadows: true, renderer: null });
      expect(low.map((e) => e.object.name)).toEqual(['wildwest-tumbleweeds', 'wildwest-puffs', ...T1B, ...mist]);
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
   for (const id of [SPRINT, LOOP]) {
    const t = track(id);
    const x = extras(t, { preset: PRESETS.ultra, shadows: true, renderer: null });
    const weeds = x[0].object as THREE.InstancedMesh;
    expect(weeds.count).toBeLessThanOrEqual(32);
    const versions = () => x.slice(1).flatMap((e) => Object.values((e.object as THREE.Mesh).geometry.attributes).map((a) => (a as THREE.BufferAttribute).version));
    const before = versions(), mv = weeds.instanceMatrix.version;
    const atm = atmAt(19.4), dawn = firstLight(0), cam = camAt(0, 124, 60, 0, 121, 0), focus = new THREE.Vector3(0, 120.5, 40);
    for (let f = 0; f < 120; f++) for (const e of x) e.update?.(f / 60, f < 60 ? atm : dawn, cam, focus);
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
   }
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

  // ------------------------------------------------------------ Tier 1b: motes, birds, mist

  ['the keep-outs cover every glide lane and every ramp flight zone', () => {
    for (const id of [SPRINT, LOOP]) {
      const t = track(id);
      const keeps = keepOuts(t);
      expect(keeps.length).toBeLessThanOrEqual(KEEP_MAX);
      expect(keeps.length).toBeGreaterThan(t.gates.length);
      for (const g of t.gates) {
        const dx = g.target[0] - g.start[0], dz = g.target[2] - g.start[2], L = Math.hypot(dx, dz);
        for (let u = 0; u <= 1; u += 0.02) for (const lat of [-GLIDE_KEEP + 0.5, -8.6, 0, 8.6, GLIDE_KEEP - 0.5]) {
          const y = g.start[1] + (g.target[1] - g.start[1]) * u;
          for (const up of [-2, 0, g.apex * 4 * u * (1 - u), g.apex + 6]) {
            expect(keptOut(keeps, g.start[0] + dx * u - (dz / L) * lat, y + up, g.start[2] + dz * u + (dx / L) * lat), `${id} glide u ${u}`).toBe(true);
          }
        }
      }
      for (const z of rampFlightZones(t.def)) {
        for (let s = z.from; s <= z.to; s += 4) {
          const i = t.idx(Math.round(s / t.ds));
          for (const lat of [-t.halfW[i], 0, t.halfW[i]]) for (const up of [0, 6, z.top]) {
            const p = t.pointAt(i, lat);
            expect(keptOut(keeps, p.x, t.y[i] + up, p.z), `${id} ramp zone s ${s}`).toBe(true);
          }
        }
      }
      // and not the whole sky: the town's lamps, the gorge's air and the tower stay clear
      expect(keptOut(keeps, -1650, 110, -600)).toBe(false);
      expect(keptOut(keeps, 8, 140, -221)).toBe(false);
    }
  }],

  ['motes: one Points draw within 300 / 550 / 800 / 1,000; cotton on the sprint only', () => {
    const lights = cityLights(track(SPRINT));
    for (const id of [SPRINT, LOOP]) {
      const t = track(id);
      const keeps = keepOuts(t);
      for (const q of ['low', 'medium', 'high', 'ultra'] as const) {
        const m = new Motes(t, q, { slots: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, -1e9)), next: 0 }, id === SPRINT ? lights : cityLights(t), keeps);
        expect(m.count).toBeLessThanOrEqual(MOTE_MAX[q]);
        expect(m.counts.cotton).toBe(id === SPRINT ? MOTE_COUNT[q].cotton : 0);
        expect(m.counts.sun).toBe(MOTE_COUNT[q].sun);
        expect(m.counts.ember).toBe(MOTE_COUNT[q].ember);
        expect(m.counts.moth).toBe(MOTE_COUNT[q].moth);
        expect(m.counts.twig).toBe(72);
        expect(m.points.isPoints).toBe(true);
        expect(m.points.material).toBeInstanceOf(THREE.ShaderMaterial);
        m.dispose();
      }
    }
  }],

  ['moths come to the nearest lit lamps at night, none by day; sun motes only with a low sun', () => {
    const t = track(LOOP);
    const m = new Motes(t, 'medium', { slots: [new THREE.Vector4(0, 0, 0, -1e9)], next: 0 }, cityLights(t), keepOuts(t));
    const cam = camAt(0, 124, 30, 0, 121, 0);
    m.update(1, atmAt(22), cam);
    const lit = m.uniforms.uMoth.value.filter((v) => v.w > 0);
    expect(lit.length).toBe(MOTE_COUNT.medium.moth / MOTHS_PER_LAMP);
    for (const v of lit) expect(Math.hypot(v.x, v.z - 30)).toBeLessThan(120);
    m.update(2, atmAt(12), cam);
    expect(m.uniforms.uMoth.value.every((v) => v.w === 0)).toBe(true);
    expect(m.uniforms.uSunMotes.value).toBe(0);
    m.update(3, atmAt(18.8), cam);
    expect(m.uniforms.uSunMotes.value).toBeGreaterThan(0.9);
    m.dispose();
  }],

  ['birds: one 8-triangle instanced draw, counts by preset, no shadows, each by its hours', () => {
    expect(birdGeometry().getAttribute('position').count / 3).toBe(8);
    for (const id of [SPRINT, LOOP]) {
      const t = track(id);
      for (const q of ['low', 'medium', 'high', 'ultra'] as const) {
        const b = new Birds(t, q, keepOuts(t));
        const c = BIRD_COUNT[q];
        expect(b.count).toBe(c.vulture + c.raven + (id === SPRINT ? c.swallow : 0));
        expect(b.mesh.castShadow).toBe(false);
        b.dispose();
      }
      const b = new Birds(t, 'medium', keepOuts(t));
      const cam = camAt(500, 200, 500, 0, 0, 0);
      b.update(1, atmAt(12), cam);
      expect(b.mesh.visible).toBe(true);
      expect(b.uniforms.uVis.value.x).toBe(1); // vultures in the noon sun
      b.update(2, atmAt(22), cam);
      expect(b.mesh.visible).toBe(false); // bats are Tier 2: nothing flies at night yet
      b.update(3, firstLight(0), cam);
      expect(b.uniforms.uVis.value.x).toBe(0); // no thermals before the sun is up
      b.dispose();
    }
  }],

  ['birds keep out of the flight zones: no thermal, roost or flock reaches a keep-out', () => {
    for (const id of [SPRINT, LOOP]) {
      const t = track(id);
      const keeps = keepOuts(t);
      const b = new Birds(t, 'ultra', keeps);
      for (const a of b.anchors) {
        // the shader's paths: circles (vultures ±3 m, ravens ±2 m), swallows' loops and the flock's wander
        const reach = a.type === BIRD.swallow ? a.r + 12 : a.r;
        const dy = a.type === BIRD.swallow ? 0.35 * a.r + 5 : 3.5;
        for (let k = 0; k < 48; k++) for (const rr of [0, 0.5, 1]) for (const yy of [-dy, 0, dy]) {
          const ang = (k / 48) * Math.PI * 2;
          expect(keptOut(keeps, a.x + Math.cos(ang) * reach * rr, a.y + yy, a.z + Math.sin(ang) * reach * rr), `${id} bird ${a.type}`).toBe(false);
        }
      }
      b.dispose();
    }
  }],

  ['mist: the loop only, 6 sheets (Low 3), in the gully under the glide and over Boot Hill', () => {
    expect(extras(track(SPRINT), { preset: PRESETS.medium, shadows: false, renderer: null }).some((e) => e.object.name === 'wildwest-mist')).toBe(false);
    expect(mistSheets('medium').length).toBe(6);
    expect(mistSheets('low').length).toBe(3);
    const t = track(LOOP);
    const m = new Mist(t, 'medium');
    const pos = m.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    expect(pos.count).toBe(6 * 45);
    const gate = t.gates[0];
    for (let s = 0; s < 6; s++) {
      const sh = m.sheets[s];
      if (s < 4) {
        expect(sh.x).toBeGreaterThan(-300); expect(sh.x).toBeLessThan(-80);
        expect(sh.z).toBeGreaterThan(120); expect(sh.z).toBeLessThan(320);
      } else expect(Math.hypot(sh.x + 40, sh.z - 190)).toBeLessThan(20);
      for (let v = s * 45; v < (s + 1) * 45; v++) {
        const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
        const ground = t.def.land.height(x, z);
        expect(y - ground).toBeGreaterThan(s < 4 ? 1.5 : 1.4);
        // the gully's well under the glide; all off the road
        if (s < 4) expect(y).toBeLessThan(Math.min(gate.start[1], gate.target[1]) - 5);
        const i = t.nearestGlobal(x, z);
        expect(Math.hypot(t.x[i] - x, t.z[i] - z) - t.halfW[i]).toBeGreaterThan(3);
      }
    }
    // the first sheet starts by the gully's head, where the leader flies over it
    const g0 = m.sheets[0];
    expect(Math.hypot(g0.x - GULLY.pts[0][0], g0.z - GULLY.pts[0][1])).toBeLessThan(40);
    expect(Math.abs(g0.z - gate.start[2])).toBeLessThan(25);
    m.dispose();
  }],

  ['mist burns off with the dawn haze, and never shows on a clear morning or later in the day', () => {
    expect(mistOpacity(firstLight(0))).toBeCloseTo(0.35, 2);
    expect(mistOpacity(firstLight(0.2))).toBeGreaterThan(0.25);
    expect(mistOpacity(firstLight(0.55))).toBeLessThan(0.06);
    expect(mistOpacity(firstLight(0.75))).toBe(0);
    expect(mistOpacity(atmAt(6))).toBe(0);
    expect(mistOpacity(atmAt(12, 0.45))).toBe(0);
    const m = new Mist(track(LOOP), 'low');
    m.update(1, firstLight(0));
    expect(m.mesh.visible).toBe(true);
    m.update(2, firstLight(0.8));
    expect(m.mesh.visible).toBe(false);
    m.dispose();
  }],

  ['the idling engine at the depot steams slowly: three fixed puffs at its stack, on both routes', () => {
    for (const id of [SPRINT, LOOP]) {
      const t = track(id);
      const p = new Puffs(t, 'low', { slots: [new THREE.Vector4()], next: 0 });
      const geo = p.mesh.geometry;
      const kind = geo.getAttribute('iKind') as THREE.BufferAttribute, pos = geo.getAttribute('iPos') as THREE.BufferAttribute;
      const tm = geo.getAttribute('iTime') as THREE.BufferAttribute;
      const st = idlerSteam(t);
      let n = 0;
      for (let i = 0; i < kind.count; i++) {
        if (kind.getX(i) !== PUFF.fixed || Math.hypot(pos.getX(i) - st.x, pos.getZ(i) - st.z) > 0.5) continue;
        n++;
        expect(pos.getY(i) - st.y).toBeLessThan(1);
        expect(pos.getW(i)).toBe(0); // all day, not a chimney
        expect(tm.getX(i)).toBe(3); // 3 s life
      }
      expect(n).toBe(3);
      p.dispose();
    }
  }],

  ["the wagon camp's fire smokes in a thin column, and its embers rise from it (sprint)", () => {
    const t = track(SPRINT);
    const fires = cityLights(t).filter((l) => l.kind === 'campfire');
    expect(fires.length).toBeGreaterThan(0);
    const f = fires.find((l) => Math.hypot(l.x + 3000, l.z + 700) < 30)!;
    expect(f).toBeDefined();
    const p = new Puffs(t, 'medium', { slots: [new THREE.Vector4()], next: 0 });
    const geo = p.mesh.geometry;
    const kind = geo.getAttribute('iKind') as THREE.BufferAttribute, pos = geo.getAttribute('iPos') as THREE.BufferAttribute;
    let n = 0;
    for (let i = 0; i < kind.count; i++) if (kind.getX(i) === PUFF.fixed && Math.hypot(pos.getX(i) - f.x, pos.getZ(i) - f.z) < 0.5) n++;
    expect(n).toBe(4);
    expect(p.count).toBeLessThanOrEqual(500);
    p.dispose();
    const m = new Motes(t, 'medium', { slots: [new THREE.Vector4(0, 0, 0, -1e9)], next: 0 }, cityLights(t), keepOuts(t));
    const mp = m.points.geometry.getAttribute('position') as THREE.BufferAttribute, md = m.points.geometry.getAttribute('aData') as THREE.BufferAttribute;
    let e = 0;
    for (let i = 0; i < mp.count; i++) if (md.getX(i) === 3 && Math.hypot(mp.getX(i) - f.x, mp.getZ(i) - f.z) < 0.5) e++;
    expect(e).toBeGreaterThan(5);
    m.dispose();
  }],
];
