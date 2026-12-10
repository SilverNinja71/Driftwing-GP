// The gorge-to-finish checks (CITY.md §8.2-8.4, §9.3, §15.3; package P5), run by
// tests/cities/wildwest.test.ts: the truss's panel arches pass check-world's arch rule and its members
// clear the road, the arch's legs and its span pass, every footprint survives placeProps, undeclared
// zone geometry keeps 4 m off, the zones keep their triangle ceilings (the arch 3,456 / 1,008 / 288),
// and from the lip at 18.862 h the sun stands inside the arch's opening, with the engine's sunDirection.

import { expect } from 'vitest';
import * as THREE from 'three';
import { Track } from '../../../world/track';
import { placeProps } from '../../../world/propsLayout';
import { sunDirection } from '../../../render/tod';
import { PRESETS } from '../../../render/quality';
import { GLIDE_HALF_WIDTH } from '../../../world/sceneryLayout';
import { ROUTES } from '../routes';
import { EVENING_YAW } from '../events';
import { PROP_SIZE } from '../props';
import * as gorge from '../fixed/gorge';
import * as flats from '../fixed/flats';
import { ARCH, ROPES, archBase, narrowsTruss } from '../fixed/gorge';
import { CAMP, besideRoad, campHorses, campWagons, fencePosts, finishHorses, finishWagons, FINISH_ROPE, LAMP, railAt, sectionHouse, SECTION_HOUSE } from '../fixed/flats';
import type { Model } from '../art/model';
import { corridorGap, sampleAt, spanCheck } from '../fixed/util';
import { MODELS, extras, sundownArch } from '../art/gorge';
import { flushDeferred, type DeferredZones } from '../art/defer';

let cache: Track | null = null;
const sprint = () => (cache ??= new Track(ROUTES['wildwest-sundown']()));
const loop = () => new Track(ROUTES['wildwest-goldspur']());
const deg = (r: number) => (r * 180) / Math.PI;

/** The lip's eye (s 2,080, 2 m up), moved `right` m to the car's right (north). */
function lipEye(right = 0) {
  const t = sprint(), i = sampleAt(t, 2080);
  return new THREE.Vector3(t.x[i] + t.rx[i] * right, t.y[i] + 2, t.z[i] + t.rz[i] * right);
}

/** The opening's edge (local z) at height y over the road on one side, from ARCH.inner. */
function edgeAt(y: number, side: -1 | 1) {
  const pts = side < 0 ? ARCH.inner.slice(0, 10) : ARCH.inner.slice(9);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [z0, y0] = pts[i], [z1, y1] = pts[i + 1];
    if ((y - y0) * (y - y1) <= 0 && y0 !== y1) return z0 + ((y - y0) / (y1 - y0)) * (z1 - z0);
  }
  return NaN;
}

/** Where the sun's ray from an eye meets the arch's mid-plane (x = ARCH.x), against the opening:
 *  degrees north of the opening's middle, and the margins to the north and south edges. */
function sunInArch(eye: THREE.Vector3) {
  const d = sunDirection(18.862, EVENING_YAW);
  const t = (ARCH.x - eye.x) / d.x;
  const y = eye.y + d.y * t, z = eye.z + d.z * t;
  const dist = Math.hypot(ARCH.x - eye.x, z - eye.z);
  const ly = y - archBase(sprint()), lz = z - ARCH.z;
  const n = edgeAt(ly, -1), s = edgeAt(ly, 1);
  const a = (m: number) => deg(Math.atan2(m, dist));
  return { height: ly, north: a((n + s) / 2 - lz), marginN: a(lz - n), marginS: a(s - lz), dist };
}

const ctx = { shadows: true, preset: PRESETS.medium, renderer: null };

/** The corners of a piece's footprint (half sizes hx along its local +x, hz across), in the world. */
function corners(p: { x: number; z: number; rot: number }, hx: number, hz: number): [number, number][] {
  const ux = Math.cos(p.rot), uz = -Math.sin(p.rot), vx = Math.sin(p.rot), vz = Math.cos(p.rot);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [p.x + ux * a * hx + vx * b * hz, p.z + uz * a * hx + vz * b * hz]);
}

