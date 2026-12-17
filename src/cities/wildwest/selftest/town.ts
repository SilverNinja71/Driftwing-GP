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
import { building, townModels, cowGeometry, cowMaterial, cowDepth, cattleMesh, cattleExtra, COW_NECK } from '../art/town';
import { PRESETS } from '../../../render/quality';
import type { Atmosphere } from '../../../render/tod';
import { buildProps } from '../art/props';
import {
  fixed, candidates, lights, lamps, mainLamps, churchLamps, buntingSpans, STREET, BEHIND, BOARDWALKS, EAST_CORRAL,
  HOUSE, BUNTING, BOOT_HILL, HITCHES, HORSE_X,
  cattle, CATTLE_COUNT, CATTLE_MARGIN, CATTLE_CLEAR, CATTLE_SPACING, PEN_COLS, PEN_ROWS, PEN_TROUGHS, HAY_RACK,
  STAIR_BUILDINGS, stairRect, LAUNDRY, WALK_PROPS, WALK_X,
} from '../fixed/town';
import { corridorGap, spanCheck, DECLARE_GAP, UNDECLARED_GAP, BEAM_CLEAR } from '../fixed/util';
import { tracks } from './routes';

/** §9.3's ceilings, LOD0 / LOD1. */
const CEILING: Record<string, [number, number]> = { main: [28000, 9500], north: [3200, 1300], west: [7400, 3900], church: [2400, 1000] };

const both = () => Object.values(tracks());
const minGap = (x: number, z: number, r = 0) => Math.min(...both().map((t) => corridorGap(t, x, z, r)));

/** The front's windows of one building at a level: centre (y, z) keys, and the lit ones. */
function frontWindows(b: (typeof STREET)[number], lod: number, seed: number) {
  const all = new Set<string>(), lit = new Set<string>(), litStreet = new Set<string>();
  const box3 = new THREE.Box3(), c = new THREE.Vector3();
  for (const p of building(b, lod, seed).parts) {
    if (p.cell !== 'F14' && p.cell !== 'F15') continue;
    box3.setFromBufferAttribute(p.geo.getAttribute('position') as THREE.BufferAttribute);
    if (box3.min.x < -0.1 || box3.max.x > 0.1) continue; // a side wall's window
    box3.getCenter(c);
    const key = `${c.y.toFixed(2)},${c.z.toFixed(2)}`;
    all.add(key);
    if (p.glow[0] > 0) { lit.add(key); if (c.y < b.floors[0]) litStreet.add(key); }
  }
  return { all, lit, litStreet };
}

