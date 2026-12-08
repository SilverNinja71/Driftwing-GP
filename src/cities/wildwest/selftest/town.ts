// The town checks (CITY.md §15.3, P3's rows), run by tests/cities/wildwest.test.ts: the zones'
// triangle ceilings, the footprints against §8.2 on both routes (declared ones survive placeProps,
// undeclared zone geometry keeps 4 m off both corridors, the bunting's strings pass spanCheck), the
// lamps and lights, the small props' merge, and the atlas painter's table (no canvas in Node).

import { expect } from 'vitest';
import * as THREE from 'three';
import { placeProps, type PropItem } from '../../../world/propsLayout';
import { PROP_SIZE } from '../props';
import { CELL_IDS, COPIES } from '../art/atlas';
import { paintAtlas, PAINTED_CELLS, COPIED_CELLS } from '../art/atlasPaint';
import { townModels } from '../art/town';
import { buildProps } from '../art/props';
import {
  fixed, candidates, lights, lamps, mainLamps, churchLamps, buntingSpans, STREET, BEHIND, BOARDWALKS, EAST_CORRAL,
  HOUSE, BUNTING, BOOT_HILL, HITCHES, HORSE_X,
} from '../fixed/town';
import { corridorGap, spanCheck, DECLARE_GAP, UNDECLARED_GAP, BEAM_CLEAR } from '../fixed/util';
import { tracks } from './routes';

/** §9.3's ceilings, LOD0 / LOD1. */
const CEILING: Record<string, [number, number]> = { main: [28000, 9500], north: [3200, 1300], west: [7400, 3900], church: [2400, 1000] };

const both = () => Object.values(tracks());
const minGap = (x: number, z: number, r = 0) => Math.min(...both().map((t) => corridorGap(t, x, z, r)));

