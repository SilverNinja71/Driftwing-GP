// The city fabric (CITY.md 8.2): every lot's house drawn in 240 x 220 m tiles with a per-block level
// of detail. Per tile an L0 mesh (only its blocks within D0 + 60 m of this route), per 2 x 2 tiles
// an L1 mesh (all their blocks); one far mesh with every lot's L2 strip, always on. Each vertex carries
// aBlock = block * 4 + level, and the look core's material drops the vertices of a level their
// block isn't showing (LOOK.uBlockLod). L1 meshes cast the shadows; L0 and the far mesh cast none.
//
// Building: the far mesh before the first frame, then every tile's L1 and the L0 tiles nearest the
// start first, in 4 ms idle slices. With `test` in the page's query (playtests and measure runs)
// every tile is built before the first frame, so no shot catches a half-built city.
//
// Street blocks (lots.ts `streetBlock(tile)`, for street dress outside a lot block) get their level
// here too: by the camera's distance to their tile, L0 within D0, L1 within D1, else L2.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { fabric, streetBlock, tileBox, tileOf, TILE, TILE_COUNT, type Block, type Lot } from '../lots';
import { Kit } from './kit';
import { house } from './houses';
import { parkedCars, drawCars, drawsCars, carShape, carReach, CAR_CELL, type ParkedCar } from './parked';
import { solid, LOOK } from './materials';
import { D0, lodLevel, SHADOW_ONLY_LAYER, JUMP, canBatch, cityBatch } from './district';

export interface TileState {
  tile: number;
  lots: Lot[];
  /** the ids of the blocks with lots in it, and those built at L0 here */
  blocks: number[];
  l0Blocks: Set<number>;
  l0: THREE.Mesh | null;
  l1: THREE.Mesh | null;
  /** an L1 group's shadow-only copies, one per tile (they share the group's buffers) */
  casters: { mesh: THREE.Mesh; box: [number, number, number, number] }[];
  /** distance from the route's start (build order) */
  start: number;
  /** the plan box round its tiles [x0, x1, z0, z1] */
  box: [number, number, number, number];
}

/** The fabric for one route: its group, its meshes and the stepper that builds them. */
export interface FabricBuild {
  group: THREE.Group;
  far: THREE.Mesh;
  /** the L0 tiles (240 x 220 m) and the L1 groups (2 x 2 tiles) */
  tiles: TileState[];
  groups: TileState[];
  blocks: Block[];
  /** the switch distances [D0, D1] */
  near: number[];
  /** per block id: the level the camera asks for (-1 beyond D1), and the level shown (0, 1, 2) */
  wanted: Int8Array;
  shown: Uint8Array;
  /** per block id: tile jobs still to build at L0 and at L1 (0 when built) */
  l0Left: Int16Array;
  l1Left: Int16Array;
  /** whether a block has L0 on this route */
  hasL0: Uint8Array;
  /** build for up to `ms` milliseconds (at least one job); true when everything is built */
  step(ms: number): boolean;
  readonly done: boolean;
  /** pick every block's level for a camera at (x, z); true when a level changed */
  levels(x: number, z: number): boolean;
  meshes(): THREE.Mesh[];
  setShadows(on: boolean): void;
  dispose(): void;
}

/** The fabric's L0 band: D0, except on Medium, cut from 160 to 120 m (CITY.md 12.5, triangles
 *  cut 2: the hilltop shot was a draw over the fabric's 18). */
export const FABRIC_D0: Record<keyof typeof D0, number> = { ...D0, medium: 120 };

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Distance in plan from (x, z) to a box. */
export function boxDist(x: number, z: number, x0: number, x1: number, z0: number, z1: number) {
  const dx = x < x0 ? x0 - x : x > x1 ? x - x1 : 0, dz = z < z0 ? z0 - z : z > z1 ? z - z1 : 0;
  return Math.sqrt(dx * dx + dz * dz);
}