export const TESTS: [string, () => void][] = [
  ['night windows: the same front windows glow at LOD0 and LOD1, and every front lights a street window', () => {
    STREET.forEach((b, i) => {
      const seed = 11 + i;
      const w0 = frontWindows(b, 0, seed), w1 = frontWindows(b, 1, seed);
      expect([...w1.all].sort(), `${b.id} windows`).toEqual([...w0.all].sort());
      expect([...w1.lit].sort(), `${b.id} lit windows`).toEqual([...w0.lit].sort());
      const street = [...w0.all].filter((k) => Number(k.split(',')[0]) < b.floors[0]);
      if (street.length) expect(w0.litStreet.size, `${b.id}: a lit street window`).toBeGreaterThan(0);
    });
  }],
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
  ['the cattle: 20 / 40 / 40 / 60, each inside a pen clear of its fence, the troughs and the others, far off both roads', () => {
    const herd = cattle();
    expect(herd.length).toBe(CATTLE_COUNT[3]);
    expect([...CATTLE_COUNT]).toEqual([20, 40, 40, 60]);
    herd.forEach((s, k) => {
      const col = PEN_COLS.find(([a, b]) => s.x >= a + CATTLE_MARGIN && s.x <= b - CATTLE_MARGIN);
      const row = PEN_ROWS.find(([a, b]) => s.z >= a + CATTLE_MARGIN && s.z <= b - CATTLE_MARGIN);
      expect(col && row, `steer ${k} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)} inside a pen`).toBeTruthy();
      for (const [bx, bz] of [...PEN_TROUGHS, HAY_RACK]) expect(Math.hypot(bx - s.x, bz - s.z)).toBeGreaterThanOrEqual(CATTLE_CLEAR);
      for (let j = 0; j < k; j++) expect(Math.hypot(herd[j].x - s.x, herd[j].z - s.z)).toBeGreaterThanOrEqual(CATTLE_SPACING);
      // a steer reaches 1.4 m from its centre: behind the pens' fences and the barrier, never on the road
      expect(minGap(s.x, s.z, 1.4), `steer ${k}`).toBeGreaterThanOrEqual(12);
      expect(s.hide >= 0 && s.hide <= 2 && s.scale >= 0.9 && s.scale <= 1.08).toBe(true);
    });
    // every hide shows among Low's 20, and at least six of the nine pens hold cattle on Medium
    expect(new Set(herd.slice(0, 20).map((s) => s.hide)).size).toBe(3);
    const pen = (s: { x: number; z: number }) => PEN_COLS.findIndex(([a, b]) => s.x >= a && s.x <= b) * 3 + PEN_ROWS.findIndex(([a, b]) => s.z >= a && s.z <= b);
    expect(new Set(herd.slice(0, 40).map(pen)).size).toBeGreaterThanOrEqual(6);
  }],
  ['the cattle: one InstancedMesh of about 120 triangles a steer on the ground, moved only by a shader uniform', () => {
    const g = cowGeometry();
    const tris = g.index!.count / 3;
    expect(tris).toBeGreaterThanOrEqual(90);
    expect(tris).toBeLessThanOrEqual(130);
    // parts: body, head, horns, tail; the horns span about 1.8 m; the head is ahead of the neck's pivot
    const part = g.getAttribute('aPart'), pos = g.getAttribute('position');
    const zs: number[] = [];
    for (let i = 0; i < part.count; i++) {
      if (part.getX(i) === 2) zs.push(pos.getZ(i));
      if (part.getX(i) === 1) expect(pos.getX(i)).toBeGreaterThan(COW_NECK.x - 0.25);
    }
    expect(new Set(Array.from(part.array as Float32Array)).size).toBe(4);
    expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(1.7);
    g.dispose();
    const loop = tracks()['wildwest-goldspur'];
    const mat = new THREE.MeshBasicMaterial();
    for (const pi of [0, 1, 2, 3]) {
      const im = cattleMesh(loop, pi, mat);
      expect(im.count).toBe(CATTLE_COUNT[pi]);
      expect(im.geometry.getAttribute('aHide').count).toBe(CATTLE_COUNT[pi]);
      expect(im.geometry.getAttribute('aCow').count).toBe(CATTLE_COUNT[pi]);
      const m = new THREE.Matrix4(), p = new THREE.Vector3();
      for (let k = 0; k < im.count; k++) {
        im.getMatrixAt(k, m);
        p.setFromMatrixPosition(m);
        expect(Math.abs(p.y - loop.terrainHeight(p.x, p.z)), `steer ${k} on the ground`).toBeLessThan(0.6);
      }
      im.geometry.dispose();
    }
    // the programs find their anchors in three's own shaders
    const uL = { value: 0 }, uT = { value: 0 };
    const cm = cowMaterial(new THREE.Texture(), uL, uT);
    const sh = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader, defines: {} };
    cm.onBeforeCompile(sh as unknown as THREE.WebGLProgramParametersWithUniforms, null as unknown as THREE.WebGLRenderer);
    expect(sh.uniforms.uTime).toBe(uT);
    expect(sh.uniforms.uLights).toBe(uL);
    for (const k of ['wwCowMove(transformed)', 'wwCowTurn(objectNormal)', 'vCowTint = ', 'aTile']) expect(sh.vertexShader.includes(k), k).toBe(true);
    expect(sh.fragmentShader.includes('vCowTint * mix')).toBe(true);
    const dm = cowDepth(uT);
    const dsh = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader: THREE.ShaderLib.depth.vertexShader, fragmentShader: THREE.ShaderLib.depth.fragmentShader, defines: {} };
    dm.onBeforeCompile(dsh as unknown as THREE.WebGLProgramParametersWithUniforms, null as unknown as THREE.WebGLRenderer);
    expect(dsh.vertexShader.includes('wwCowMove(transformed)')).toBe(true);
    // update() moves the uniform and nothing else: no matrix upload; hidden far from the pens
    const ex = cattleExtra(loop, { shadows: true, preset: PRESETS.high, renderer: null });
    const im = ex.object as THREE.InstancedMesh;
    const v0 = im.instanceMatrix.version;
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(-270, 130, -140);
    ex.update!(12.5, { lights: 0 } as Atmosphere, cam);
    expect(im.instanceMatrix.version).toBe(v0);
    expect(im.visible).toBe(true);
    expect(im.castShadow).toBe(true);
    cam.position.set(400, 130, 400);
    ex.update!(13, { lights: 0 } as Atmosphere, cam);
    expect(im.visible).toBe(false);
    ex.setShadows!(false);
    expect(im.castShadow).toBe(false);
    ex.dispose();
    const med = cattleExtra(loop, { shadows: true, preset: PRESETS.medium, renderer: null });
    expect((med.object as THREE.InstancedMesh).castShadow).toBe(false);
    med.dispose();
    mat.dispose();
  }],
  ['the production extras: only High and Ultra add to Town-Main (LOD0); Low and Medium are as in Tier 1', () => {
    for (const t of both()) {
      const tri = [0, 1, 2, 3].map((p) => townModels(t, p));
      const main0 = tri.map((m) => m.main[0].triangles()), main1 = tri.map((m) => m.main[1].triangles());
      expect(main0[2]).toBe(main0[3]);
      expect(main0[2] - main0[1]).toBeGreaterThan(1500);
      expect(main0[2] - main0[1]).toBeLessThan(5000);
      expect(main1[2]).toBe(main1[1]);
      // laundry is the only new cut-out
      const cut = (p: number) => (tri[p].main[0].bake().cutout?.index?.count ?? 0) / 3;
      expect(cut(2)).toBeGreaterThan(cut(1));
      for (const k of ['north', 'west', 'church'] as const) expect(tri[3][k][0].triangles()).toBe(tri[1][k][0].triangles());
    }
    // where they stand: stairs behind the two-storey buildings (declared), wash lines and boardwalk
    // props clear of both corridors
    expect(STAIR_BUILDINGS.map((b) => b.id).sort()).toEqual(['bank', 'hotel', 'mercantile', 'saloon']);
    for (const b of STAIR_BUILDINGS) {
      const [cx, cz, hx, hz] = stairRect(b);
      expect(minGap(cx, cz, Math.hypot(hx, hz))).toBeGreaterThanOrEqual(DECLARE_GAP);
      for (const t of both()) expect(fixed(t).some((p) => p.kind === 'ww-stairs' && Math.abs(p.x - cx) < 0.1 && Math.abs(p.z - cz) <= hz)).toBe(true);
    }
    for (const [x0, z0, x1, z1] of LAUNDRY) for (let k = 0; k <= 8; k++) {
      expect(minGap(x0 + ((x1 - x0) * k) / 8, z0 + ((z1 - z0) * k) / 8, 0.7), 'wash line').toBeGreaterThanOrEqual(UNDECLARED_GAP);
    }
    for (const [kind, x, z] of WALK_PROPS) {
      expect(Math.abs(x)).toBeGreaterThanOrEqual(WALK_X + 1.4);
      expect(BOARDWALKS.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d), `${kind} at ${x}, ${z} on a deck`).toBe(true);
      expect(minGap(x, z, 0.6), kind).toBeGreaterThanOrEqual(UNDECLARED_GAP);
    }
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
