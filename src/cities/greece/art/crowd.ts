// The crowd figures (CITY.md 8.3): one InstancedMesh in the shared material, at the route's crowd
// spots and the contract's automatic ones (start and finish 1, the gate lip 0.8, every ramp lip 0.7,
// both sides). round(12 x size) figures per spot, in a band 4-9 m beyond the corridor edge on the
// spot's side, facing the road; a figure whose ground fails moves 2 m outward, up to three times,
// else it is dropped. The theatre spot sits on the cavea's lower treads, the temple spot stands on
// the cape platform's paving. Spots more than 250 m from the camera are hidden (re-sorted every
// 0.25 s). Tier 1's figures stand still, arms raised.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import { routePlacements } from '../../../world/placements';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { kit } from '../kit';
import { corridorGap } from '../harbour';
import { roadTrack, ROAD_IDS } from '../roadGrid';
import { SITE_MASKS, PLATFORMS, THEATRE } from '../places';
import { CHECK_KINDS } from '../sites';
import { Baker, CELL } from './geo';
import { greekMaterial, GR_U } from './material';
import { hash } from './orders';

/** Clothing colours (white, Aegean blue, straw, terracotta, olive). */
export const CROWD_COLOURS = ['#f4f1ea', '#1f5fa8', '#d9a560', '#b75b3a', '#7f8c68'];

/** The band figures stand in (m beyond the corridor edge), the outward step and how many steps. */
export const CROWD_BAND = { near: 4, far: 9, step: 2, steps: 3, hide: 250, resort: 0.25, glide: 12.6, drop: 8 };

/** The theatre's tread bands (LANDMARKS 3.4): the first at r 13.2, each 2.1 m deep. */
export const TREADS = { r0: 13.2, depth: 2.1, bands: 6, stairEvery: 8, segs: 40 };

/** The Temple of Helios' stylobate on the cape platform (CITY.md 7.4): half length, half width, yaw. */
export const TEMPLE = { x: -1960, z: -258, halfL: 23.35, halfW: 10.1, yaw: 0.175 };

export type SpotKind = 'road' | 'theatre' | 'temple';
export interface CrowdSpot { s: number; side: 1 | -1 | 0; size: number; kind: SpotKind; auto: boolean }
export interface Figure { x: number; y: number; z: number; rot: number; seated: boolean; spot: number; colour: number; scale: number }

/** The special spots: the theatre (start) crowds and the temple (finish) crowd. */
const SPECIAL: Record<string, Record<number, SpotKind>> = {
  'greece-helios': { 52: 'theatre', 3246: 'temple' },
  'greece-akropolis': { 22: 'theatre' },
};

/** The route's spots, then the contract's automatic ones (as the gameplay branch's crowd sound
 *  reads them: start and finish lines, each wing gate's lip, each ramp's lip). */
export function crowdSpots(track: Track): CrowdSpot[] {
  const pl = routePlacements(track.def);
  const out: CrowdSpot[] = [];
  for (const c of pl.crowds) {
    if (c.s === undefined) continue; // Greece places none by world point
    out.push({ s: c.s, side: c.side ?? 0, size: c.size ?? 1, kind: SPECIAL[track.def.id]?.[c.s] ?? 'road', auto: false });
  }
  out.push({ s: track.startIndex * track.ds, side: 0, size: 1, kind: 'road', auto: true });
  if (!track.closed) out.push({ s: track.finishIndex * track.ds, side: 0, size: 1, kind: 'road', auto: true });
  for (const g of track.gates) out.push({ s: g.launch * track.ds, side: 0, size: 0.8, kind: 'road', auto: true });
  for (const r of pl.ramps) out.push({ s: r.s, side: 0, size: 0.7, kind: 'road', auto: true });
  return out;
}

/** Figures a spot asks for. */
export const figuresFor = (spot: CrowdSpot) => Math.round(12 * spot.size);