/** The lowest vertex of a model inside a piece's footprint (half sizes in its own frame). */
function lowestIn(m: Model, q: { x: number; z: number; rot: number }, hx: number, hz: number) {
  const ux = Math.cos(q.rot), uz = -Math.sin(q.rot), vx = Math.sin(q.rot), vz = Math.cos(q.rot);
  let low = Infinity;
  for (const p of m.parts) {
    const a = p.geo.getAttribute('position');
    for (let i = 0; i < a.count; i++) {
      const dx = a.getX(i) - q.x, dz = a.getZ(i) - q.z;
      if (Math.abs(dx * ux + dz * uz) < hx && Math.abs(dx * vx + dz * vz) < hz) low = Math.min(low, a.getY(i));
    }
  }
  return low;
}

/** The finish crowd's box (CITY.md §12.4, fixed/gameplay.ts): (-3236, -530), 14 × 5. */
const CROWD = { x: -3236, z: -530, hx: 7, hz: 2.5 };

export const TESTS: [string, () => void][] = [
  ['the Narrows truss: 15 panel arches pass the arch rule behind the wood zone', () => {
    const t = sprint();
    const tr = narrowsTruss(t);
    const arches = gorge.fixed(t).filter((p) => p.arch);
    expect(arches.length).toBe(15);
    expect(tr.half).toBeGreaterThan(13.2);
    expect(tr.half).toBeLessThan(14.2);
    for (const p of arches) {
      const { half, clear, post } = p.arch!;
      expect(p.y).toBeCloseTo(t.y[t.nearestGlobal(p.x, p.z)], 3);
      expect(p.water).toBe(true);
      const ux = Math.cos(p.rot), uz = -Math.sin(p.rot);
      for (const side of [-1, 1]) {
        const x = p.x + ux * half * side, z = p.z + uz * half * side;
        expect(corridorGap(t, x, z, post) - 0.4).toBeGreaterThanOrEqual(2.5);
        expect(t.barrierAt(t.nearestGlobal(x, z))).toBe('wood');
        const s = t.sAt(t.nearestGlobal(x, z));
        expect(s >= 2210 && s <= 2312, `post at s ${s}`).toBe(true);
      }
      expect(spanCheck(t, p.x, p.z, p.rot, half, p.y! + clear)).toBeGreaterThanOrEqual(6.5);
    }
    // the dressed span covers the engine's whole bridge, so no engine pillar stands in the gorge
    const dressed = t.def.dressedSpans![0];
    for (let i = 0; i < t.n; i++) if (t.bridge[i] && t.sAt(i) > 2100 && t.sAt(i) < 2400) {
      expect(t.sAt(i) >= dressed.from && t.sAt(i) <= dressed.to).toBe(true);
    }
  }],
  ['the truss carries the deck rim to rim and nothing hangs lower than 8 m over the corridor', () => {
    const t = sprint();
    const tr = narrowsTruss(t);
    const m = MODELS.gorge(t, 0);
    let low = Infinity, ends = [Infinity, -Infinity];
    for (const p of m.parts) {
      const a = p.geo.getAttribute('position');
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
        const k = t.nearestGlobal(x, z);
        const lat = Math.abs((x - t.x[k]) * t.rx[k] + (z - t.z[k]) * t.rz[k]);
        const along = (x - tr.points[0].x) * tr.ux + (z - tr.points[0].z) * tr.uz;
        const off = Math.abs((x - tr.points[0].x) * tr.px + (z - tr.points[0].z) * tr.pz);
        if (Math.abs(off - tr.half) < 0.5 && Math.abs(y - t.y[k] - 0.3) < 0.5) ends = [Math.min(ends[0], along), Math.max(ends[1], along)];
        if (y - t.y[k] > 1.5 && lat < t.halfW[k] + t.shoulder) low = Math.min(low, y - t.y[k]);
      }
    }
    expect(low).toBeGreaterThanOrEqual(8.0);
    // the planes run from the east rim (s 2,226) to the west rim (s 2,296)
    expect(ends[0]).toBeLessThan(0.5);
    expect(ends[1]).toBeGreaterThan(69.5);
  }],
  ['Sundown Arch: legs as plain footprints, the span clears the road, talus beyond the wall line', () => {
    const t = sprint();
    const legs = gorge.fixed(t).filter((p) => p.kind === 'ww-arch-leg');
    expect(legs.length).toBeGreaterThan(2);
    for (const p of legs) {
      expect(p.arch).toBeUndefined();
      expect(corridorGap(t, p.x, p.z, p.radius)).toBeGreaterThanOrEqual(4.5);
      // a landmark over 10 m keeps 20 m from the glide line
      for (const g of t.gates) {
        const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az;
        const u = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz)));
        expect(Math.hypot(p.x - ax - dx * u, p.z - az - dz * u) - GLIDE_HALF_WIDTH - (p.radius ?? 0)).toBeGreaterThanOrEqual(20);
      }
    }
    // the underside over the corridor, from the built mesh
    const m = sundownArch(0);
    const base = archBase(t);
    let under = Infinity;
    for (const p of m.parts) {
      const a = p.geo.getAttribute('position');
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i), y = a.getY(i), z = a.getZ(i) + ARCH.z;
        if (Math.abs(z - -560) < 9.2 && Math.abs(x) < 10 && y > 6.5) under = Math.min(under, y);
      }
    }
    expect(under).toBeGreaterThan(26);
    expect(spanCheck(t, ARCH.x, ARCH.z, Math.PI / 2, 17, base + under)).toBeGreaterThanOrEqual(6.5);
  }],
  ['every declared footprint survives placeProps; the loop builds none', () => {
    const t = sprint();
    const mine = [...gorge.fixed(t), ...flats.fixed(t)];
    expect(mine.length).toBeGreaterThan(40);
    const key = (p: { kind: string; x: number; z: number }) => `${p.kind}@${p.x.toFixed(2)},${p.z.toFixed(2)}`;
    const placed = new Set(placeProps(t).map(key));
    for (const p of mine) expect(placed.has(key(p)), key(p)).toBe(true);
    for (const p of mine) expect(PROP_SIZE[p.kind], p.kind).toBeDefined();
    const l = loop();
    expect([...gorge.fixed(l), ...flats.fixed(l), ...flats.lights(l), ...flats.lamps(l)]).toEqual([]);
    expect(extras(l, ctx)).toEqual([]);
  }],
  ['undeclared zone geometry (rope lines, the fence) keeps 4 m off the corridor', () => {
    const t = sprint();
    const pts: [number, number][] = [...ROPES.east, ...ROPES.west, ...fencePosts(t).map((p) => [p.x, p.z] as [number, number])];
    for (const side of [-1, 1] as const) for (const s of [FINISH_ROPE.from, FINISH_ROPE.to]) {
      const p = besideRoad(t, s, side, FINISH_ROPE.off);
      pts.push([p.x, p.z]);
    }
    for (const [x, z] of pts) expect(corridorGap(t, x, z, 0.1), `${x}, ${z}`).toBeGreaterThanOrEqual(4.0);
  }],
  ['the finish: five lamps on the left, their lights at the glass', () => {
    const t = sprint();
    const lamps = flats.lamps(t), lights = flats.lights(t).filter((l) => l.kind === 'post');
    expect(lamps.length).toBe(5);
    expect(lights.length).toBe(5);
    for (const [k, l] of lamps.entries()) {
      const i = t.nearestGlobal(l.x, l.z);
      expect((l.x - t.x[i]) * t.rx[i] + (l.z - t.z[i]) * t.rz[i]).toBeLessThan(0); // left of the car
      expect(corridorGap(t, l.x, l.z, 0.2)).toBeGreaterThanOrEqual(4.9);
      expect(lights[k]).toMatchObject({ kind: 'post', x: l.x, z: l.z });
      expect(lights[k].y).toBeCloseTo((l.y ?? 0) + LAMP.glass, 5);
    }
    expect(gorge.lights(t)).toEqual([]);
  }],
  ['triangles: the arch 3,456 / 1,008 / 288, every zone under its ceiling (§9.3)', () => {
    const t = sprint();
    expect([0, 1, 2].map((l) => sundownArch(l).triangles())).toEqual([3456, 1008, 288]);
    const ceilings: [keyof typeof MODELS, number, number][] = [
      ['gorge', 4000, 1800], ['bench', 6000, 1900], ['grade', 1900, 700], ['flats', 5300, 1800], ['finish', 4000, 1400],
    ];
    for (const [z, c0, c1] of ceilings) {
      const t0 = MODELS[z](t, 0).triangles(), t1 = MODELS[z](t, 1).triangles();
      expect(t0, `${z} LOD0`).toBeLessThanOrEqual(c0);
      expect(t1, `${z} LOD1`).toBeLessThanOrEqual(c1);
    }
    expect(MODELS.bench(t, 2).triangles()).toBe(288);
  }],
  ['from the lip at 18.862 h the sun stands inside the arch, 0.88° north of the opening\'s middle', () => {
    const c = sunInArch(lipEye(0));
    expect(c.north).toBeGreaterThan(0.88 - 0.2);
    expect(c.north).toBeLessThan(0.88 + 0.2);
    expect(c.height).toBeGreaterThan(20);
    expect(c.height).toBeLessThan(34);
    // the disc (0.27° radius) stays whole for every car from 4 m left up to 5.4 m right of the centre line
    for (const right of [-4, 0, 2, 4, 5.4]) {
      const r = sunInArch(lipEye(right));
      expect(r.marginN, `${right} m right`).toBeGreaterThan(0.27);
      expect(r.marginS, `${right} m right`).toBeGreaterThan(0.27);
    }
    // and the built mesh agrees: the sun's centre and its disc's rim pass through the opening
    const geo = sundownArch(0, new THREE.Matrix4().makeTranslation(ARCH.x, archBase(sprint()), ARCH.z)).bake().opaque;
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    mesh.updateMatrixWorld();
    const ray = new THREE.Raycaster();
    const sun = sunDirection(18.862, EVENING_YAW);
    const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3().crossVectors(sun, up).normalize();
    const up2 = new THREE.Vector3().crossVectors(side, sun).normalize();
    for (const right of [0, 5.4]) {
      const eye = lipEye(right);
      for (let k = -1; k < 8; k++) {
        const dir = sun.clone();
        if (k >= 0) {
          const a = (k / 8) * Math.PI * 2, r = Math.tan((0.27 * Math.PI) / 180);
          dir.addScaledVector(side, Math.cos(a) * r).addScaledVector(up2, Math.sin(a) * r).normalize();
        }
        ray.set(eye, dir);
        expect(ray.intersectObject(mesh).length, `ray ${k} from ${right} m right`).toBe(0);
      }
    }
    geo.dispose();
  }],
  ['the zones build without WebGL after the first frame, and dispose', () => {
    const t = sprint();
    const ex = extras(t, ctx);
    expect(ex.length).toBe(1);
    flushDeferred();
    const z = (ex[0] as DeferredZones).zones;
    expect(z.map((q) => q.object.name)).toEqual(['wildwest-zone-gorge', 'wildwest-zone-west-bench', 'wildwest-zone-grade', 'wildwest-zone-flats', 'wildwest-zone-finish']);
    const bench = z[1];
    expect(bench.levels.map((l) => l.distance)).toEqual([0, 350, 900]);
    expect(bench.triangles()[2]).toBe(288);
    ex[0].dispose();
  }],
  ['Tier 1b, the finish: wagons under the lamps, horses behind them, clear of the road and the crowd', () => {
    const t = sprint();
    const wagons = finishWagons(t), horses = finishHorses(t), lamps = flats.lamps(t);
    expect(wagons.length).toBe(5);
    expect(horses.length).toBe(6);
    expect(wagons.filter((w) => w.covered).length).toBe(3);
    const pieces: [{ x: number; z: number; rot: number }, number, number][] = [
      ...wagons.map((w) => [w, 2.0, 0.95] as [typeof w, number, number]), // bed and wheels (the tongue lies away from the road)
      ...horses.map((h) => [h, 1.45, 0.4] as [typeof h, number, number]),
    ];
    for (const [p, hx, hz] of pieces) for (const [x, z] of corners(p, hx, hz)) {
      expect(corridorGap(t, x, z, 0), `${x}, ${z}`).toBeGreaterThanOrEqual(4.0);
      const inCrowd = Math.abs(x - CROWD.x) < CROWD.hx + 0.5 && Math.abs(z - CROWD.z) < CROWD.hz + 0.5;
      expect(inCrowd, `${x}, ${z} in the crowd's box`).toBe(false);
    }
    // each lamp's pole stands just off its wagon's road-side front corner
    lamps.forEach((l, k) => {
      const w = wagons[k];
      const ux = Math.cos(w.rot), uz = -Math.sin(w.rot), vx = Math.sin(w.rot), vz = Math.cos(w.rot);
      const along = (l.x - w.x) * ux + (l.z - w.z) * uz, across = (l.x - w.x) * vx + (l.z - w.z) * vz;
      expect(along).toBeGreaterThan(1.85);
      expect(along).toBeLessThan(2.6);
      expect(across).toBeGreaterThan(0.6); // toward the road
      expect(across).toBeLessThan(0.9);
    });
    // they stand on the ground (the playa's glow sheet lies over it): wheels and hooves within 10 cm
    const m = MODELS.finish(t, 0);
    for (const p of [...wagons, ...horses]) {
      const low = lowestIn(m, p, 1.8, 0.9);
      expect(low - t.terrainHeight(p.x, p.z), `${p.x}, ${p.z}`).toBeGreaterThan(-0.12);
      expect(low - t.terrainHeight(p.x, p.z), `${p.x}, ${p.z}`).toBeLessThan(0.05);
    }
  }],
  ['Tier 1b, the section house: beside the line on flat ground, off the rail bed', () => {
    const t = sprint();
    const { house, wood, rail } = sectionHouse();
    const [hx, hz] = SECTION_HOUSE.half;
    const hs = corners(house, hx, hz).map(([x, z]) => t.terrainHeight(x, z));
    expect(Math.max(...hs) - Math.min(...hs)).toBeLessThan(0.3);
    // its near wall clears the train (half width about 1.5 m) by far
    expect(Math.hypot(house.x - rail.x, house.z - rail.z) - hz).toBeGreaterThan(8);
    expect(railAt(wood.x).z).toBeLessThan(wood.z);
    // and it keeps clear of the water stop's tank (r 4.3)
    const w = flats.waterStop();
    expect(Math.hypot(house.x - w.x, house.z - w.z)).toBeGreaterThan(hx + 4.3 + 4);
    expect(Math.hypot(wood.x - w.x, wood.z - w.z)).toBeGreaterThan(1.3 + 4.3 + 1);
  }],
  ['Tier 1b, the wagon camp: eight covered wagons in a ring 16 m across, the campfire a light, off on Low', () => {
    const t = sprint();
    const wagons = campWagons(), horses = campHorses();
    expect(wagons.length).toBe(8);
    expect(wagons.every((w) => w.covered)).toBe(true);
    for (const w of wagons) {
      expect(Math.hypot(w.x - CAMP.x, w.z - CAMP.z)).toBeCloseTo(8, 1);
      // nose to tail: the wagon's axis is square to the radius
      const ux = Math.cos(w.rot), uz = -Math.sin(w.rot);
      expect(Math.abs(((w.x - CAMP.x) * ux + (w.z - CAMP.z) * uz) / 8)).toBeLessThan(0.15);
    }
    for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) {
      expect(Math.hypot(wagons[a].x - wagons[b].x, wagons[a].z - wagons[b].z)).toBeGreaterThan(5);
    }
    expect(horses.length).toBe(6);
    // everything inside the camp's spot (40 × 25), far off the corridor
    for (const p of [...wagons, ...horses]) {
      expect(Math.abs(p.x - CAMP.x)).toBeLessThan(40);
      expect(Math.abs(p.z - CAMP.z)).toBeLessThan(25);
      expect(corridorGap(t, p.x, p.z, 3)).toBeGreaterThan(100);
    }
    const fire = flats.lights(t).filter((l) => l.kind === 'campfire');
    expect(fire.length).toBe(1);
    expect(fire[0]).toMatchObject({ x: CAMP.x, z: CAMP.z });
    expect(fire[0].y - t.terrainHeight(CAMP.x, CAMP.z)).toBeCloseTo(CAMP.fire, 3);
    // on the ground (under the playa's glow sheet): wheels and hooves within 10 cm of it
    const m = MODELS.flats(t, 0);
    for (const p of [...wagons, ...horses]) {
      const low = lowestIn(m, p, 1.8, 0.9);
      expect(low - t.terrainHeight(p.x, p.z)).toBeGreaterThan(-0.12);
      expect(low - t.terrainHeight(p.x, p.z)).toBeLessThan(0.05);
    }
    // Low builds no camp: the Flats zone is the fence alone
    const fence = MODELS.flats(t, 0, false).triangles();
    expect(m.triangles() - fence).toBeGreaterThan(2000);
    const low = extras(t, { ...ctx, preset: PRESETS.low });
    flushDeferred();
    const flatsZone = (low[0] as DeferredZones).zones.find((z) => z.object.name === 'wildwest-zone-flats')!;
    expect(flatsZone.triangles()[0]).toBe(fence);
    low[0].dispose();
  }],
];
