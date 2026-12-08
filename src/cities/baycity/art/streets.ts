// The bay city's streets (CITY.md sections 8.3, 8.4 and 8.6): the lamp posts and palms (props.ts
// draws their shapes), the lamps' halos and road pools, the Cable Drop's rails, and granite kerbs
// and cast-iron bollards on every `none` barrier zone (Painted Row is in landmarkExtras now). The
// street furniture (posts, palms, rails, kerbs, bollards) is merged in two cells, always on (CITY.md
// 12.5: the Lantern grid drew it in seven, now two; the hilltop one), casting no shadow of its own:
// the posts' and palms' shadows come from copies of them alone, in the 400 m cells they were drawn
// in before, that only the sun's shadow camera draws. Rails, kerbs and bollards cast none, as before.

import * as THREE from 'three';
import type { Track, GroundHit } from '../../../world/track';
import type { PropItem } from '../../../world/propsLayout';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { Kit, type V3 } from './kit';
import { ATLAS_CELL } from './atlas';
import { glowFor } from './glow';
import { solid } from './materials';
import { drawProps } from './props';
import { placeProps } from '../../../world/propsLayout';
import { SHADOW_ONLY_LAYER, cityBatch, type CityBatch } from './district';
import { lampPosts, LAMP_HEADS, headWorld, wetAt, onDressedSpan, sampleAt } from '../lamps';

/** The street furniture's two main cells: the hills north of z -400 and east of x 0 (Lantern's
 *  hilltop, where the view takes in little else of it), and everything else (the waterfront, the
 *  west, the viewpoint). */
export const FURNITURE_CELL = { northOf: -400, eastOf: 0 };
export const furnitureKey = (x: number, z: number) => (z >= FURNITURE_CELL.northOf && x >= FURNITURE_CELL.eastOf ? 'hills' : 'city');
export const LAMP_HALO = '#ffc48a';
/** The Cable Drop's rails: Lantern s 2,590-2,918, then across the plaza to the turntable. */
export const RAILS = { from: 2590, to: 2899, turntable: [300, -632] as [number, number], turntableR: 6, tracks: [-2.3, 2.3], gauge: 1.07, rail: 0.07, slot: 0.03, lift: 0.03 };
export const BOLLARD = { spacing: 6, w: 0.25, h: 0.9, colour: '#2f3438' };
export const KERB = { w: 0.3, h: 0.15, colour: '#a8a49c' };

/** The road's surface height at sample i and lateral offset lat (bank included). */
export function roadSurface(t: Track, i: number, lat: number): number {
  return t.y[i] - Math.tan(t.bank[i]) * lat;
}

/** A pool's placement on the road's plane at sample i, lateral lat: yaw along the road, pitch
 *  from the grade, roll from the bank (glow.pool's conventions). */
export function poolPose(t: Track, i: number, lat: number) {
  return {
    x: t.x[i] + t.rx[i] * lat, y: roadSurface(t, i, lat), z: t.z[i] + t.rz[i] * lat,
    yaw: Math.atan2(t.tx[i], t.tz[i]), pitch: Math.atan(t.grade[i]), roll: -t.bank[i],
  };
}

/** Add every lamp post's head halos and road pool to the track's glow batch. */
export function addLampLights(t: Track): number {
  const glow = glowFor(t);
  let n = 0;
  for (const p of lampPosts(t)) {
    for (const h of LAMP_HEADS[p.kind]) {
      const [x, y, z] = headWorld(p, h);
      glow.halo(x, y, z, h.halo, LAMP_HALO);
    }
    const q = poolPose(t, p.i, p.side * (t.halfW[p.i] - 2.5));
    glow.pool(q.x, q.y, q.z, 5, p.colour, q.yaw, 1.6, q.pitch, q.roll);
    n++;
  }
  return n;
}

/** A flat strip quad facing up (whatever the corner order). */
function flatQuad(k: Kit, a: V3, b: V3, c: V3, d: V3) {
  const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  if (ny >= 0) k.quad(a, b, c, d); else k.quad(d, c, b, a);
}

/** The strips of one rail track (two rails and the cable slot), laterals relative to `c`. */
const STRIPS = (c: number) => [
  { l: c - RAILS.gauge / 2, w: RAILS.rail, col: '#8f9499' },
  { l: c, w: RAILS.slot, col: '#1e2124' },
  { l: c + RAILS.gauge / 2, w: RAILS.rail, col: '#8f9499' },
];

