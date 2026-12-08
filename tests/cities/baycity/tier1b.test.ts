// The bay city, Tier 1b (P3 and P4's lists, CITY.md 15.8): Hydrangea Bends' hedges, walls and
// steps; Painted Row Park's and the reservoir lawn's fences; the parked cars; the marina's boats.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Track } from '../../../src/world/track';
import { CITY_BY_ID } from '../../../src/cities';
import { PRESETS } from '../../../src/render/quality';
import { bendLines, stepRuns, bendsKit, fenceKit, fenceLines, bendsExtras, bendsDefs, BENDS, HEDGE, WALL } from '../../../src/cities/baycity/art/bends';
import { parkedCars, carShape, carFootprint, carInstances, drawsCars, parkedExtras, CAR, CAR_COLOURS } from '../../../src/cities/baycity/art/parked';
import { buildFabric } from '../../../src/cities/baycity/art/fabric';
import { streetBlock, tileOf } from '../../../src/cities/baycity/lots';
import { LOOK, vertexDropped } from '../../../src/cities/baycity/art/materials';
import { marinaBoats, boatShape, boatFootprint, floatGap, boatExtras, MARINA_BOATS, BOAT } from '../../../src/cities/baycity/art/boats';
import { corridors, CRESTS } from '../../../src/cities/baycity/art/corridor';
import { glideLineDistance, RESERVOIR } from '../../../src/cities/baycity/art/heights';
import { resetGlow } from '../../../src/cities/baycity/art/glow';
import { bayHeight, GRID_HOLES } from '../../../src/cities/baycity/region';
import { isCity } from '../../../src/cities/baycity/lots';
import { ATLAS_CELL } from '../../../src/cities/baycity/art/atlas';

const city = CITY_BY_ID.baycity;
const tracks = new Map<string, Track>();
const build = (id: string) => {
  let t = tracks.get(id);
  if (!t) tracks.set(id, (t = new Track(city.routes[id]())));
  return t;
};
const IDS = ['baycity-fogline', 'baycity-lantern'];
const ctx = (name: 'low' | 'medium' | 'high') => ({ shadows: true, preset: PRESETS[name], renderer: null });

/** Least distance from (x, z) to a route's centreline minus its corridor + 4 m (hw + 2.6 + 4). */
function margin(t: Track, x: number, z: number) {
  let m = Infinity;
  for (let i = 0; i < t.n; i++) m = Math.min(m, Math.hypot(t.x[i] - x, t.z[i] - z) - (t.halfW[i] + t.shoulder + 4));
  return m;
}
/** Every vertex (x, z) of a geometry. */
function verts(g: THREE.BufferGeometry): [number, number, number][] {
  const p = g.getAttribute('position');
  const o: [number, number, number][] = [];
  for (let i = 0; i < p.count; i++) o.push([p.getX(i), p.getY(i), p.getZ(i)]);
  return o;
}

describe('Tier 1b: Hydrangea Bends', () => {
  it('edges the beds with hedges, walls on the bends\' insides and trimmed steps down both sides', () => {
    const t = build('baycity-lantern');
    const { hedges, walls } = bendLines(t);
    const len = (r: [number, number][]) => r.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) : 0), 0);
    expect(hedges.reduce((a, r) => a + len(r), 0)).toBeGreaterThan(150);
    expect(walls.length).toBeGreaterThanOrEqual(3);
    const runs = stepRuns(t);
    for (const x of BENDS.stepX) expect(runs.some((r) => r.x === x)).toBe(true);
    // trimmed: the strips' full height (z -72 to -192) is never one flight
    for (const r of runs) expect(r.z0 - r.z1).toBeLessThan(110);
  });

  it('keeps every vertex the corridor + 4 m (12.35 m on the legs) from both routes, inside the block', () => {
    const lan = build('baycity-lantern'), fog = build('baycity-fogline');
    const g = bendsKit(lan).build();
    const b = BENDS.block;
    let worst = Infinity;
    for (const [x, , z] of verts(g)) {
      expect(x).toBeGreaterThan(b.x0 - 0.5); expect(x).toBeLessThan(b.x1 + 0.5);
      expect(z).toBeGreaterThan(b.z0 - 0.5); expect(z).toBeLessThan(b.z1 + 0.5);
      worst = Math.min(worst, margin(lan, x, z), margin(fog, x, z));
    }
    expect(worst).toBeGreaterThanOrEqual(-0.02);
    // about 1.5 k triangles (CITY.md 12.2)
    const tris = g.index!.count / 3;
    expect(tris).toBeGreaterThan(700);
    expect(tris).toBeLessThan(2200);
    // hedges 0.9 x 1.1 m; walls 0.6-1.4 m
    expect(HEDGE.w).toBe(0.9); expect(HEDGE.h).toBe(1.1);
    expect(WALL.min).toBe(0.6); expect(WALL.max).toBe(1.4);
  });

  it('is Lantern only: two districts at L0 within D0 (landmarkExtras builds them), and nothing on Fogline', () => {
    const fog = build('baycity-fogline'), lan = build('baycity-lantern');
    expect(bendsDefs(fog)).toHaveLength(0);
    const defs = bendsDefs(lan);
    expect(defs.map((d) => d.name)).toEqual(['bends', 'fences']);
    for (const d of defs) expect(d.near(PRESETS.medium)).toEqual([160]);
    expect(bendsExtras(lan, ctx('medium'))).toHaveLength(0);
  });
});

