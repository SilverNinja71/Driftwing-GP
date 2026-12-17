// The bay city, P4a: the city fabric's lots, houses, tiles and block mask (CITY.md 8.1, 8.2, P4's
// acceptance).
import { describe, it, expect } from 'vitest';
import { cpuMs } from './cpu';
import * as THREE from 'three';
import { Track } from '../../../src/world/track';
import { CITY_BY_ID } from '../../../src/cities';
import { PRESETS } from '../../../src/render/quality';
import { bayHeight } from '../../../src/cities/baycity/region';
import { FLIGHT_ZONES } from '../../../src/cities/baycity/places';
import {
  fabric, footprint, hitsKeepOut, keepOutChecks, houseTop, KEEP_OUT, KEEP_CIRCLES, FIRST_STREET_BLOCK, MAX_BLOCK, streetBlock, TILE_COUNT,
} from '../../../src/cities/baycity/lots';
import { Kit } from '../../../src/cities/baycity/art/kit';
import { house } from '../../../src/cities/baycity/art/houses';
import { buildFabric, type FabricBuild } from '../../../src/cities/baycity/art/fabric';
import { SHADOW_ONLY_LAYER } from '../../../src/cities/baycity/art/district';
import { SHADOW_ONLY_LAYER as ENGINE_SHADOW_LAYER } from '../../../src/world/shadowProxy';
import { LOOK, vertexDropped } from '../../../src/cities/baycity/art/materials';

const city = CITY_BY_ID.baycity;
const tracks: Record<string, Track> = {};
const track = (id: string) => (tracks[id] ??= new Track(city.routes[id]()));
const ctx = { shadows: true, preset: PRESETS.medium, renderer: null };

/** outward winding: every triangle's normal points away from c (a closed-ish part) */
function inward(g: THREE.BufferGeometry, c: THREE.Vector3) {
  const p = g.getAttribute('position'), ix = g.index!;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3(), e = new THREE.Vector3();
  let bad = 0;
  for (let i = 0; i < ix.count; i += 3) {
    a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)); d.fromBufferAttribute(p, ix.getX(i + 2));
    n.crossVectors(e.copy(b).sub(a), m.copy(d).sub(a));
    if (n.lengthSq() < 1e-10) continue;
    m.copy(a).add(b).add(d).multiplyScalar(1 / 3).sub(c);
    if (n.dot(m) < 0) bad++;
  }
  return bad;
}

