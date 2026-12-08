// Package P7's acceptance checks (CITY.md 15, P7): the lamps, the sea ring, the mist stub, the
// night batch and the lighthouse, and the postcard. Each entry throws on a miss.

import * as THREE from 'three';
import { check, near, within, all, type Spec } from './assert';
import { roadTrack, ROAD_IDS } from '../roadGrid';
import {
  lampsFixed, otherProps, LAMP_SIZES, LAMP_ROAD_GAP, LAMP_PROP_GAP, LAMP_MAX_SLOPE, lampThreshold,
} from '../lamps';
import { SITE_MASKS, VIADUCT } from '../places';
import { EVENTS } from '../events';
import { SKY } from '../sky';
import { CrestTable, seaRing, SEA_COLUMNS, RECAST_PER_FRAME, RAY_FROM } from '../art/sea';
import { mist } from '../art/mist';
import { night, nightGlows, NIGHT_SHAPES, NIGHT_MAX_QUADS, lighthouseFlash } from '../art/night';
import { postcard } from '../art/postcard';
import { Baker } from '../art/geo';
import { PRESETS } from '../../../render/quality';
import { createAtmosphere, cityKeys, evaluate, sweepWeather, type SkySweep } from '../../../render/tod';
import { placeProps } from '../../../world/propsLayout';
import type { Track } from '../../../world/track';
import type { PostcardScene } from '../../artTypes';

const GLIDE_HALF_WIDTH = 8.6;

/** Brute-force gap from a footprint to a route's corridor edge (every segment, as check-world). */
function roadGap(t: Track, x: number, z: number, r: number) {
  let best = Infinity;
  const segs = t.closed ? t.n : t.n - 1;
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % t.n, ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u) - (t.halfW[i] * (1 - u) + t.halfW[j] * u + t.shoulder) - r);
  }
  return best;
}

function glideGap(t: Track, x: number, z: number, r: number) {
  let best = Infinity;
  for (const g of t.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u) - GLIDE_HALF_WIDTH - r);
  }
  return best;
}

const ctx = { shadows: false, preset: PRESETS.medium, renderer: null };
const camera = () => {
  const c = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, PRESETS.medium.far);
  c.position.set(-300, 20, 60);
  return c;
};

/** The atmosphere of an event at an hour, with its weather and the city's keys. */
function atmAt(eventId: string, hour: number) {
  const e = EVENTS.find((x) => x.id === eventId)!;
  const s = e.sweep as SkySweep;
  const atm = createAtmosphere();
  evaluate(atm, hour, sweepWeather(s, (hour - s.from) / (s.to - s.from)), s.sunYaw ?? 0, s.baseCloud ?? 0.3, cityKeys(SKY));
  return atm;
}