function meshOf(g: THREE.BufferGeometry, name: string, cast: boolean, receive: boolean): THREE.Mesh {
  g.deleteAttribute('aWide'); // only bay-cut reads it
  const m = new THREE.Mesh(g, solid());
  m.name = name;
  m.matrixAutoUpdate = false;
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

/** A shadow-only copy of triangles [from, to) of g: it shares g's position and index buffers
 *  (no new GPU memory), with its own draw range and bounds, on the layer only the sun's shadow
 *  camera draws. */
export function shadowCopy(g: THREE.BufferGeometry, from: number, to: number, name: string): THREE.Mesh {
  const c = new THREE.BufferGeometry();
  const pos = g.getAttribute('position') as THREE.BufferAttribute, ix = g.index!;
  c.setAttribute('position', pos);
  c.setIndex(ix);
  c.setDrawRange(from * 3, (to - from) * 3);
  const box = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = from * 3; i < to * 3; i++) box.expandByPoint(v.fromBufferAttribute(pos, ix.getX(i)));
  c.boundingBox = box;
  c.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  const m = new THREE.Mesh(c, solid());
  m.name = name;
  m.matrixAutoUpdate = false;
  m.layers.set(SHADOW_ONLY_LAYER);
  m.castShadow = true;
  m.receiveShadow = false;
  return m;
}

/** Tiles per piece along x and z, and the lattice's offset in tiles. */
export type Grouping = { x: number; z: number; ox: number; oz: number };
/** Tiles per L1 piece by preset. */
/** The fabric's L1 reach on Medium: 500 m, not the scenery's 650 (CITY.md 12.5, triangle cut 4). */
export const FABRIC_D1: Partial<Record<keyof typeof D0, number>> = { medium: 500 };
export const L1_GROUP: Record<keyof typeof D0, Grouping> = {
  // 480 x 440 m, the lattice offset a tile each way (the Lantern grid in two pieces, the drop and
  // Painted Row in four)
  low: { x: 2, z: 2, ox: 1, oz: 1 }, medium: { x: 2, z: 2, ox: 1, oz: 1 },
  // 960 x 440 m on High and Ultra, where D1 reaches further (the hilltop in three pieces)
  high: { x: 4, z: 2, ox: 0, oz: 0 }, ultra: { x: 4, z: 2, ox: 0, oz: 0 },
};
/** Tiles per L1 shadow caster (a range of its group's mesh, on its lattice) by preset: 2 x 1,
 *  one tile on High and Ultra (fewer triangles in the shadow pass, where the hilltop's are tight). */
export const L1_CASTER: Record<keyof typeof D0, Grouping> = {
  low: { x: 2, z: 1, ox: 1, oz: 0 }, medium: { x: 2, z: 1, ox: 1, oz: 0 },
  high: { x: 1, z: 1, ox: 0, oz: 0 }, ultra: { x: 1, z: 1, ox: 0, oz: 0 },
};
const groupKey = (t: number, G: Grouping) => Math.floor(((t % TILE.nx) + G.ox) / G.x) + TILE.nx * Math.floor((Math.floor(t / TILE.nx) + G.oz) / G.z);

const boxOf = (tile: number): [number, number, number, number] => { const b = tileBox(tile); return [b.x0, b.x1, b.z0, b.z1]; };