describe('Tier 1b: the fences', () => {
  it('rings Painted Row Park and the reservoir lawn in iron railing, clear of the road and the glide', () => {
    const lan = build('baycity-lantern'), fog = build('baycity-fogline');
    const k = fenceKit(lan);
    const g = k.build();
    expect(g.index!.count / 3).toBeGreaterThan(300);
    const col = g.getAttribute('color');
    for (let i = 0; i < col.count; i++) expect(Math.round(col.getW(i) * 255)).toBe(ATLAS_CELL.railing);
    for (const [x, , z] of verts(g)) {
      expect(margin(lan, x, z)).toBeGreaterThan(0);
      expect(margin(fog, x, z)).toBeGreaterThan(0);
      expect(glideLineDistance(x, z)).toBeGreaterThan(RESERVOIR.gapHalf);
    }
    // the lawn's fence stands behind the crowd (its circles at z -33, r 6) and outside the basin
    const { lawn, park } = fenceLines();
    for (const run of lawn) for (const [x, z] of run) {
      expect(((x - RESERVOIR.x) / RESERVOIR.rx) ** 2 + ((z - RESERVOIR.z) / RESERVOIR.rz) ** 2).toBeGreaterThan(1);
    }
    expect(Math.max(...lawn.flat().map(([, z]) => z))).toBeGreaterThan(-27);
    // the park's fence is inside its hole (GRID_HOLES[2])
    const P = GRID_HOLES[2];
    for (const run of park) for (const [x, z] of run) { expect(x).toBeGreaterThan(P.x0); expect(x).toBeLessThan(P.x1); expect(z).toBeGreaterThan(P.z0); expect(z).toBeLessThan(P.z1); }
  });
});

