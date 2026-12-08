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
import { fabric, streetBlock, tileBox, TILE, TILE_COUNT, type Block, type Lot } from '../lots';
import { Kit } from './kit';
import { house } from './houses';
import { solid, LOOK } from './materials';
import { D0, lodLevel } from './district';

export interface TileState {
  tile: number;
  lots: Lot[];
  /** the ids of the blocks with lots in it, and those built at L0 here */
  blocks: number[];
  l0Blocks: Set<number>;
  l0: THREE.Mesh | null;
  l1: THREE.Mesh | null;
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

/** Tiles per L1 piece, along x and z. */
/** The fabric's L1 reach on Medium: 500 m, not the scenery's 650 (CITY.md 12.5, triangle cut 4). */
export const FABRIC_D1: Partial<Record<keyof typeof D0, number>> = { medium: 500 };
export const L1_GROUP = { x: 2, z: 1 };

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
        t = { tile: key, lots: [], blocks: [], l0Blocks: new Set(), l0: null, l1: null, start: boxDist(sx, sz, bx.x0, bx.x1, bx.z0, bx.z1), box: [bx.x0, bx.x1, bx.z0, bx.z1] };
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
  const groups = collect((t) => Math.floor((t % TILE.nx) / L1_GROUP.x) + TILE.nx * Math.floor(Math.floor(t / TILE.nx) / L1_GROUP.z), false);
  const l0Left = new Int16Array(nb), l1Left = new Int16Array(nb);
  for (const t of tiles) for (const b of t.l0Blocks) l0Left[b]++;
  for (const g of groups) for (const b of g.blocks) l1Left[b]++;

  // the far mesh: every lot's L2 strip
  const fk = new Kit();
  for (const l of F.lots) house(fk, l, 2);
  const far = meshOf(fk.build(), 'bay-fabric-far', false, false);
  group.add(far);

  // the jobs: every L1 group, then the L0 tiles nearest the start first
  const jobs: { t: TileState; level: 0 | 1 }[] = [];
  for (const g of groups) jobs.push({ t: g, level: 1 });
  for (const t of tiles) if (t.l0Blocks.size) jobs.push({ t, level: 0 });
  let next = 0;
  let shadows = ctx.shadows;
  /** the reach of the L1 pieces' shadows from the camera: the preset's shadow box and a margin */
  const shadowReach = ctx.preset.shadowExtent + 30;
  const runJob = () => {
    const { t, level } = jobs[next++];
    const k = new Kit();
    for (const l of t.lots) if (level === 1 || t.l0Blocks.has(l.block)) house(k, l, level);
    const m = meshOf(k.build(), level === 1 ? `bay-fabric-g${t.tile}-L1` : `bay-fabric-${t.tile}-L0`, level === 1 && shadows, shadows);
    m.visible = false;
    group.add(m);
    if (level === 1) { t.l1 = m; for (const b of t.blocks) l1Left[b]--; } else { t.l0 = m; for (const b of t.l0Blocks) l0Left[b]--; }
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
        let any0 = false;
        for (const b of t.blocks) if (shown[b] === 0) any0 = true;
        t.l0.visible = any0;
      }
      for (const g of groups) {
        if (!g.l1) continue;
        let any1 = false;
        for (const b of g.blocks) if (wanted[b] === 0 || wanted[b] === 1) any1 = true;
        g.l1.visible = any1;
        // shadows only from the L1 pieces under the sun's shadow box round the camera: the rest
        // fall outside it, but their bounding spheres (480 x 220 m) still put them in the shadow
        // pass (the row-medium shot: 78 k of the city's 262 k triangles)
        g.l1.castShadow = shadows && boxDist(x, z, g.box[0], g.box[1], g.box[2], g.box[3]) < shadowReach;
      }
      if (changed) tex.needsUpdate = true;
      return changed;
    },
    meshes() {
      const out: THREE.Mesh[] = [far];
      for (const g of groups) if (g.l1) out.push(g.l1);
      for (const t of tiles) if (t.l0) out.push(t.l0);
      return out;
    },
    setShadows(on: boolean) {
      shadows = on;
      for (const g of groups) if (g.l1) { g.l1.castShadow = on; g.l1.receiveShadow = on; }
      for (const t of tiles) if (t.l0) t.l0.receiveShadow = on;
    },
    dispose() {
      for (const m of B.meshes()) m.geometry.dispose();
    },
  };
  return B;
}


/** The fabric's extra for a route. */
export function fabricExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  const B = buildFabric(track, ctx);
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

/** The extra that picks the blocks' levels every 0.25 s (no allocation). */
export function fabricExtra(B: FabricBuild, stop: () => void = () => {}): CityExtra {
  let next = -1;
  return {
    object: B.group,
    update(time: number, _atm, camera: THREE.Camera) {
      if (time >= next || time < next - 1) {
        next = time + 0.25;
        camera.getWorldPosition(_cam);
        B.levels(_cam.x, _cam.z);
      }
    },
    setShadows(on: boolean) { B.setShadows(on); },
    dispose() { stop(); B.dispose(); },
  };
}