/** Build the fabric's far mesh now and prepare its tiles (built by `step`). */
export function buildFabric(track: Track, ctx: ExtrasContext): FabricBuild {
  const F = fabric(track);
  const near = [FABRIC_D0[ctx.preset.name], FABRIC_D1[ctx.preset.name] ?? ctx.preset.sceneryDistance];
  const group = new THREE.Group();
  group.name = 'bay-fabric';
  const nb = F.blocks.length + 1;

  // blocks within D0 + 60 m of this route get L0
  const hasL0 = new Uint8Array(nb);
  const reach = near[0] + 60;
  for (const b of F.blocks) {
    for (let i = 0; i < track.n; i += 2) {
      if (boxDist(track.x[i], track.z[i], b.x0, b.x1, b.z0, b.z1) < reach) { hasL0[b.id] = 1; break; }
    }
  }

  // tiles (L0) by the tile that holds a lot's centre; L1 groups of 2 x 2 tiles (CITY.md 12.5,
  // draws cut 5: L1 in 480 x 440 m pieces, about a quarter of the draws for the same triangles)
  const sx = track.x[track.startIndex], sz = track.z[track.startIndex];
  const collect = (keyOf: (tile: number) => number, l0: boolean) => {
    const by = new Map<number, TileState>();
    for (const l of F.lots) {
      const key = keyOf(l.tile);
      let t = by.get(key);
      if (!t) {
        const bx = tileBox(l.tile);
        t = { tile: key, lots: [], blocks: [], l0Blocks: new Set(), l0: null, l1: null, casters: [], start: boxDist(sx, sz, bx.x0, bx.x1, bx.z0, bx.z1), box: [bx.x0, bx.x1, bx.z0, bx.z1] };
        by.set(key, t);
      }
      const lb = boxOf(l.tile), b = t.box;
      b[0] = Math.min(b[0], lb[0]); b[1] = Math.max(b[1], lb[1]); b[2] = Math.min(b[2], lb[2]); b[3] = Math.max(b[3], lb[3]);
      t.start = Math.min(t.start, boxDist(sx, sz, ...boxOf(l.tile)));
      t.lots.push(l);
      if (!t.blocks.includes(l.block)) t.blocks.push(l.block);
      if (l0 && hasL0[l.block]) t.l0Blocks.add(l.block);
    }
    return [...by.values()].sort((p, q) => p.start - q.start);
  };
  const tiles = collect((t) => t, true);
  const casterKey = (t: number) => groupKey(t, L1_CASTER[ctx.preset.name]);
  // the parked cars within D0 + 60 m of this route, in their tiles' L0 pieces (shown while the
  // tile's street block is at L0); a tile with cars and no L0 lots gets a piece of its own. Placed
  // by the first L0 job (a fifth of a second), not before the first frame.
  const cars = new Map<number, ParkedCar[]>();
  const placeCars = () => {
    if (!drawsCars(ctx.preset)) return;
    for (const c of parkedCars(track)) {
      let near = false;
      for (let i = 0; i < track.n && !near; i += 2) near = Math.hypot(track.x[i] - c.x, track.z[i] - c.z) < reach;
      if (!near) continue;
      const tile = tileOf(c.x, c.z);
      let list = cars.get(tile);
      if (!list) cars.set(tile, (list = []));
      list.push(c);
    }
    for (const tile of cars.keys()) {
      let t = tiles.find((q) => q.tile === tile);
      if (t?.l0Blocks.size) continue; // its job draws them
      if (!t) {
        const b = boxOf(tile);
        tiles.push((t = { tile, lots: [], blocks: [], l0Blocks: new Set(), l0: null, l1: null, casters: [], start: boxDist(sx, sz, ...b), box: b }));
      }
      jobs.push({ t, level: 0 });
    }
  };
  const groups = collect((t) => groupKey(t, L1_GROUP[ctx.preset.name]), false);
  const l0Left = new Int16Array(nb), l1Left = new Int16Array(nb);
  for (const t of tiles) for (const b of t.l0Blocks) l0Left[b]++;
  for (const g of groups) for (const b of g.blocks) l1Left[b]++;

  // the far mesh: every lot's L2 strip
  const fk = new Kit();
  for (const l of F.lots) house(fk, l, 2);
  const far = meshOf(fk.build(), 'bay-fabric-far', false, false);
  group.add(far);

  // the jobs: every L1 group, then the L0 tiles nearest the start first
  const jobs: { t: TileState | null; level: 0 | 1 }[] = [];
  for (const g of groups) jobs.push({ t: g, level: 1 });
  jobs.push({ t: null, level: 0 }); // the parked cars
  for (const t of tiles) if (t.l0Blocks.size) jobs.push({ t, level: 0 });
  let next = 0;
  let shadows = ctx.shadows;
  /** the reach of the L1 pieces' shadows from the camera: the preset's shadow box and a margin */
  const shadowReach = ctx.preset.shadowExtent + 30;
  const runJob = () => {
    const { t, level } = jobs[next++];
    if (!t) { placeCars(); return; }
    const k = new Kit();
    if (level === 0) {
      for (const l of t.lots) if (t.l0Blocks.has(l.block)) house(k, l, 0);
      const tc = cars.get(t.tile);
      if (tc) { k.block = streetBlock(t.tile); k.level = 0; drawCars(k, track, tc); }
      const m = meshOf(k.build(), `bay-fabric-${t.tile}-L0`, false, shadows);
      m.visible = false;
      group.add(m);
      t.l0 = m;
      for (const b of t.l0Blocks) l0Left[b]--;
      return;
    }
    // an L1 group, its lots tile by tile: each tile's triangles are a range of the index, drawn
    // into the shadow map by a copy on the shadow-only layer (the group's own mesh casts none)
    const ranges: { key: number; from: number; to: number; box: [number, number, number, number] }[] = [];
    const byKey = t.lots.map((l) => ({ l, key: casterKey(l.tile) })).sort((p, q) => p.key - q.key);
    for (const { l, key } of byKey) {
      let r = ranges[ranges.length - 1];
      if (!r || r.key !== key) ranges.push((r = { key, from: k.triangles, to: k.triangles, box: boxOf(l.tile) }));
      const b = boxOf(l.tile);
      r.box = [Math.min(r.box[0], b[0]), Math.max(r.box[1], b[1]), Math.min(r.box[2], b[2]), Math.max(r.box[3], b[3])];
      house(k, l, 1);
      r.to = k.triangles;
    }
    const m = meshOf(k.build(), `bay-fabric-g${t.tile}-L1`, false, shadows);
    m.visible = false;
    group.add(m);
    t.l1 = m;
    for (const r of ranges) {
      if (r.to === r.from) continue;
      const c = shadowCopy(m.geometry, r.from, r.to, `bay-fabric-c${r.key}-L1-shadow`);
      c.castShadow = shadows;
      c.visible = false;
      group.add(c);
      t.casters.push({ mesh: c, box: r.box });
    }
    for (const b of t.blocks) l1Left[b]--;
  };

  const wanted = new Int8Array(nb).fill(-2), shown = new Uint8Array(nb).fill(2);
  const tex = LOOK.uBlockLod.value;
  const table = tex.image.data as Uint8Array;
  // every block (and every tile's street block) starts at the far level
  for (const b of F.blocks) table[b.id] = 2;
  for (let t = 0; t < TILE_COUNT; t++) table[streetBlock(t)] = 2;
  tex.needsUpdate = true;
  const streetWanted = new Int8Array(TILE_COUNT).fill(-2);
  const tileBoxes = Array.from({ length: TILE_COUNT }, (_, t) => tileBox(t));

  const B: FabricBuild = {
    group, far, tiles, groups, blocks: F.blocks, near, wanted, shown, l0Left, l1Left, hasL0,
    get done() { return next >= jobs.length; },
    step(ms: number) {
      const t0 = now();
      while (next < jobs.length) {
        runJob();
        if (now() - t0 >= ms) break;
      }
      return next >= jobs.length;
    },
    levels(x: number, z: number) {
      let changed = false;
      for (const b of F.blocks) {
        const d = boxDist(x, z, b.x0, b.x1, b.z0, b.z1);
        const lvl = lodLevel(d, near, wanted[b.id] === -2 ? -1 : wanted[b.id]);
        wanted[b.id] = lvl;
        let s = lvl < 0 ? 2 : lvl;
        if (s === 0 && (!hasL0[b.id] || l0Left[b.id] > 0)) s = 1;
        if (s === 1 && l1Left[b.id] > 0) s = 2;
        shown[b.id] = s;
        if (table[b.id] !== s) { table[b.id] = s; changed = true; }
      }
      for (let t = 0; t < TILE_COUNT; t++) {
        const bx = tileBoxes[t];
        const lvl = lodLevel(boxDist(x, z, bx.x0, bx.x1, bx.z0, bx.z1), near, streetWanted[t] === -2 ? -1 : streetWanted[t]);
        streetWanted[t] = lvl;
        const s = lvl < 0 ? 2 : lvl, id = streetBlock(t);
        if (table[id] !== s) { table[id] = s; changed = true; }
      }
      for (const t of tiles) {
        if (!t.l0) continue;
        // a piece with lots shows while one of them is at L0 (its cars then too, while their street
        // block is); one with only cars while their street block is
        let any0 = !t.l0Blocks.size && table[streetBlock(t.tile)] === 0;
        for (const b of t.blocks) if (shown[b] === 0) any0 = true;
        t.l0.visible = any0;
      }
      for (const g of groups) {
        if (!g.l1) continue;
        // drawn while one of its blocks shows L1 (a piece whose near blocks all show L0 draws
        // nothing: all its vertices would drop); its shadow copies while one is within D1 (the
        // L1 shapes cast the L0 houses' shadows too)
        let any1 = false, show1 = false;
        for (const b of g.blocks) {
          if (wanted[b] === 0 || wanted[b] === 1) any1 = true;
          if (shown[b] === 1) show1 = true;
        }
        g.l1.visible = show1;
        // shadows only from the tiles under the sun's shadow box round the camera: the rest fall
        // outside it, but their bounding spheres could still put them in the shadow pass
        for (const c of g.casters) c.mesh.visible = shadows && any1 && boxDist(x, z, c.box[0], c.box[1], c.box[2], c.box[3]) < shadowReach;
      }
      if (changed) tex.needsUpdate = true;
      return changed;
    },
    meshes() {
      const out: THREE.Mesh[] = [far];
      for (const g of groups) if (g.l1) out.push(g.l1);
      for (const g of groups) for (const c of g.casters) out.push(c.mesh);
      for (const t of tiles) if (t.l0) out.push(t.l0);
      return out;
    },
    setShadows(on: boolean) {
      shadows = on;
      for (const g of groups) {
        if (g.l1) g.l1.receiveShadow = on;
        for (const c of g.casters) { c.mesh.castShadow = on; if (!on) c.mesh.visible = false; }
      }
      for (const t of tiles) if (t.l0) t.l0.receiveShadow = on;
    },
    dispose() {
      for (const m of B.meshes()) m.geometry.dispose();
    },
  };
  return B;
}


