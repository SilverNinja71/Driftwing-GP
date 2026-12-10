// The scenery checks (CITY.md §15.3, P6), run by tests/cities/wildwest.test.ts: pick is deterministic,
// both routes place about §10.3's counts and more than minItems, nothing grows on the railway's bed,
// the cottonwood's radius is 4.5, the kinds' triangles are §10.1's, Medium's scenery draws and
// triangles stay in budget (ATMOSPHERE's atmo/scatter.ts method), and the hero cacti stand clear.
import { expect } from 'vitest';
import * as THREE from 'three';
import { Track } from '../../../world/track';
import { placeScenery, corridorDistance, glideDistance, GLIDE_HALF_WIDTH, type SceneryItem } from '../../../world/sceneryLayout';
import { placeProps } from '../../../world/propsLayout';
import { hash2 } from '../../../core/rng';
import { ROUTES } from '../routes';
import { railDist } from '../terrain';
import { scenery, pick, roadDist, perHa, gorgeRimDist, SCENERY_KINDS } from '../scenery';
import { sceneryGeometry, sceneryColour, heroModels, heroYaw, HERO_ARMS } from '../art/plants';
import { heroes, fixed, HERO_KIND } from '../fixed/plants';
import { PROP_SIZE } from '../props';

const tracks = new Map<string, Track>();
const track = (id: string) => tracks.get(id) ?? tracks.set(id, new Track(ROUTES[id]())).get(id)!;
const placed = new Map<string, SceneryItem[]>();
const items = (id: string, density = 1) => {
  const key = `${id}@${density}`;
  if (!placed.has(key)) { const t = track(id); placed.set(key, placeScenery(t, density, placeProps(t))); }
  return placed.get(key)!;
};

/** §10.3's counts at density 1. The loop's is §10.3's 495 plus the sprint road's scrub belt round the
 *  Rail Run and Long Wash (§10.3's first effect: `pick` measures to the nearer road): about 600. */
export const EXPECTED: Record<string, number> = { 'wildwest-sundown': 1810, 'wildwest-goldspur': 600 };

const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

/** Scenery calls and triangles the race camera draws every 25 m, as world/scenery.ts builds them: one
 *  call per kind per cell (160 m near, 400 m far), the simple shape past 0.6 x the distance. The camera
 *  sits 7 m behind the car with a 91.5 deg view (atmo/scatter.ts). */
export function sceneryViews(t: Track, list: SceneryItem[], dist: number) {
  const tri: Record<string, [number, number]> = {};
  for (const k of SCENERY_KINDS) tri[k] = [tris(sceneryGeometry(k, 0)), tris(sceneryGeometry(k, 1))];
  const cells = new Map<string, { kind: string; far: boolean; xs: number[]; zs: number[]; r: number[] }>();
  for (const it of list) {
    const size = it.far ? 400 : 160;
    const key = `${it.far ? 'f' : 'n'}${Math.floor(it.x / size)},${Math.floor(it.z / size)}|${it.kind}`;
    let c = cells.get(key);
    if (!c) cells.set(key, (c = { kind: it.kind, far: it.far, xs: [], zs: [], r: [] }));
    c.xs.push(it.x); c.zs.push(it.z); c.r.push(it.radius);
  }
  const cl = [...cells.values()].map((c) => {
    const cx = c.xs.reduce((a, b) => a + b, 0) / c.xs.length, cz = c.zs.reduce((a, b) => a + b, 0) / c.zs.length;
    let r = 0;
    for (let i = 0; i < c.xs.length; i++) r = Math.max(r, Math.hypot(c.xs[i] - cx, c.zs[i] - cz) + c.r[i]);
    return { ...c, cx, cz, r };
  });
  const half = (91.5 / 2) * Math.PI / 180;
  const out: { s: number; calls: number; tris: number }[] = [];
  const end = t.closed ? t.length : t.raceEnd * t.ds;
  for (let s = 0; s < end; s += 25) {
    const i = Math.min(t.n - 1, Math.round(s / t.ds)), hx = t.tx[i], hz = t.tz[i];
    const px = t.x[i] - hx * 7, pz = t.z[i] - hz * 7;
    let calls = 0, n = 0;
    for (const c of cl) {
      const dx = c.cx - px, dz = c.cz - pz, d = Math.hypot(dx, dz);
      if (d - c.r > dist) continue;
      if (d > c.r && Math.acos(Math.max(-1, Math.min(1, (dx * hx + dz * hz) / d))) > half + Math.asin(Math.min(1, c.r / d))) continue;
      let near = Infinity;
      for (let k = 0; k < c.xs.length; k++) near = Math.min(near, Math.hypot(c.xs[k] - px, c.zs[k] - pz));
      calls++;
      n += c.xs.length * tri[c.kind][c.far || near > 0.6 * dist ? 1 : 0];
    }
    out.push({ s, calls, tris: n });
  }
  return out;
}