describe('P4a city fabric', () => {
  it('fills the grid with 6,092 lots (±2 %) in 177 blocks and Fort Hill with 30-42', () => {
    const F = fabric(track('baycity-lantern'));
    const grid = F.lots.filter((l) => l.sector < 9), fort = F.lots.filter((l) => l.sector === 9);
    expect(grid.length).toBeGreaterThanOrEqual(6092 * 0.98);
    expect(grid.length).toBeLessThanOrEqual(6092 * 1.02);
    const gridBlocks = new Set(grid.map((l) => l.block)).size;
    expect(gridBlocks).toBeGreaterThanOrEqual(177 * 0.98);
    expect(gridBlocks).toBeLessThanOrEqual(177 * 1.02);
    expect(fort.length).toBeGreaterThanOrEqual(30);
    expect(fort.length).toBeLessThanOrEqual(42);
    // ids: lot blocks under the street blocks, everything under 512
    expect(F.blocks.length).toBeLessThan(FIRST_STREET_BLOCK);
    expect(streetBlock(TILE_COUNT - 1)).toBeLessThanOrEqual(MAX_BLOCK);
    for (const b of F.blocks) expect(b.lots.every((l) => l.block === b.id)).toBe(true);
    // the seed's shares (72 % three storeys, 55 % gabled, 60 % canted) and 40 % pastel bodies
    const share = (f: (l: (typeof grid)[0]) => boolean) => grid.filter(f).length / grid.length;
    expect(share((l) => l.floors === 3)).toBeCloseTo(0.72, 1);
    expect(share((l) => l.gabled)).toBeCloseTo(0.55, 1);
    expect(share((l) => l.bay)).toBeCloseTo(0.6, 1);
    expect(share((l) => l.pastel)).toBeGreaterThan(0.37);
    expect(share((l) => l.pastel)).toBeLessThan(0.43);
  });

  it('keeps every lot off the keep-out boxes, the check entries, the corridors and the water', () => {
    const F = fabric(track('baycity-lantern'));
    const checks = keepOutChecks();
    const wet = (x: number, z: number) => bayHeight(x, z) < 0.3;
    for (const l of F.lots) {
      const foot = footprint(l, l.stairs === 'front' ? 2.6 : 0);
      expect(hitsKeepOut(foot, checks)).toBe(false);
      for (const [x, z] of foot) {
        expect(wet(x, z) || wet(x + 4, z) || wet(x - 4, z) || wet(x, z + 4) || wet(x, z - 4)).toBe(false);
        for (const [x0, x1, z0, z1] of KEEP_OUT) expect(x > x0 && x < x1 && z > z0 && z < z1).toBe(false);
        for (const c of KEEP_CIRCLES) expect(Math.hypot(x - c.x, z - c.z)).toBeGreaterThan(c.r);
      }
    }
    // every footprint corner outside the corridor + 4 m of both routes
    for (const id of ['baycity-fogline', 'baycity-lantern']) {
      const t = track(id);
      for (const l of F.lots) {
        for (const [x, z] of footprint(l, l.stairs === 'front' ? 2.6 : 0)) {
          const i = t.nearestGlobal(x, z);
          expect(Math.hypot(x - t.x[i], z - t.z[i]) - t.halfW[i]).toBeGreaterThan(2.6 + 4 - 0.01);
        }
      }
    }
  });

  it('keeps lots beside the flight zones at two floors, topping out ≤ 10 m over their ground', () => {
    const F = fabric(track('baycity-lantern'));
    let near = 0;
    for (const [key, id] of [['fogline', 'baycity-fogline'], ['lantern', 'baycity-lantern']] as const) {
      const t = track(id);
      for (const z of FLIGHT_ZONES[key]) {
        for (let i = Math.round(z.from / t.ds); i <= Math.round(z.to / t.ds); i++) {
          for (const l of F.lots) {
            if (Math.abs(l.x - t.x[i]) > 60 || Math.abs(l.z - t.z[i]) > 60) continue;
            const d = Math.min(...footprint(l).map(([x, z2]) => Math.hypot(x - t.x[i], z2 - t.z[i]))) - t.halfW[i] - 2.6;
            if (d >= 20) continue;
            near++;
            expect(l.floors).toBe(2);
            expect(l.y + houseTop(l) - l.ground).toBeLessThanOrEqual(10);
          }
        }
      }
    }
    expect(near).toBeGreaterThan(0);
  });

  it('draws the house at 124 / 33 / 5 triangles (±10 %), wound outward', () => {
    const F = fabric(track('baycity-lantern'));
    const sample = F.lots.filter((_, i) => i % 7 === 0);
    for (const [lvl, want] of [[0, 124], [1, 33], [2, 5]] as const) {
      const k = new Kit();
      for (const l of sample) house(k, l, lvl);
      const mean = k.triangles / sample.length;
      expect(mean, `L${lvl}`).toBeGreaterThanOrEqual(want * 0.9);
      expect(mean, `L${lvl}`).toBeLessThanOrEqual(want * 1.1);
    }
    // a lone house at L1 is a closed shell bar the roof's overhang: its faces point out of its body
    const l = { ...sample[0], x: 0, z: 0, y: 0, ground: 0, yaw: 0, gabled: false, block: 3 };
    const k = new Kit();
    house(k, l, 1);
    const g = k.build();
    expect(inward(g, new THREE.Vector3(0, 4, -l.d / 2))).toBeLessThanOrEqual(2); // the bay's soffit faces down, past the centre
    expect((g.getAttribute('aBlock').array as Uint16Array).every((v) => v === 3 * 4 + 1)).toBe(true);
    // windows light only where the atlas cells have glass
    expect((g.getAttribute('aLight').array as Uint8Array).some((v) => v === 255)).toBe(true);
  });

  let lantern: FabricBuild | null = null;
  it('builds the far mesh fast, then every tile in 4 ms slices, within 40 MB on Medium', () => {
    fabric(track('baycity-lantern'));
    // CPU time, best of three readings (the suite's workers share the machine)
    let far = Infinity;
    for (let i = 0; i < 2; i++) far = Math.min(far, cpuMs(() => buildFabric(track('baycity-lantern'), ctx).dispose()));
    let B!: FabricBuild;
    far = Math.min(far, cpuMs(() => { B = buildFabric(track('baycity-lantern'), ctx); }));
    expect(far).toBeLessThan(300);
    let l1 = 0;
    while (B.groups.some((t) => !t.l1)) l1 += cpuMs(() => B.step(4));
    let l0 = 0;
    while (!B.done) l0 += cpuMs(() => B.step(4));
    expect(l1).toBeLessThan(1500);
    expect(l0).toBeLessThan(1500);
    // (the shadow copies share their group's buffers: each array counts once)
    let bytes = 0;
    const seen = new Set<ArrayBufferView>();
    for (const m of B.meshes()) {
      const g = m.geometry;
      for (const a of [...Object.values(g.attributes), g.index!]) {
        const arr = a.array as ArrayBufferView;
        if (!seen.has(arr)) { seen.add(arr); bytes += arr.byteLength; }
      }
    }
    expect(bytes / 1e6).toBeLessThanOrEqual(40);
    // shadows from the L1 tiles' shadow-only copies only (the engine's shadow-only layer)
    for (const m of B.meshes()) {
      expect(m.castShadow).toBe(/-L1-shadow$/.test(m.name));
      expect(m.layers.mask === 1 << SHADOW_ONLY_LAYER).toBe(m.castShadow);
    }
    expect(SHADOW_ONLY_LAYER).toBe(ENGINE_SHADOW_LAYER);
    expect(B.groups.length).toBeLessThan(B.tiles.length);
    lantern = B;
  });

  it('shows each block at exactly one level from 200 camera points along both routes', () => {
    for (const id of ['baycity-lantern', 'baycity-fogline']) {
      const t = track(id);
      const B = id === 'baycity-lantern' && lantern ? lantern : buildFabric(t, ctx);
      B.step(Infinity);
      // which (block, level) pairs each mesh holds
      const holds = new Map<THREE.Mesh, Set<number>>();
      for (const m of B.meshes()) if (!m.castShadow) holds.set(m, new Set(m.geometry.getAttribute('aBlock').array as Uint16Array));
      const table = LOOK.uBlockLod.value.image.data as Uint8Array;
      let zeros = 0;
      for (let k = 0; k < 100; k++) {
        const i = Math.floor((k / 100) * (t.n - 1));
        B.levels(t.x[i], t.z[i]);
        for (const b of B.blocks) {
          let levels = 0;
          for (let lvl = 0; lvl < 3; lvl++) {
            const a = b.id * 4 + lvl;
            if (vertexDropped(a, table)) continue;
            let drawn = false;
            for (const [m, s] of holds) if (m.visible && s.has(a)) drawn = true;
            if (drawn) levels++;
          }
          expect(levels, `block ${b.id} at ${id} sample ${i}`).toBe(1);
          if (table[b.id] === 0) zeros++;
        }
        // shadows only from the L1 tiles near the camera (copies of 2 x 1 tiles on Medium)
        let casting = 0;
        for (const g of B.groups) {
          expect(g.l1?.castShadow ?? false).toBe(false);
          for (const c of g.casters) {
            if (!c.mesh.visible) continue;
            casting++;
            const [x0, x1, z0, z1] = c.box, dx = Math.max(x0 - t.x[i], 0, t.x[i] - x1), dz = Math.max(z0 - t.z[i], 0, t.z[i] - z1);
            expect(Math.hypot(dx, dz)).toBeLessThan(PRESETS.medium.shadowExtent + 30);
            expect(x1 - x0).toBeLessThanOrEqual(2 * 240 + 1);
          }
        }
        expect(casting).toBeLessThanOrEqual(4);
      }
      expect(zeros).toBeGreaterThan(0);
      B.dispose();
    }
  });
});