/** Horizontal metres from (x, z) to the nearest glide line of either route. */
export function glideGap(x: number, z: number): number {
  let best = Infinity;
  for (const id of ROAD_IDS) {
    for (const g of roadTrack(id).gates) {
      const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
      const t = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
  }
  return best;
}

/** Height of the theatre's tread under radius r (the tread's top: level with the cone at its back edge). */
export function treadTop(r: number) {
  const k = Math.floor((r - TREADS.r0) / TREADS.depth);
  const r1 = TREADS.r0 + (k + 1) * TREADS.depth;
  return THEATRE.y + Math.max(0, r1 - THEATRE.orchR) * THEATRE.rake + 0.02;
}

/** Where every figure of the route stands, and how many were dropped. Deterministic. */
export function crowdFigures(track: Track): { spots: CrowdSpot[]; figures: Figure[]; dropped: number; wanted: number } {
  const spots = crowdSpots(track);
  const figures: Figure[] = [];
  const blockers = (kit.props.fixed?.(track) ?? []).filter((f) => !f.water).map((f) => {
    const size = kit.props.sizes[f.kind];
    return { x: f.x, z: f.z, r: f.radius ?? (size?.radius ?? 1) * (f.scale ?? 1), check: (CHECK_KINDS as readonly string[]).includes(f.kind) };
  });
  const others = ROAD_IDS.filter((id) => id !== track.def.id).map(roadTrack);
  const sea = track.def.land.seaLevel ?? 0;
  let dropped = 0, wanted = 0;
  spots.forEach((spot, si) => {
    const n = figuresFor(spot);
    wanted += n;
    const colour = (k: number) => Math.floor(hash(si * 131 + k, 7) * CROWD_COLOURS.length) % CROWD_COLOURS.length;
    const scale = (k: number) => 0.92 + 0.16 * hash(si * 131 + k, 11);
    if (spot.kind === 'theatre') {
      // seated in six tread bands, in the fan's middle, stairways left clear
      const half = THEATRE.spread / 2, perRow = Math.ceil(n / TREADS.bands);
      for (let k = 0; k < n; k++) {
        const band = k % TREADS.bands, slot = Math.floor(k / TREADS.bands);
        const r = TREADS.r0 + (band + 0.55) * TREADS.depth;
        let seg = Math.round(TREADS.segs / 2 + (slot - (perRow - 1) / 2) * 2.6 + (band % 2) * 1.3);
        if (seg % TREADS.stairEvery === 0) seg += 1;
        const a = -Math.PI / 2 - half + (THEATRE.spread * (seg + 0.5)) / TREADS.segs;
        const x = THEATRE.x + r * Math.cos(a), z = THEATRE.z + r * Math.sin(a);
        figures.push({ x, y: treadTop(r), z, rot: Math.atan2(THEATRE.x - x, THEATRE.z + 60 - z), seated: true, spot: si, colour: colour(k), scale: scale(k) });
      }
      return;
    }
    if (spot.kind === 'temple') {
      // in three loose rows on the paving between the temple's north flank and the platform's rim
      const plat = PLATFORMS.find((p) => p.x === TEMPLE.x && p.z === TEMPLE.z) ?? { x: TEMPLE.x, z: TEMPLE.z, r: 30, y: 66 };
      const c = Math.cos(TEMPLE.yaw), s = Math.sin(TEMPLE.yaw);
      const rows = 3, perRow = Math.ceil(n / rows);
      for (let k = 0; k < n; k++) {
        const row = k % rows, slot = Math.floor(k / rows);
        const lz = -(TEMPLE.halfW + 3 + row * 2.6);
        const lx = (slot - (perRow - 1) / 2) * 2.4 + (row % 2) * 1.2;
        const x = plat.x + lx * c + lz * s, z = plat.z - lx * s + lz * c;
        figures.push({ x, y: track.terrainHeight(x, z), z, rot: Math.PI + TEMPLE.yaw, seated: false, spot: si, colour: colour(k), scale: scale(k) });
      }
      return;
    }
    // by the road: a band 4-9 m beyond the corridor edge, 15 m along (30 m for size >= 2)
    const len = spot.size >= 2 ? 30 : 15;
    const sides: (1 | -1)[] = spot.side === 0 ? [1, -1] : [spot.side];
    // the site a spot watches (the Propylaia, the dig, the church terrace, the theatre's front) is
    // its own: its mask and its check entry don't push the spot's figures away
    const ownMasks = sides.map((side) => {
      const i = track.idx(Math.round(spot.s / track.ds)), d = track.halfW[i] + track.shoulder + 6.5;
      const x = track.x[i] + track.rx[i] * d * side, z = track.z[i] + track.rz[i] * d * side;
      return {
        masks: SITE_MASKS.filter((m) => Math.hypot(m.x - x, m.z - z) < m.r),
        checks: blockers.filter((b) => b.check && Math.hypot(b.x - x, b.z - z) < b.r + 0.4),
      };
    });
    for (let k = 0; k < n; k++) {
      const side = sides[k % sides.length], own = ownMasks[k % sides.length];
      const h1 = hash(si * 131 + k, 3), h2 = hash(si * 131 + k, 5);
      const along = ((Math.floor(k / sides.length) + 0.5) / Math.ceil(n / sides.length) - 0.5) * len + (h1 - 0.5) * 1.2;
      const i = track.idx(Math.round((spot.s + along) / track.ds));
      const edge = track.halfW[i] + track.shoulder;
      let placed = false;
      for (let step = 0; step <= CROWD_BAND.steps && !placed; step++) {
        const lat = CROWD_BAND.near + h2 * (CROWD_BAND.far - CROWD_BAND.near) + step * CROWD_BAND.step;
        const d = edge + lat;
        const x = track.x[i] + track.rx[i] * d * side, z = track.z[i] + track.rz[i] * d * side;
        const y = track.terrainHeight(x, z);
        if (y < sea + 0.3) continue;
        if (Math.abs(y - track.y[i]) > CROWD_BAND.drop) continue;
        const gap = corridorGap(track, x, z);
        if (gap < CROWD_BAND.near || gap > 15) continue;
        if (others.some((o) => corridorGap(o, x, z) < CROWD_BAND.near)) continue;
        if (glideGap(x, z) < CROWD_BAND.glide) continue;
        if (SITE_MASKS.some((m) => !own.masks.includes(m) && Math.hypot(m.x - x, m.z - z) < m.r)) continue;
        if (blockers.some((b) => !own.checks.includes(b) && Math.hypot(b.x - x, b.z - z) < b.r + 0.4)) continue;
        figures.push({ x, y, z, rot: Math.atan2(track.x[i] - x, track.z[i] - z), seated: false, spot: si, colour: colour(k), scale: scale(k) });
        placed = true;
      }
      if (!placed) dropped++;
    }
  });
  return { spots, figures, dropped, wanted };
}

// ---------------------------------------------------------------------------------------------
// The figure (42 tris): legs, a body, a head and two raised arms; white vertices take the
// instance's clothing colour, the legs a darker share of it, the head dark hair.
// ---------------------------------------------------------------------------------------------

export function figureGeometry(): THREE.BufferGeometry {
  const b = new Baker();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const body = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  // the legs and arms: only the four sides of a box (+x, -x, +z, -z; BoxGeometry's index order)
  const four = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const idx = Array.from(four.getIndex()!.array);
  four.setIndex([...idx.slice(0, 12), ...idx.slice(24, 36)]);
  b.add(four, '#6a6a6a', m.compose(p.set(0, 0, 0), q.identity(), s.set(0.34, 0.86, 0.22)), { cell: CELL.FLAT });
  b.add(body, '#ffffff', m.compose(p.set(0, 0.84, 0), q.identity(), s.set(0.46, 0.66, 0.26)), { cell: CELL.WEAVE, uvScale: 0.5, noBottom: true });
  const head = new THREE.OctahedronGeometry(0.15, 0);
  b.add(head, '#4a3426', m.compose(p.set(0, 1.66, 0), q.identity(), s.set(1, 1.15, 1)), { cell: CELL.FLAT });
  // the raised arms, each the four sides of a thin box leaning out from the shoulder
  for (const side of [-1, 1]) {
    q.setFromAxisAngle(p.set(0, 0, 1), -side * 0.38);
    b.add(four, '#f2f2f2', m.compose(p.set(side * 0.2, 1.4, 0), q, s.set(0.11, 0.62, 0.11)), { cell: CELL.WEAVE, uvScale: 0.5 });
  }
  body.dispose(); four.dispose(); head.dispose();
  return b.geometry();
}

// ---------------------------------------------------------------------------------------------
// The crowd extra
// ---------------------------------------------------------------------------------------------

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();

export function crowd(track: Track, ctx: ExtrasContext): CityExtra {
  const group = new THREE.Group();
  group.name = 'greece-crowd';
  const { spots, figures } = crowdFigures(track);
  const n = figures.length;
  // every figure's matrix and colour, baked once; each re-sort copies the near spots' into the mesh
  const mats = new Float32Array(n * 16), cols = new Float32Array(n * 3);
  const spotOf = new Int16Array(n);
  figures.forEach((f, k) => {
    _m.compose(_p.set(f.x, f.y, f.z), _q.setFromAxisAngle(_up, f.rot), _s.set(f.scale, f.scale * (f.seated ? 0.8 : 1), f.scale));
    _m.toArray(mats, k * 16);
    _c.set(CROWD_COLOURS[f.colour]);
    cols[k * 3] = _c.r; cols[k * 3 + 1] = _c.g; cols[k * 3 + 2] = _c.b;
    spotOf[k] = f.spot;
  });
  // each spot's centre, for the distance test
  const centre = new Float32Array(spots.length * 2), count = new Float32Array(spots.length);
  for (const f of figures) { centre[f.spot * 2] += f.x; centre[f.spot * 2 + 1] += f.z; count[f.spot]++; }
  for (let s = 0; s < spots.length; s++) if (count[s]) { centre[s * 2] /= count[s]; centre[s * 2 + 1] /= count[s]; }
  const near = new Uint8Array(spots.length);
  const mesh = new THREE.InstancedMesh(figureGeometry(), greekMaterial(), Math.max(1, n));
  mesh.name = 'greece-crowd-figures';
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3);
  mesh.count = 0;
  mesh.frustumCulled = false; // the visible set changes every re-sort; at most ~80 figures drawn
  mesh.receiveShadow = true;
  const castable = ctx.shadows && (ctx.preset.name === 'high' || ctx.preset.name === 'ultra');
  mesh.castShadow = castable;
  if (n) group.add(mesh);
  const im = mesh.instanceMatrix.array as Float32Array, ic = mesh.instanceColor.array as Float32Array;
  let next = -Infinity;
  const resort = (cx: number, cz: number) => {
    const r2 = CROWD_BAND.hide * CROWD_BAND.hide;
    for (let s = 0; s < spots.length; s++) {
      const dx = centre[s * 2] - cx, dz = centre[s * 2 + 1] - cz;
      near[s] = count[s] > 0 && dx * dx + dz * dz < r2 ? 1 : 0;
    }
    let c = 0;
    for (let k = 0; k < n; k++) {
      if (!near[spotOf[k]]) continue;
      for (let j = 0; j < 16; j++) im[c * 16 + j] = mats[k * 16 + j];
      ic[c * 3] = cols[k * 3]; ic[c * 3 + 1] = cols[k * 3 + 1]; ic[c * 3 + 2] = cols[k * 3 + 2];
      c++;
    }
    mesh.count = c;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  };
  return {
    object: group,
    update(time, atm, camera) {
      GR_U.uLights.value = atm.lights;
      GR_U.uTime.value = time;
      if (!n) return;
      if (time >= next || time < next - 1) {
        next = time + CROWD_BAND.resort;
        resort(camera.position.x, camera.position.z);
      }
    },
    setShadows(on) {
      mesh.castShadow = on && castable;
    },
    dispose() {
      mesh.geometry.dispose();
      mesh.dispose();
      group.clear();
    },
  };
}