/** The Cable Drop's rails into k: on the road from the Track samples, then across the plaza. */
export function cableRails(t: Track, k: Kit): void {
  const a = sampleAt(t, RAILS.from), b = sampleAt(t, RAILS.to);
  const P = (j: number, l: number): V3 => [t.x[j] + t.rx[j] * l, roadSurface(t, j, l) + RAILS.lift, t.z[j] + t.rz[j] * l];
  for (const c of RAILS.tracks) for (const s of STRIPS(c)) {
    k.paint(ATLAS_CELL.rails, s.col);
    for (let i = a; i < b; i++) flatQuad(k, P(i, s.l - s.w / 2), P(i, s.l + s.w / 2), P(i + 1, s.l + s.w / 2), P(i + 1, s.l - s.w / 2));
  }
  // across the plaza: straight to the turntable's rim, on the ground (the road where it crosses it)
  const [tx, tz] = RAILS.turntable;
  const hit: GroundHit = { y: 0, nx: 0, ny: 1, nz: 0, surface: 'asphalt', onRoad: true, index: 0, lat: 0 };
  let hint = b;
  const groundY = (x: number, z: number) => {
    const g = t.ground(x, z, hint, hit);
    hint = g.index;
    return g.onRoad ? g.y : Math.max(g.y, t.terrainHeight(x, z));
  };
  const dx0 = tx - t.x[b], dz0 = tz - t.z[b], L0 = Math.hypot(dx0, dz0);
  const ux = dx0 / L0, uz = dz0 / L0;
  // the leg's own right, signed to agree with the road's right at the start
  const sg = -uz * t.rx[b] + ux * t.rz[b] >= 0 ? 1 : -1;
  const rx = -uz * sg, rz = ux * sg;
  for (const c of RAILS.tracks) {
    const x0 = t.x[b] + t.rx[b] * c, z0 = t.z[b] + t.rz[b] * c;
    const x1 = tx - ux * RAILS.turntableR + rx * c, z1 = tz - uz * RAILS.turntableR + rz * c;
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 2));
    const px = -(z1 - z0) / L, pz = (x1 - x0) / L; // across this leg
    const ys: number[] = [];
    for (let j = 0; j <= n; j++) ys.push(groundY(x0 + ((x1 - x0) * j) / n, z0 + ((z1 - z0) * j) / n));
    const Q = (jj: number, l: number): V3 => {
      const f = jj / n;
      return [x0 + (x1 - x0) * f + px * l, ys[jj] + RAILS.lift + 0.02, z0 + (z1 - z0) * f + pz * l];
    };
    for (const s of STRIPS(0)) {
      k.paint(ATLAS_CELL.rails, s.col);
      for (let j = 0; j < n; j++) flatQuad(k, Q(j, s.l - s.w / 2), Q(j, s.l + s.w / 2), Q(j + 1, s.l + s.w / 2), Q(j + 1, s.l - s.w / 2));
    }
  }
}

/** The `none` barrier zones of a route (race distance). */
export function openZones(t: Track): { from: number; to: number }[] {
  return (t.def.barrierZones ?? []).filter((z) => z.kind === 'none').map((z) => ({ from: z.from, to: z.to }));
}

/** Kerbs along the corridor's edge and bollards on the wall line of every `none` zone, into the
 *  cell kits. Returns the bollards' positions. */
export function kerbsAndBollards(t: Track, kitAt: (x: number, z: number) => Kit): { x: number; z: number; y: number }[] {
  const bollards: { x: number; z: number; y: number }[] = [];
  const last = t.closed ? t.n : t.n - 1;
  for (const zone of openZones(t)) {
    const a = Math.max(0, Math.round(zone.from / t.ds)), b = Math.min(last, Math.round(zone.to / t.ds));
    for (const side of [-1, 1] as const) {
      // kerbs: a granite strip just outside the corridor, its face toward the road
      for (let i = a; i + 2 <= b; i += 2) {
        const i0 = t.idx(i), i1 = t.idx(i + 2);
        if (onDressedSpan(t, i * t.ds, 2)) continue;
        const k = kitAt(t.x[i0], t.z[i0]);
        k.paint(ATLAS_CELL.kerb, KERB.colour);
        const e0 = t.halfW[i0] + t.shoulder, e1 = t.halfW[i1] + t.shoulder;
        const P = (j: number, l: number, dy: number): V3 => [t.x[j] + t.rx[j] * l * side, roadSurface(t, j, l * side) + dy, t.z[j] + t.rz[j] * l * side];
        flatQuad(k, P(i0, e0, KERB.h), P(i0, e0 + KERB.w, KERB.h), P(i1, e1 + KERB.w, KERB.h), P(i1, e1, KERB.h));
        // the face toward the road; (A, B, C)'s horizontal normal is (-uz, ux) along A-B = (ux, uz)
        const A = P(i0, e0, -0.1), B = P(i1, e1, -0.1), C = P(i1, e1, KERB.h), D = P(i0, e0, KERB.h);
        const ux = B[0] - A[0], uz = B[2] - A[2];
        const toward = -uz * -side * t.rx[i0] + ux * -side * t.rz[i0] >= 0;
        if (toward) k.quad(A, B, C, D); else k.quad(D, C, B, A);
      }
      // bollards every 6 m on the wall line
      const step = Math.max(1, Math.round(BOLLARD.spacing / t.ds));
      for (let i = a + (side === 1 ? Math.floor(step / 2) : 0); i <= b; i += step) {
        const j = t.idx(i);
        if (onDressedSpan(t, i * t.ds, 2)) continue;
        const off = t.wallOffset(j) * side;
        const x = t.x[j] + t.rx[j] * off, z = t.z[j] + t.rz[j] * off;
        if (wetAt(t, x, z)) continue;
        const y = Math.min(roadSurface(t, j, off), t.terrainHeight(x, z)) - 0.05;
        const k = kitAt(x, z);
        k.paint(ATLAS_CELL.plain, BOLLARD.colour);
        k.box(x, y + BOLLARD.h / 2, z, BOLLARD.w, BOLLARD.h, BOLLARD.w, Math.atan2(t.tx[j], t.tz[j]), true);
        bollards.push({ x, z, y });
      }
    }
  }
  return bollards;
}