describe('Tier 1b: parked cars', () => {
  it('parks generic 24-triangle cars on the grid streets, never on a race road or near a crest', () => {
    const cars = parkedCars(build('baycity-lantern'));
    expect(cars.length).toBeGreaterThan(800);
    expect(cars.some((c) => c.across)).toBe(true);
    expect(cars.some((c) => !c.across)).toBe(true);
    const crests: [number, number][] = [];
    for (const id of IDS) {
      const t = build(id);
      for (const s of CRESTS[id]) { const i = Math.round(s / t.ds); crests.push([t.x[i], t.z[i]]); }
    }
    const C = corridors();
    for (const c of cars) {
      for (const [x, z] of carFootprint(c)) {
        expect(C.margin(x, z)).toBeGreaterThanOrEqual(0);
        expect(isCity(x, z)).toBe(true);
      }
      for (const [x, z] of crests) expect(Math.hypot(c.x - x, c.z - z)).toBeGreaterThanOrEqual(CAR.crest);
    }
    // spot-check the corridor against the exact samples
    for (let i = 0; i < cars.length; i += 37) for (const id of IDS) for (const [x, z] of carFootprint(cars[i])) expect(margin(build(id), x, z)).toBeGreaterThanOrEqual(0);
    const g = carShape();
    expect(g.index!.count / 3).toBe(24);
    expect(CAR_COLOURS).toHaveLength(6);
  });

  it('faces every car\'s triangles outward and sits it on the ground', () => {
    const g = carShape();
    const p = g.getAttribute('position'), ix = g.index!;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3();
    for (let i = 0; i < ix.count; i += 3) {
      a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)); c.fromBufferAttribute(p, ix.getX(i + 2));
      n.subVectors(b, a).cross(m.subVectors(c, a));
      m.copy(a).add(b).add(c).multiplyScalar(1 / 3).sub(new THREE.Vector3(0, 0.8, 0));
      expect(n.dot(m)).toBeGreaterThan(0);
    }
    const t = build('baycity-lantern');
    const cars = parkedCars(t).slice(0, 200);
    const { matrices } = carInstances(t, cars);
    cars.forEach((car, i) => {
      const y = matrices[i * 16 + 13];
      expect(Math.abs(y - t.terrainHeight(car.x, car.z))).toBeLessThan(0.6);
      // the local y axis points up
      expect(matrices[i * 16 + 5]).toBeGreaterThan(0.9);
    });
  });

  it('draws none on Low; on Medium in the fabric\'s L0 tiles, shown while their tile is within D0', () => {
    expect(drawsCars(PRESETS.low)).toBe(false);
    expect(drawsCars(PRESETS.medium)).toBe(true);
    const t = build('baycity-lantern');
    expect(parkedExtras(t, ctx('medium'))).toHaveLength(0);
    const low = buildFabric(t, ctx('low'));
    low.step(Infinity);
    const lowCars = low.meshes().some((m) => [...(m.geometry.getAttribute('aBlock')?.array ?? [])].some((v) => v >= 800 && v < 1440));
    expect(lowCars).toBe(false);
    low.dispose();
    const B = buildFabric(t, ctx('medium'));
    B.step(Infinity);
    // a camera over the grid by Lantern Hill: the cars of its tile show, a far tile's don't
    B.levels(420, 30);
    const table = LOOK.uBlockLod.value.image.data as Uint8Array;
    const here = streetBlock(tileOf(420, 30));
    let shown = 0, far = 0;
    for (const m of B.meshes()) {
      const a = m.geometry.getAttribute('aBlock');
      if (!a) continue;
      for (let i = 0; i < a.count; i++) {
        const v = a.getX(i);
        if (v >> 2 < 200 || v >> 2 >= 360) continue;
        if (!vertexDropped(v, table) && m.visible) { if (v >> 2 === here) shown++; } else far++;
      }
    }
    // 24 triangles a car
    expect(shown).toBeGreaterThan(5 * 24);
    expect(far).toBeGreaterThan(0);
    B.dispose();
  });
});

describe('Tier 1b: marina boats', () => {
  it('moors 60 boats in three rows of 20 at 22 m, 8 m clear of the sea-lion float, on water', () => {
    const boats = marinaBoats();
    expect(boats).toHaveLength(60);
    const M = MARINA_BOATS;
    for (const b of boats) {
      expect(M.rows).toContain(b.z);
      expect(b.x).toBeGreaterThanOrEqual(-880); expect(b.x).toBeLessThanOrEqual(-462);
      expect((b.x - M.x0) % M.dx).toBeCloseTo(0, 6);
      expect(floatGap(boatFootprint(b))).toBeGreaterThanOrEqual(M.floatClear);
      for (const [x, z] of boatFootprint(b)) expect(bayHeight(x, z)).toBeLessThan(-0.5);
      // masts 9-14 m over the water
      expect(BOAT.mastTop * b.scale).toBeGreaterThanOrEqual(9 - 1e-9);
      expect(BOAT.mastTop * b.scale).toBeLessThanOrEqual(14 + 1e-9);
    }
    const ketches = boats.filter((b) => b.ketch).length;
    expect(ketches).toBeGreaterThan(12); expect(ketches).toBeLessThan(32);
    const lit = boats.filter((b) => b.light).length;
    expect(lit).toBeGreaterThanOrEqual(18); expect(lit).toBeLessThanOrEqual(30);
    expect(boatShape().index!.count / 3).toBeLessThanOrEqual(40);
  });

  it('is one InstancedMesh (none on Low) and adds the anchor lights to the glow batch', () => {
    const t = build('baycity-fogline');
    expect(boatExtras(t, ctx('low'))).toHaveLength(0);
    const glow = resetGlow(t);
    const ex = boatExtras(t, ctx('medium'));
    expect(ex).toHaveLength(1);
    const mesh = ex[0].object as THREE.InstancedMesh;
    expect(mesh.isInstancedMesh).toBe(true);
    expect(mesh.count).toBe(60);
    expect(glow.count).toBe(marinaBoats().filter((b) => b.light).length);
    ex[0].dispose();
  });
});