// ------------------------------------------------------------------------- one batched draw

/** Upper bounds of one lot's house (vertices, indices) at L0, L1 and L2 (measured 271/405,
 *  76/114, 11/15); the batch grows if a house outgrows them. */
const PER_LOT = [[290, 430], [82, 122], [12, 17]];
/** Room for this many parked cars before the batch grows. */
const CAR_ROOM = 1000;

/**
 * The fabric in the city's batch (district.ts CityBatch; with WEBGL_multi_draw): per block an
 * instance for each level it has (L2 for every block, built before the first frame; L1; L0 within
 * D0 + 60 m of the route) and per 100 m cell one for its parked cars (shown within carReach).
 * It shows the level each block shows (so the block table drops nothing), each block culled on
 * its own: the main pass draws them all in the batch's one call. Shadows as the tiles' copies cast them: the shadow pass shows
 * only the L1 instances of blocks within D1 whose caster box is under the shadow box's reach.
 */
export function buildFabricBatched(track: Track, ctx: ExtrasContext): FabricBuild {
  const { batch, owner } = cityBatch(ctx)!;
  const F = fabric(track);
  const near = [FABRIC_D0[ctx.preset.name], FABRIC_D1[ctx.preset.name] ?? ctx.preset.sceneryDistance];
  const group = new THREE.Group();
  group.name = 'bay-fabric';
  const nb = F.blocks.length + 1;
  const hasL0 = new Uint8Array(nb);
  const reach = near[0] + 60;
  for (const b of F.blocks) {
    for (let i = 0; i < track.n; i += 2) {
      if (boxDist(track.x[i], track.z[i], b.x0, b.x1, b.z0, b.z1) < reach) { hasL0[b.id] = 1; break; }
    }
  }
  const lotsOf = new Map<number, Lot[]>();
  for (const l of F.lots) {
    let list = lotsOf.get(l.block);
    if (!list) lotsOf.set(l.block, (list = []));
    list.push(l);
  }
  // the room: every lot at L1 and L2, the L0 blocks' lots at L0, and the cars
  let v = 0, ix = 0;
  for (const l of F.lots) {
    v += PER_LOT[1][0] + PER_LOT[2][0]; ix += PER_LOT[1][1] + PER_LOT[2][1];
    if (hasL0[l.block]) { v += PER_LOT[0][0]; ix += PER_LOT[0][1]; }
  }
  const car = carShape();
  v += CAR_ROOM * car.getAttribute('position').count; ix += CAR_ROOM * car.index!.count;
  car.dispose();
  batch.reserve(v, ix, nb * 3 + TILE_COUNT);
  const bm = batch.mesh;
  if (owner) group.add(bm);
  const add = (g: THREE.BufferGeometry) => batch.add(g);
  // instance ids: per block and level (block * 4 + level), per 100 m cell its cars
  const inst = new Int32Array(nb * 4).fill(-1);
  const carCells: { id: number; box: [number, number, number, number]; on: boolean }[] = [];
  const carsReach = carReach(ctx.preset);
  const blockKit = (b: number, level: 0 | 1 | 2) => {
    const k = new Kit();
    for (const l of lotsOf.get(b) ?? []) house(k, l, level);
    return k;
  };
  // L2 now (the far level), then the jobs: L1 for every block, the cars, L0 nearest the start first
  for (const b of F.blocks) { const k = blockKit(b.id, 2); if (k.triangles) inst[b.id * 4 + 2] = add(k.build()); }
  const sx = track.x[track.startIndex], sz = track.z[track.startIndex];
  const byStart = [...F.blocks].sort((p, q) => boxDist(sx, sz, p.x0, p.x1, p.z0, p.z1) - boxDist(sx, sz, q.x0, q.x1, q.z0, q.z1));
  const jobs: (() => void)[] = [];
  const l0Left = new Int16Array(nb), l1Left = new Int16Array(nb);
  for (const b of byStart) {
    l1Left[b.id] = 1;
    jobs.push(() => { const k = blockKit(b.id, 1); if (k.triangles) inst[b.id * 4 + 1] = add(k.build()); l1Left[b.id] = 0; });
  }
  jobs.push(() => {
    if (!drawsCars(ctx.preset)) return;
    // the cars within reach (+ 20 m) of the route, per 100 m cell
    const cars = new Map<string, ParkedCar[]>();
    for (const c of parkedCars(track)) {
      let close = false;
      for (let i = 0; i < track.n && !close; i += 2) close = Math.hypot(track.x[i] - c.x, track.z[i] - c.z) < carsReach + 20;
      if (!close) continue;
      const key = `${Math.floor(c.x / CAR_CELL)},${Math.floor(c.z / CAR_CELL)}`;
      let list = cars.get(key);
      if (!list) cars.set(key, (list = []));
      list.push(c);
    }
    for (const [key, list] of cars) jobs.push(() => {
      const k = new Kit();
      drawCars(k, track, list); // block 0: the table never drops them
      const [cx, cz] = key.split(',').map(Number);
      carCells.push({ id: add(k.build()), box: [cx * CAR_CELL, (cx + 1) * CAR_CELL, cz * CAR_CELL, (cz + 1) * CAR_CELL], on: false });
    });
  });
  for (const b of byStart) {
    if (!hasL0[b.id]) continue;
    l0Left[b.id] = 1;
    jobs.push(() => { const k = blockKit(b.id, 0); if (k.triangles) inst[b.id * 4] = add(k.build()); l0Left[b.id] = 0; });
  }
  let next = 0;
  let shadows = ctx.shadows;
  const shadowReach = ctx.preset.shadowExtent + 30;
  // the caster boxes the tiles' copies would have (the shadows' reach is judged by them)
  const G = L1_CASTER[ctx.preset.name];
  const casterBox = new Map<number, [number, number, number, number]>();
  for (let t = 0; t < TILE_COUNT; t++) {
    const key = groupKey(t, G), b = boxOf(t), c = casterBox.get(key);
    casterBox.set(key, c ? [Math.min(c[0], b[0]), Math.max(c[1], b[1]), Math.min(c[2], b[2]), Math.max(c[3], b[3])] : b);
  }
  const blockCaster = F.blocks.map((b) => casterBox.get(groupKey(b.tile, G))!);

  const wanted = new Int8Array(nb).fill(-2), shown = new Uint8Array(nb).fill(2);
  const casts = new Uint8Array(nb);
  const tex = LOOK.uBlockLod.value;
  const table = tex.image.data as Uint8Array;
  for (const b of F.blocks) table[b.id] = 2;
  for (let t = 0; t < TILE_COUNT; t++) table[streetBlock(t)] = 2;
  tex.needsUpdate = true;
  const streetWanted = new Int8Array(TILE_COUNT).fill(-2);
  const tileBoxes = Array.from({ length: TILE_COUNT }, (_, t) => tileBox(t));
  /** show the main pass's instances (or, for the shadow pass, the casting L1s only) */
  const show = (forShadow: boolean) => {
    for (const b of F.blocks) {
      for (let lvl = 0; lvl < 3; lvl++) {
        const id = inst[b.id * 4 + lvl];
        if (id < 0) continue;
        bm.setVisibleAt(id, forShadow ? lvl === 1 && casts[b.id] === 1 : shown[b.id] === lvl);
      }
    }
    for (const c of carCells) bm.setVisibleAt(c.id, !forShadow && c.on);
  };
  batch.clients.push(show);

  const B: FabricBuild = {
    group, far: bm, tiles: [], groups: [], blocks: F.blocks, near, wanted, shown, l0Left, l1Left, hasL0,
    get done() { return next >= jobs.length; },
    step(ms: number) {
      const t0 = now();
      while (next < jobs.length) {
        jobs[next++]();
        if (now() - t0 >= ms) break;
      }
      return next >= jobs.length;
    },
    levels(x: number, z: number) {
      let changed = false;
      for (const [i, b] of F.blocks.entries()) {
        const d = boxDist(x, z, b.x0, b.x1, b.z0, b.z1);
        const lvl = lodLevel(d, near, wanted[b.id] === -2 ? -1 : wanted[b.id]);
        wanted[b.id] = lvl;
        let s = lvl < 0 ? 2 : lvl;
        if (s === 0 && (!hasL0[b.id] || l0Left[b.id] > 0)) s = 1;
        if (s === 1 && l1Left[b.id] > 0) s = 2;
        shown[b.id] = s;
        if (table[b.id] !== s) { table[b.id] = s; changed = true; }
        const c = blockCaster[i];
        casts[b.id] = shadows && (lvl === 0 || lvl === 1) && boxDist(x, z, c[0], c[1], c[2], c[3]) < shadowReach ? 1 : 0;
      }
      for (let t = 0; t < TILE_COUNT; t++) {
        const bx = tileBoxes[t];
        const lvl = lodLevel(boxDist(x, z, bx.x0, bx.x1, bx.z0, bx.z1), near, streetWanted[t] === -2 ? -1 : streetWanted[t]);
        streetWanted[t] = lvl;
        const s = lvl < 0 ? 2 : lvl, id = streetBlock(t);
        if (table[id] !== s) { table[id] = s; changed = true; }
      }
      for (const c of carCells) c.on = boxDist(x, z, c.box[0], c.box[1], c.box[2], c.box[3]) < carsReach;
      show(false);
      if (changed) tex.needsUpdate = true;
      return changed;
    },
    meshes() { return [bm]; },
    setShadows(on: boolean) {
      shadows = on;
      if (owner) batch.setShadows(on);
    },
    dispose() { if (owner) bm.dispose(); },
  };
  return B;
}