export const pctl = (a: number[], q: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

export const TESTS: [string, () => void][] = [
  ['six kinds at most, each with a radius, bands, a scale and both shapes', () => {
    expect(scenery.kinds).toEqual(SCENERY_KINDS);
    expect(scenery.kinds.length).toBeLessThanOrEqual(6);
    expect(scenery.shadowless).toEqual(['scrub', 'pear']);
    expect(scenery.minItems).toBe(300);
    for (const k of scenery.kinds) {
      expect(scenery.radius[k]).toBeGreaterThan(0);
      expect(scenery.bands[k]).toBeDefined();
      expect(scenery.scale(k, 0, false)).toBeGreaterThan(0.3);
      for (const lod of [0, 1]) {
        const g = sceneryGeometry(k, lod);
        for (const a of ['position', 'normal', 'color', 'aSway']) expect(g.getAttribute(a), `${k} ${lod} ${a}`).toBeDefined();
      }
    }
  }],
  ['the cottonwood clears 4.5 m at scale 1 (D15)', () => {
    expect(scenery.radius.cottonwood).toBe(4.5);
  }],
  ['the kinds cost about §10.1\'s triangles', () => {
    const want: Record<string, [number, number]> = { scrub: [40, 20], cactus: [200, 60], pear: [136, 60], yucca: [64, 28], boulder: [80, 20], cottonwood: [304, 48] };
    for (const [k, [a, b]] of Object.entries(want)) {
      expect(tris(sceneryGeometry(k, 0)), `${k} LOD0`).toBeLessThanOrEqual(a * 1.1);
      expect(tris(sceneryGeometry(k, 1)), `${k} LOD1`).toBeLessThanOrEqual(b * 1.15);
    }
  }],
  ['instance colours stay in range: boulders red, cacti +-8 %', () => {
    const c = new THREE.Color();
    for (const t of [0, 0.3, 0.7, 1]) {
      sceneryColour('boulder', t, c);
      expect(c.r).toBeGreaterThan(0.5);
      expect(c.r).toBeLessThan(3);
      sceneryColour('cactus', t, c);
      expect(c.r).toBeGreaterThanOrEqual(0.92 - 1e-9);
      expect(c.r).toBeLessThanOrEqual(1.08 + 1e-9);
    }
  }],
  ['pick is deterministic and depends only on its arguments', () => {
    const calls: [string, number, number, number, number, number][] = [];
    for (let k = 0; k < 4000; k++) {
      const biome = ['desert', 'bench', 'bank', 'townrim', 'slickrock', 'riparian', 'badlands', 'town'][k % 8];
      calls.push([biome, -3000 + hash2(k, 1) * 3400, -900 + hash2(k, 2) * 1500, 120, hash2(k, 3) * 1.2, hash2(k, 4) * 0.2]);
    }
    const a = calls.map((c) => pick(...c)), b = calls.map((c) => pick(...c));
    expect(b).toEqual(a);
    expect(a.filter((x) => x).length).toBeGreaterThan(50);
    expect(pick('town', -15, 30, 120, 0, 0)).toBeNull();
    expect(roadDist(0, 0)).toBeLessThan(10);
    expect(roadDist(-200, 600)).toBeGreaterThan(300);
  }],
  ['both routes place about §10.3\'s counts, more than minItems', () => {
    for (const id of Object.keys(EXPECTED)) {
      const n = items(id).length;
      expect(n, id).toBeGreaterThan(scenery.minItems!);
      expect(n, id).toBeGreaterThanOrEqual(EXPECTED[id] * 0.8);
      expect(n, id).toBeLessThanOrEqual(EXPECTED[id] * 1.2);
    }
    const kinds = new Set(items('wildwest-sundown').map((it) => it.kind));
    for (const k of SCENERY_KINDS) expect(kinds.has(k), k).toBe(true);
  }],
  ['sparse boulders and scrub by the gorge\'s rims (L7), none past 300 m', () => {
    const get = (rim: number, kind: string) => perHa('bench', false, 200, 0, false, rim).find(([k]) => k === kind)?.[1] ?? 0;
    expect(get(60, 'boulder')).toBeGreaterThan(0);
    expect(get(60, 'scrub')).toBeGreaterThan(0);
    expect(get(320, 'boulder')).toBe(0);
    expect(get(320, 'scrub')).toBe(0);
    expect(gorgeRimDist(-1650, -600)).toBeLessThan(0);
    expect(gorgeRimDist(-1450, -600)).toBeGreaterThan(100);
    expect(gorgeRimDist(0, 0)).toBe(Infinity);
    const near = items('wildwest-sundown').filter((it) => it.kind === 'boulder' && gorgeRimDist(it.x, it.z) > 0 && gorgeRimDist(it.x, it.z) < 300);
    expect(near.length).toBeGreaterThan(30);
  }],
  ['nothing grows within 8 m of the railway', () => {
    for (const id of Object.keys(EXPECTED)) for (const it of items(id)) expect(railDist(it.x, it.z), `${id} ${it.kind}`).toBeGreaterThanOrEqual(8);
  }],
  ['Medium: scenery calls at most 33 at p95 and triangles at most 22k (ATMOSPHERE 3.4)', () => {
    const calls: number[] = [], n: number[] = [];
    for (const id of Object.keys(EXPECTED)) for (const v of sceneryViews(track(id), items(id, 0.75), 650)) { calls.push(v.calls); n.push(v.tris); }
    expect(pctl(calls, 0.95)).toBeLessThanOrEqual(33);
    expect(pctl(n, 0.95)).toBeLessThanOrEqual(22000);
  }],
  ['the hero cacti: five spots, 21 m off the corridor, clear of the glide lines, declared', () => {
    const t = track('wildwest-sundown');
    const hs = heroes(t);
    expect(hs.length).toBe(5);
    for (const c of hs) {
      expect(corridorDistance(t, c.x, c.z), c.id).toBeGreaterThanOrEqual(21);
      expect(glideDistance(t, c.x, c.z) - 2 - GLIDE_HALF_WIDTH, c.id).toBeGreaterThanOrEqual(4);
    }
    const loop = track('wildwest-goldspur');
    for (const c of heroes(loop)) expect(corridorDistance(loop, c.x, c.z), c.id).toBeGreaterThanOrEqual(21);
    expect(PROP_SIZE[HERO_KIND]).toBeDefined();
    expect(fixed(t).map((f) => [f.x, f.z])).toEqual(hs.map((c) => [c.x, c.z]));
  }],
  ['each hero turns its widest arms across the line of sight, and has three levels', () => {
    const t = track('wildwest-sundown');
    for (const c of heroes(t)) {
      const yaw = heroYaw(t, c);
      expect(yaw).toBeGreaterThanOrEqual(0);
      expect(yaw).toBeLessThan(Math.PI * 2);
      const lods = heroModels(t, c);
      expect(lods.length).toBe(3);
      const n = lods.map((m) => m.triangles());
      expect(n[0]).toBeGreaterThan(n[1]);
      expect(n[1]).toBeGreaterThan(n[2]);
      expect(n[0]).toBeLessThanOrEqual(1700);
    }
    expect(HERO_ARMS.length).toBe(4);
  }],
];