export const TESTS: [string, () => void][] = [
  ['each town zone is at or under its §9.3 ceiling on every preset, both routes', () => {
    for (const t of both()) for (const preset of [0, 1, 3]) {
      const m = townModels(t, preset);
      for (const [k, [c0, c1]] of Object.entries(CEILING)) {
        const lods = m[k as keyof typeof m];
        expect(lods[0].triangles(), `${t.def.id} ${k} LOD0`).toBeLessThanOrEqual(c0);
        expect(lods[1].triangles(), `${t.def.id} ${k} LOD1`).toBeLessThanOrEqual(c1);
        expect(lods[1].triangles()).toBeLessThan(lods[0].triangles());
      }
      // Town-Main's cut-out part stays about 1k (§9.3)
      const cut = m.main[0].bake().cutout;
      expect((cut?.index?.count ?? 0) / 3).toBeLessThanOrEqual(1200);
    }
  }],
  ['every town footprint has a size and survives placeProps on both routes', () => {
    for (const t of both()) {
      const f = fixed(t);
      expect(f.length).toBeGreaterThan(100);
      for (const p of f) {
        expect(p.kind.startsWith('ww-'), p.kind).toBe(true);
        expect(PROP_SIZE[p.kind] ?? (p.radius !== undefined && p.height !== undefined), p.kind).toBeTruthy();
        expect(corridorGap(t, p.x, p.z, p.radius ?? 0), `${p.kind} at ${p.x}, ${p.z}`).toBeGreaterThanOrEqual(DECLARE_GAP);
      }
      const placed = placeProps(t);
      const key = (p: { kind: string; x: number; z: number }) => `${p.kind}@${p.x.toFixed(2)},${p.z.toFixed(2)}`;
      const got = new Set(placed.map(key));
      for (const p of f) expect(got.has(key(p)), `${key(p)} dropped on ${t.def.id}`).toBe(true);
      // the buildings, the water tower, the depot, the windmill, the church and Boot Hill are all in
      for (const k of ['ww-saloon', 'ww-hotel', 'ww-water-tower', 'ww-depot', 'ww-windmill', 'ww-church', 'ww-boot-hill', 'ww-lamp', 'ww-bunting-pole']) {
        expect(f.some((p) => p.kind === k), `${k} on ${t.def.id}`).toBe(true);
      }
    }
    // only a few boardwalk circles near the loop's bend behind the grid are left undeclared
    const dropped = candidates().filter((c) => minGap(c.x, c.z, c.radius ?? 0) < DECLARE_GAP + 0.05);
    for (const d of dropped) expect(d.kind.startsWith('ww-boardwalk') || d.kind === 'ww-feed-barn' || d.kind === 'ww-stage-office', d.kind).toBe(true);
  }],
  ['the bunting spans Main Street at 6.5 m or more (spanCheck), poles 4.5 m off the corridor', () => {
    for (const t of both()) for (const s of buntingSpans()) {
      const base = (t.terrainHeight(-BUNTING.poleX, s.z) + t.terrainHeight(BUNTING.poleX, s.z)) / 2;
      const clear = spanCheck(t, s.x, s.z, s.rot, s.half, base + s.under);
      expect(clear, `${t.def.id} z ${s.z}`).toBeGreaterThanOrEqual(BEAM_CLEAR);
      for (const side of [-1, 1]) expect(corridorGap(t, side * BUNTING.poleX, s.z, BUNTING.poleR)).toBeGreaterThanOrEqual(DECLARE_GAP);
    }
  }],
  ['undeclared town geometry keeps 4 m off both corridors (horses, hitch rails, boardwalks, porches, corral, Boot Hill)', () => {
    // horses: side-on at |x| 13.6, bodies 0.7 m wide, 2.6 m long
    let horses = 0;
    for (const h of HITCHES) {
      for (const dz of [-1.4, 0, 1.4]) expect(minGap(h.side * 14.25, h.z + dz, 0.1), `hitch ${h.z}`).toBeGreaterThanOrEqual(UNDECLARED_GAP);
      for (const z of h.horses) for (const dz of [-1.3, 0, 1.3]) {
        horses++;
        expect(minGap(h.side * HORSE_X, z + dz, 0.35), `horse ${h.side} ${z + dz}`).toBeGreaterThanOrEqual(UNDECLARED_GAP);
      }
    }
    expect(horses / 3).toBe(14);
    // boardwalk edges, sampled every 2 m along the street side
    for (const [x0, x1, z0, z1] of BOARDWALKS) {
      const ex = x0 < 0 ? x1 : x0;
      for (let z = z0; z <= z1; z += 2) expect(minGap(ex, z), `boardwalk ${ex}, ${z}`).toBeGreaterThanOrEqual(UNDECLARED_GAP);
    }
    // the porches' posts (|x| 14.4) and the house's porch (x -14.8)
    for (const b of [...STREET, ...BEHIND]) if (b.porch !== 'none') for (const dz of [-b.w / 2, 0, b.w / 2]) {
      expect(minGap(b.side * 14.4, b.z + dz, 0.1), `${b.id} porch`).toBeGreaterThanOrEqual(UNDECLARED_GAP);
    }
    for (let z = HOUSE.z0; z <= HOUSE.z1; z += 2) expect(minGap(HOUSE.porchX, z, 0.1)).toBeGreaterThanOrEqual(UNDECLARED_GAP);
    // the east corral behind the grid
    for (let i = 0; i + 1 < EAST_CORRAL.length; i++) {
      const [ax, az] = EAST_CORRAL[i], [bx, bz] = EAST_CORRAL[i + 1];
      for (let k = 0; k <= 10; k++) expect(minGap(ax + ((bx - ax) * k) / 10, az + ((bz - az) * k) / 10, 0.1), 'east corral').toBeGreaterThanOrEqual(UNDECLARED_GAP);
    }
    // Boot Hill: everything within 22 m of its centre, which is 13 m off the loop's corridor
    expect(minGap(BOOT_HILL.x, BOOT_HILL.z, BOOT_HILL.r)).toBeGreaterThanOrEqual(10);
  }],
  ['the lamps: 20 on Main Street, 6 at Church Corner 5.2 m off the loop; the lights list them all', () => {
    expect(mainLamps().length).toBe(20);
    expect(churchLamps().length).toBe(6);
    const loop = tracks()['wildwest-goldspur'];
    for (const l of churchLamps()) {
      const g = corridorGap(loop, l.x, l.z);
      expect(g, `church lamp ${l.x}, ${l.z}`).toBeGreaterThanOrEqual(4.9);
      expect(g).toBeLessThanOrEqual(6);
    }
    for (const t of both()) {
      expect(lamps(t).length).toBe(26);
      const ls = lights(t);
      const n = (k: string) => ls.filter((l) => l.kind === k).length;
      expect([n('post'), n('candle'), n('forge'), n('lantern'), n('semaphore')]).toEqual([26, 8, 1, 3, 1]);
      for (const l of ls) {
        expect(Number.isFinite(l.x + l.y + l.z)).toBe(true);
        expect(l.y).toBeGreaterThan(118);
      }
    }
  }],
  ['the small props: ww- kinds draw nothing, the rest merge into one mesh per 400 m cell', () => {
    const it = (kind: string, x: number, z: number): PropItem => ({ kind, x, y: 120, z, rot: 0.3, radius: 0.5, height: 1, variant: 0.7, water: false });
    const b = buildProps([it('barrel', 10, 10), it('crate', 20, 15), it('hay', 30, 12), it('marker', 50, 50), it('barrel', 900, 10), it('ww-saloon', 10, 10), it('ww-lamp', 450, 10)], true);
    const meshes = b.group.children.filter((c): c is THREE.Mesh => (c as THREE.Mesh).isMesh);
    expect(meshes.length).toBe(2);
    for (const m of meshes) {
      expect(m.castShadow).toBe(true);
      expect(m.geometry.getAttribute('aTile')).toBeDefined();
      m.geometry.computeBoundingBox();
      expect(m.geometry.boundingBox!.max.x).toBeLessThan(1000);
    }
    // the ww- saloon at (10, 10) adds nothing: the first cell's box ends with the marker at (50, 50)
    const first = meshes.find((m) => m.geometry.boundingBox!.min.x < 100)!;
    expect(first.geometry.boundingBox!.max.y).toBeLessThan(122);
    b.setShadows(false);
    expect(meshes.every((m) => !m.castShadow)).toBe(true);
    b.dispose();
    expect(buildProps([], false).group.children.length).toBe(0);
  }],
  ['the atlas painter covers all 79 cells (R6 and R8 by copy) and returns null with no canvas', () => {
    const all = new Set([...PAINTED_CELLS, ...COPIED_CELLS]);
    expect(all.size).toBe(CELL_IDS.length);
    for (const id of CELL_IDS) expect(all.has(id), id).toBe(true);
    expect(COPIED_CELLS.sort()).toEqual(COPIES.map(([to]) => to).sort());
    expect(typeof document).toBe('undefined');
    expect(paintAtlas({ width: 2048, height: 1024, cells: [], pixels: () => ({ x: 0, y: 0, size: 128, content: 112, gutter: 8 }) })).toBeNull();
    // no lettering (D35): every sign is a pictogram cell or a plain board
    for (const b of [...STREET, ...BEHIND]) expect(/^F23[a-g]$|^bands$|^pole$|^none$/.test(b.sign), b.id).toBe(true);
  }],
];