/** The fabric's extra for a route. */
export function fabricExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  const B = canBatch(ctx) ? buildFabricBatched(track, ctx) : buildFabric(track, ctx);
  const test = typeof location !== 'undefined' && location.search.includes('test');
  let stop = () => {};
  if (test) B.step(Infinity);
  else if (typeof window !== 'undefined') {
    // 4 ms idle slices until every tile is built
    const w = window;
    const idle = typeof w.requestIdleCallback === 'function';
    let handle: number | null = null, disposed = false;
    const later = () => (idle ? w.requestIdleCallback(tick, { timeout: 100 }) : w.setTimeout(tick, 16));
    const tick = () => {
      handle = null;
      if (disposed || B.step(4)) return;
      handle = later();
    };
    handle = later();
    stop = () => {
      disposed = true;
      if (handle === null) return;
      if (idle) w.cancelIdleCallback(handle); else w.clearTimeout(handle);
      handle = null;
    };
  }
  return [fabricExtra(B, stop)];
}

const _cam = new THREE.Vector3();

/** The extra that picks the blocks' levels every 0.25 s and on a camera jump (no allocation). */
export function fabricExtra(B: FabricBuild, stop: () => void = () => {}): CityExtra {
  let next = -1, lx = Infinity, lz = Infinity;
  return {
    object: B.group,
    update(time: number, _atm, camera: THREE.Camera) {
      camera.getWorldPosition(_cam);
      // every 0.25 s, and at once when the camera jumps (a cut, the race's start)
      if (time >= next || time < next - 1 || Math.abs(_cam.x - lx) + Math.abs(_cam.z - lz) > JUMP) {
        next = time + 0.25;
        lx = _cam.x; lz = _cam.z;
        B.levels(_cam.x, _cam.z);
      }
    },
    setShadows(on: boolean) { B.setShadows(on); },
    dispose() { stop(); B.dispose(); },
  };
}