export const SPECS: Spec[] = [
  {
    name: 'lamps: about 130 on Helios and 110 on the Akropolis Ring (+-15 %)',
    run() {
      within(lampsFixed(roadTrack('greece-helios')).length, 130 * 0.85, 130 * 1.15, 'Helios lamps');
      within(lampsFixed(roadTrack('greece-akropolis')).length, 110 * 0.85, 110 * 1.15, 'Akropolis lamps');
    },
  },
  {
    name: 'lamps: 5 m beyond both corridors and glide lines, dry, level, off the viaduct and the site masks',
    timeout: 30000,
    run() {
      for (const id of ROAD_IDS) {
        const t = roadTrack(id);
        all(lampsFixed(t), (l) => {
          const r = LAMP_SIZES[l.kind].radius, where = `${id} ${l.kind} at (${l.x.toFixed(1)}, ${l.z.toFixed(1)})`;
          for (const other of ROAD_IDS) check(roadGap(roadTrack(other), l.x, l.z, r) >= LAMP_ROAD_GAP - 1e-6, `${where}: within 5 m of ${other}`);
          check(glideGap(t, l.x, l.z, r) >= LAMP_ROAD_GAP - 1e-6, `${where}: in a flight zone`);
          check(t.terrainHeight(l.x, l.z) > 0, `${where}: on wet ground`);
          const e = 1;
          const slope = Math.hypot(t.terrainHeight(l.x + e, l.z) - t.terrainHeight(l.x - e, l.z), t.terrainHeight(l.x, l.z + e) - t.terrainHeight(l.x, l.z - e)) / (2 * e);
          check(slope <= LAMP_MAX_SLOPE, `${where}: slope ${slope.toFixed(2)}`);
          for (const m of SITE_MASKS) check(Math.hypot(l.x - m.x, l.z - m.z) >= m.r + r, `${where}: in the ${m.why} mask`);
          if (id === 'greece-akropolis') {
            const s = t.sAt(t.nearestGlobal(l.x, l.z));
            check(s < VIADUCT.from || s > VIADUCT.to, `${where}: beside the viaduct (s ${s.toFixed(0)})`);
          }
        }, `${id} lamps`);
      }
    },
  },
  {
    name: 'lamps: 3 m from every other fixed prop, and the placer keeps them all',
    timeout: 30000,
    run() {
      for (const id of ROAD_IDS) {
        const t = roadTrack(id), others = otherProps(t), lamps = lampsFixed(t);
        all(lamps, (l) => {
          const r = LAMP_SIZES[l.kind].radius;
          for (const o of others) check(Math.hypot(l.x - o.x, l.z - o.z) - o.r - r >= LAMP_PROP_GAP - 1e-6, `${id} lamp at (${l.x.toFixed(1)}, ${l.z.toFixed(1)}) by a ${o.kind}`);
        }, `${id} lamps`);
        const placed = placeProps(t).filter((p) => p.kind in LAMP_SIZES).length;
        check(placed === lamps.length, `${id}: the placer kept ${placed} of ${lamps.length} lamps`);
      }
    },
  },
  {
    name: 'lamp shapes: each kind builds inside its footprint and height',
    run() {
      for (const kind of Object.keys(LAMP_SIZES)) {
        const b = new Baker();
        const size = LAMP_SIZES[kind];
        NIGHT_SHAPES[kind](b, { kind, x: 0, y: 0, z: 0, rot: 0, radius: size.radius, height: size.height, variant: 0.5, water: false });
        check(b.tris > 0, `${kind}: no triangles`);
        const g = b.geometry();
        g.computeBoundingBox();
        const bb = g.boundingBox!;
        check(bb.max.y <= size.height + 0.05 && bb.max.y > size.height - 0.4, `${kind}: top at ${bb.max.y.toFixed(2)} for ${size.height}`);
        check(Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z) <= size.radius, `${kind}: wider than its footprint`);
        g.dispose();
      }
    },
  },
  {
    name: 'sea ring: 720 triangles in one mesh, a crest table built in under 80 ms',
    run() {
      const x = seaRing(roadTrack('greece-helios'), ctx);
      const meshes: THREE.Mesh[] = [];
      x.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
      check(meshes.length === 1, `${meshes.length} meshes`);
      check(x.object.name === 'greece-sea-ring', `named ${x.object.name}`);
      check(meshes[0].geometry.getIndex()!.count / 3 === 720, `${meshes[0].geometry.getIndex()!.count / 3} triangles`);
      x.dispose();
      // the land's height is warm by the time the ring builds (the terrain is built first): the
      // fastest of three builds, so a busy test machine doesn't fail it
      const land = roadTrack('greece-helios').def.land.height, box = { minx: -2164, maxx: 627, minz: -587, maxz: 274 };
      const builds = [0, 1, 2].map(() => new CrestTable(land, box));
      const t = builds[0], ms = Math.min(...builds.map((b) => b.buildMs));
      check(ms < 80, `crest table took ${ms.toFixed(1)} ms`);
      within(t.samples, 9000, 22000, 'height samples');
    },
  },
  {
    name: 'sea ring: recasts 30 bearings a frame (never all 360), each update under 0.3 ms',
    timeout: 20000,
    run() {
      const x = seaRing(roadTrack('greece-helios'), ctx);
      const atm = createAtmosphere(), cam = camera();
      const proto = CrestTable.prototype as unknown as { cast: (...a: unknown[]) => void };
      const cast = proto.cast;
      let n = 0;
      proto.cast = function (this: unknown, ...a: unknown[]) { n++; cast.apply(this, a); };
      const counts: number[] = [], times: number[] = [];
      try {
        for (let f = 0; f < 240; f++) {
          cam.position.x += f === 120 ? 900 : 1; // a camera cut half-way
          n = 0;
          const t0 = performance.now();
          x.update!(f / 60, atm, cam);
          times.push(performance.now() - t0);
          counts.push(n);
        }
      } finally { proto.cast = cast; }
      check(Math.max(...counts) < SEA_COLUMNS, `a frame recast ${Math.max(...counts)} bearings`);
      check(counts.slice(8, 120).every((c) => c === RECAST_PER_FRAME), 'a steady frame recast other than 30 bearings');
      check(counts[120] > RECAST_PER_FRAME && counts[130] === RECAST_PER_FRAME, 'no catching up after a camera cut');
      const steady = times.slice(20).sort((a, b) => a - b);
      const p95 = steady[Math.floor(steady.length * 0.95)];
      check(p95 < 0.3, `update took ${p95.toFixed(3)} ms (95th percentile)`);
      x.dispose();
    },
  },
  {
    name: 'sea ring: from the Icarus lip the north-western island stands 1.7 deg up at bearing -100',
    run() {
      const tr = roadTrack('greece-helios');
      const i = tr.idx(Math.round(2664 / tr.ds));
      const t = new CrestTable(tr.def.land.height, { minx: -2164, maxx: 627, minz: -587, maxz: 274 });
      const k = (360 - 100) % 360;
      t.cast(k, tr.x[i], tr.y[i] + 1.5, tr.z[i], RAY_FROM * PRESETS.medium.far);
      near((t.crest[k] * 180) / Math.PI, 1.7, 0.3, 'crest (deg)');
      check(t.base[k] < t.crest[k] && t.dist[k] > 2500 && t.dist[k] < 4500, `base ${t.base[k]} dist ${t.dist[k]}`);
      // open sea due south-west of the cape's far side: nothing
      t.castAll(tr.x[i], tr.y[i] + 1.5, tr.z[i], RAY_FROM * PRESETS.medium.far);
      check(Array.from(t.dist).some((d) => d === 0), 'no open-sea bearing');
    },
  },
  {
    name: 'mist: an empty extra named greece-mist (no draw call)',
    run() {
      const x = mist(roadTrack('greece-helios'), ctx);
      check(x.object.name === 'greece-mist', `named ${x.object.name}`);
      let meshes = 0;
      x.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes++; });
      check(meshes === 0, `${meshes} meshes`);
      x.dispose();
    },
  },
  {
    name: 'night: one batch of at most 350 quads, dark by day; the lighthouse flashes every 5 s',
    run() {
      for (const id of ROAD_IDS) {
        const glows = nightGlows(roadTrack(id));
        check(glows.length <= NIGHT_MAX_QUADS && glows.length > 50, `${id}: ${glows.length} glows`);
        check(glows.filter((g) => g.kind === 2).length === 1, `${id}: not one lighthouse`);
        const x = night(roadTrack(id), ctx);
        check(x.object.name === 'greece-night' && (x.object as THREE.Mesh).isMesh, 'the batch is not one mesh named greece-night');
        check((x.object as THREE.Mesh).geometry.getIndex()!.count / 6 === glows.length, 'quads and glows differ');
        const atm = createAtmosphere();
        atm.lights = 0;
        x.update!(0, atm, camera());
        check(!x.object.visible, 'drawn by day');
        atm.lights = 0.8;
        x.update!(0, atm, camera());
        check(x.object.visible, 'not drawn at night');
        x.dispose();
      }
      near(lighthouseFlash(0), 1, 1e-6, 'at rest');
      near(lighthouseFlash(0.4), 3, 1e-6, 'flash peak');
      near(lighthouseFlash(5.4), 3, 1e-6, 'next flash');
      near(lighthouseFlash(10.2), lighthouseFlash(0.2), 1e-6, 'period');
      check(lighthouseFlash(2.5) < 1.05, 'still flashing half-way between');
    },
  },
  {
    name: 'night: Skala at Dawn starts with every lamp lit, and by 6.4 h all are out',
    run() {
      const t = roadTrack('greece-helios');
      const at59 = atmAt('greece-skala-dawn', 5.9).lights, at64 = atmAt('greece-skala-dawn', 6.4).lights;
      all(lampsFixed(t), (l) => {
        const thr = lampThreshold(l.variant ?? 0);
        check(at59 >= thr + 0.03, `lamp ${thr.toFixed(3)} not lit at 5.9 h (lights ${at59.toFixed(3)})`);
        check(at64 <= thr, `lamp ${thr.toFixed(3)} still lit at 6.4 h (lights ${at64.toFixed(3)})`);
      }, 'dawn lamps');
    },
  },
  {
    name: 'postcard: paints both routes, day and night, with no text',
    run() {
      for (const theme of ['cliff', 'city']) for (const nightTime of [false, true]) {
        const calls: string[] = [];
        const grad = { addColorStop: () => undefined };
        const g = new Proxy({} as Record<string, unknown>, {
          get(_t, k: string) {
            if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => grad;
            return (..._a: unknown[]) => { calls.push(k); };
          },
          set() { return true; },
        }) as unknown as CanvasRenderingContext2D;
        const scene: PostcardScene = {
          g, W: 640, H: 208, horizon: 130, night: nightTime,
          haze: [200, 210, 220], water: [20, 80, 130], land: [120, 100, 80], near: [60, 50, 40],
          rgb: (c, a = 1) => `rgba(${c.join(',')},${a})`,
          shade: (c, into, k) => c.map((v, i) => v + (into[i] - v) * k),
        };
        postcard(theme, scene);
        const text = ['fill', 'stroke'].map((k) => k + 'Text');
        check(!calls.some((c) => text.includes(c)), `${theme}: paints text`);
        check(calls.filter((c) => c === 'fill' || c === 'fillRect').length > 20, `${theme}: paints almost nothing`);
      }
    },
  },
];