/** Kits by key, made on first use. */
function kitCells(keyOf: (x: number, z: number) => string) {
  const cells = new Map<string, Kit>();
  const kitAt = (x: number, z: number) => {
    const key = keyOf(x, z);
    let k = cells.get(key);
    if (!k) cells.set(key, (k = new Kit()));
    return k;
  };
  return { cells, kitAt };
}

/** The street furniture of a route as kits per furniture cell: the rails, kerbs and bollards,
 *  and the lamp posts and palms of `props` (placeProps' items). */
export function streetKits(t: Track, props: PropItem[] = [], keyOf: (x: number, z: number) => string = furnitureKey): Map<string, Kit> {
  const { cells, kitAt } = kitCells(keyOf);
  drawProps(props, kitAt);
  if (t.def.id === 'baycity-lantern') {
    const i = sampleAt(t, (RAILS.from + RAILS.to) / 2);
    cableRails(t, kitAt(t.x[i], t.z[i]));
  }
  kerbsAndBollards(t, kitAt);
  return cells;
}

/** The cells of the posts' and palms' shadow-only copies: 400 m, as their meshes' were. */
export const PROP_SHADOW_CELL = 400;

/** The posts' and palms' shadow-only copies, per PROP_SHADOW_CELL cell. */
export function propShadowKits(props: PropItem[]): Map<string, Kit> {
  const { cells, kitAt } = kitCells(cell400);
  drawProps(props, kitAt);
  return cells;
}

const cell400 = (x: number, z: number) => `${Math.floor(x / PROP_SHADOW_CELL)},${Math.floor(z / PROP_SHADOW_CELL)}`;

/** The street furniture in the city's batch (with WEBGL_multi_draw): per 400 m cell an instance
 *  of everything (drawn in the main pass) and one of the posts and palms alone (in the shadow
 *  pass), each culled on its own. */
function furnitureBatched(track: Track, props: PropItem[], ctx: ExtrasContext, batch: CityBatch, owner: boolean): CityExtra {
  const main: number[] = [], cast: number[] = [];
  for (const k of streetKits(track, props, cell400).values()) if (k.triangles) main.push(batch.add(k.build()));
  for (const k of propShadowKits(props).values()) if (k.triangles) cast.push(batch.add(k.build()));
  let shadows = ctx.shadows;
  const show = (forShadow: boolean) => {
    for (const id of main) batch.mesh.setVisibleAt(id, !forShadow);
    for (const id of cast) batch.mesh.setVisibleAt(id, forShadow && shadows);
  };
  batch.clients.push(show);
  show(false);
  const group = new THREE.Group();
  group.name = 'bay-streets';
  if (owner) group.add(batch.mesh);
  return {
    object: group,
    setShadows(on: boolean) { shadows = on; if (owner) batch.setShadows(on); },
    dispose() { if (owner) batch.mesh.dispose(); },
  };
}

/** The street furniture's extra: its main meshes and the props' shadow copies (in the city's
 *  batch where the renderer has multi-draw). */
export function furnitureExtra(track: Track, ctx: ExtrasContext): CityExtra {
  const props = placeProps(track);
  const cb = cityBatch(ctx);
  if (cb) return furnitureBatched(track, props, ctx, cb.batch, cb.owner);
  const group = new THREE.Group();
  group.name = 'bay-streets';
  const geos: THREE.BufferGeometry[] = [];
  const casters: THREE.Mesh[] = [];
  const mesh = (k: Kit, name: string) => {
    const g = k.build();
    g.deleteAttribute('aWide'); // only bay-cut reads it
    geos.push(g);
    const m = new THREE.Mesh(g, solid());
    m.name = name;
    m.matrixAutoUpdate = false;
    group.add(m);
    return m;
  };
  for (const [key, k] of streetKits(track, props)) {
    if (k.triangles === 0) continue;
    const m = mesh(k, `streets-${key}`);
    m.castShadow = false;
    m.receiveShadow = ctx.shadows;
  }
  for (const [key, k] of propShadowKits(props)) {
    if (k.triangles === 0) continue;
    const m = mesh(k, `props-${key}-shadow`);
    m.layers.set(SHADOW_ONLY_LAYER);
    m.castShadow = true;
    m.visible = ctx.shadows;
    casters.push(m);
  }
  return {
    object: group,
    setShadows(on: boolean) {
      for (const m of group.children as THREE.Mesh[]) if (!casters.includes(m)) m.receiveShadow = on;
      for (const m of casters) m.visible = on;
    },
    dispose() { for (const g of geos) g.dispose(); },
  };
}

export function streetExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  if (!track.def.id.startsWith('baycity-')) return [];
  addLampLights(track);
  return [furnitureExtra(track, ctx)];
}
