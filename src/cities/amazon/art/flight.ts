// The flight dress (P3; CITY.md 6.2 and 6.4, LANDMARKS 17): what stands round the kickers, the two wing
// gates and the rings. The kickers themselves are the contract's; nothing here stands on the road or
// over it, except each ring's woven liana hoop, which is the ring. Streamers are chevron cloth on poles,
// never feathers; there is no lettering anywhere.
//
// - the Leap: laterite blocks along the rim gripped by kapok roots, two 9 m streamer poles, the discs the
//   lip's crowd stands on (the figures are P5's);
// - Lily Lagoon: an old jetty (log piles under the kicker, broken boards 1.8 m under the road, net floats)
//   and two 6 m lantern poles;
// - the Hollow Jump and the Turnstile Launch: red-earth banks with roots spilling over them and 4 m marker
//   poles; the Causeway Step: step-cheek blocks and heaved pavers; the Root Hop: a root rising either side;
// - every ring: a woven liana hoop with four tassels; the sprint's closure: two boat lanterns on poles.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import { resolveRings, routePlacements, type RampSite } from '../../../world/placements';
import { closurePlan } from '../../../world/roadEnd';
import { checkProps } from '../checks';
import { CELL, placeAt, rng, V, type DistrictId, type Kit, type Lod, type Part, type ShapeOpts } from './core';
import { RC, acrossYaw, districtOf, sampleAt, stone } from './ruins';

const SPRINT = 'amazon-canopy', CIRCUIT = 'amazon-varzea';
/** Macaw chevron colours for the streamers and tassels (patterns of colour only). */
const MACAW = ['#d8302a', '#f2c230', '#2a5ad0', '#2a6ad8', '#f0c030', '#2e9a6a'];
/** Room beyond the corridor's edge (m) that every dress piece beside the road keeps. */
export const BEYOND = 4;

/** The corridor's edge at sample i (m from the centre). */
export const corridor = (t: Track, i: number) => t.halfW[i] + t.shoulder;
const ground = (t: Track, x: number, z: number, i?: number) => t.terrainHeight(x, z, i);

// ------------------------------------------------------------------------------------------------
// Shared pieces

/** A pole standing at (x, y, z), h tall (local frame of the kit's placement). */
function pole(kit: Kit, x: number, y: number, z: number, h: number, r: number) {
  kit.cylinder({ cell: CELL.log, tint: RC.log }, r * 0.75, r, h, 6, x, y - 0.3, z);
}

/** n chevron streamers hanging from a pole's top, each `len` long, swaying; they droop out round the
 *  plan direction (ox, oz), away from the road. */
function streamers(kit: Kit, x: number, top: number, z: number, n: number, len: number, seed: number, ox: number, oz: number) {
  const out = Math.atan2(-ox, -oz);
  for (let k = 0; k < n; k++) {
    const az = out + (n > 1 ? (k / (n - 1) - 0.5) * 1.2 : 0);
    const g = new THREE.PlaneGeometry(0.5, len, 1, 4);
    g.translate(0, -len / 2, 0);
    g.rotateX(0.3 + 0.08 * k); // hangs down and out from the top
    g.rotateY(az);
    g.translate(x, top, z);
    kit.add('leaf', g, { cell: CELL.leafStreamer, uv: 'keep', tint: MACAW[(seed * 3 + k) % MACAW.length], sway: 0.9 });
  }
}

/** A boat lantern hung on a bracket at a pole's top: glass that glows at night, and a halo. */
function lantern(kit: Kit, x: number, top: number, z: number, lod: Lod) {
  kit.box({ cell: CELL.log, tint: RC.log }, 0.9, 0.12, 0.12, x + 0.4, top - 0.1, z);
  kit.box({ cell: CELL.lantern, glow: CELL.lantern, tint: '#ffcf7a' }, 0.36, 0.5, 0.36, x + 0.8, top - 0.5, z);
  if (lod === 0) kit.glow('halo', V(x + 0.8, top - 0.5, z), 1.8);
}

// ------------------------------------------------------------------------------------------------
// The Leap's platform (CITY.md 6.2)

export function buildLeapDress(lod: Lod, kit: Kit, t: Track) {
  const checks = checkProps(t);
  const blocks = checks.filter((c) => c.kind === 'leap-block');
  // twelve laterite blocks; their edge from the check's half-diagonal
  for (const b of blocks) {
    const size = (b.radius ?? 1.3) * Math.SQRT2, h = Math.min(2, 0.7 + size * 0.6);
    const gy = ground(t, b.x, b.z);
    kit.box(stone(RC.laterite, CELL.laterite), size, h, size * 0.85, b.x, gy - 0.3 + h / 2, b.z, b.rot);
  }
  // kapok roots gripping each row of three and pouring over its far end
  if (lod < 2) for (let r = 0; r + 2 < blocks.length; r += 3) {
    const row = blocks.slice(r, r + 3).sort((a, b) => a.x - b.x);
    const top = (c: { x: number; z: number; radius?: number }) => ground(t, c.x, c.z) - 0.3 + Math.min(2, 0.7 + (c.radius ?? 1.3) * Math.SQRT2 * 0.6) + 0.1;
    const pts: THREE.Vector3[] = [];
    const a = row[0], c = row[2];
    pts.push(V(a.x - 3.5, ground(t, a.x - 3.5, a.z) - 0.6, a.z));
    row.forEach((b, k) => {
      pts.push(V(b.x, top(b), b.z));
      if (k < 2) { const n = row[k + 1], mx = (b.x + n.x) / 2, mz = (b.z + n.z) / 2; pts.push(V(mx, (top(b) + top(n)) / 2 - 0.6, mz)); }
    });
    pts.push(V(c.x + 3.5, ground(t, c.x + 3.5, c.z) - 0.8, c.z));
    kit.tube({ cell: CELL.kapok, tint: RC.kapokDark, moss: 0.6 }, pts, pts.map((_, k) => 0.75 - (0.35 * k) / (pts.length - 1)), lod === 0 ? 5 : 4);
  }
  // the streamer poles: 9 m, three chevron streamers each, 6 m long
  const lip = t.gates[0]?.launch ?? 0;
  checks.filter((c) => c.kind === 'leap-pole').forEach((p, k) => {
    const gy = ground(t, p.x, p.z);
    pole(kit, p.x, gy, p.z, 9.3, 0.26);
    if (lod < 2) streamers(kit, p.x, gy + 8.8, p.z, 3, 6, k + 1, p.x - t.x[lip], p.z - t.z[lip]);
  });
  // the discs the lip's crowd stands on (south side, away from the falls)
  if (lod === 0) for (const c of checks.filter((q) => q.kind === 'leap-crowd')) {
    kit.cylinder({ cell: CELL.endGrain, tint: RC.logEnd }, 0.6, 0.6, 0.3, 8, c.x, ground(t, c.x, c.z) - 0.05, c.z);
  }
}

// ------------------------------------------------------------------------------------------------
// Lily Lagoon's jetty and lantern poles (CITY.md 6.2)

export function buildLilyDress(lod: Lod, kit: Kit, t: Track) {
  const R = rng(23);
  for (const p of checkProps(t).filter((c) => c.kind === 'lily-pole')) {
    const gy = Math.max(0, ground(t, p.x, p.z));
    pole(kit, p.x, gy, p.z, 6.3, 0.2);
    lantern(kit, p.x, gy + 6, p.z, lod);
  }
  if (lod === 2) return;
  const g = t.gates[0];
  if (!g) return;
  // log piles under the kicker's 18 m, both edges of its band
  for (let k = 0; t.forward(g.kickFrom, t.idx(g.kickFrom + k)) <= t.forward(g.kickFrom, g.launch); k += 3) {
    const i = t.idx(g.kickFrom + k);
    for (const lat of [g.latIn, g.latOut]) {
      const p = t.pointAt(i, g.side * lat);
      kit.cylinder({ cell: CELL.log, tint: RC.log }, 0.22, 0.26, p.y + 0.6, 6, p.x, -0.7, p.z, true);
    }
  }
  // the old boards either side of the road, 1.8 m below it, ending in broken planks; net floats
  const mid = t.idx(Math.round((g.kickFrom + g.launch) / 2));
  const yaw = acrossYaw(t, mid);
  for (const side of [-1, 1]) {
    const c = corridor(t, mid);
    const base = t.pointAt(mid, side * (c + 2.2));
    const y = t.y[mid] - 1.8;
    kit.at(placeAt(base.x, y, base.z, yaw));
    // two stringers along the road, then planks across them (some short, some missing)
    for (const dx of [-1.4, 1.4]) kit.box({ cell: CELL.log, tint: RC.log }, 0.25, 0.25, 16, dx, -0.2, 0);
    for (let k = 0; k < 22; k++) {
      if (R() < 0.18) continue;
      const len = R() < 0.3 ? 1.6 + R() * 1.4 : 4.2;
      const off = side * (len - 4.2) / 2 * -1;
      kit.box({ cell: CELL.oldPlank, tint: '#6e5a44' }, len, 0.06, 0.62, off, 0, -7.4 + k * 0.7, (R() - 0.5) * 0.08);
    }
    if (lod === 0) for (let k = 0; k < 10; k++) {
      kit.add('solid', new THREE.TetrahedronGeometry(0.17).translate(side * 2.3, 0.1, -7 + k * 1.5), { cell: CELL.floats, tint: k % 2 ? '#e86a2a' : '#eeeae0' });
    }
    kit.at(null);
  }
}

// ------------------------------------------------------------------------------------------------
// The kickers' dress (CITY.md 6.4)

/** A red-earth bank beside a kicker, with two roots spilling over it, and a 4 m marker pole. */
function earthBank(kit: Kit, lod: Lod, t: Track, r: RampSite, side: 1 | -1, seed: number) {
  const len = r.len ?? 16;
  const i = sampleAt(t, r.s - len / 2), lip = sampleAt(t, r.s);
  const c = corridor(t, i) + BEYOND;
  const p = t.pointAt(i, side * (c + 2.7));
  const gy = ground(t, p.x, p.z, i);
  const yaw = acrossYaw(t, i);
  kit.at(placeAt(p.x, gy, p.z, yaw));
  kit.blob({ cell: CELL.mud, tint: (_x, y) => (y > 1.1 ? '#a8643e' : RC.earth) }, lod === 0 ? 1 : 0, [2.2, 1.4, len / 2 + 2], [0, 0.1, 0], 0.25, 0.4);
  kit.at(null);
  if (lod < 2) for (let k = 0; k < 2; k++) {
    const along = (k ? -1 : 1) * (len / 2 - 1);
    const q = (a: number, lat: number, up: number) => {
      const j = sampleAt(t, r.s - len / 2 + a);
      const w = t.pointAt(j, side * (c + lat));
      return V(w.x, ground(t, w.x, w.z, j) + up, w.z);
    };
    const pts = [q(along - 1, 3.8, -0.5), q(along, 2.8, 1.2), q(along + 0.6, 1.6, 1.0), q(along + 1, 0.4, -0.4)];
    kit.tube({ cell: CELL.kapok, tint: RC.kapokDark, moss: 0.7 }, pts, [0.7, 0.6, 0.45, 0.35], lod === 0 ? 5 : 4);
  }
  // the marker pole at the lip, 4 m beyond the corridor
  const m = t.pointAt(lip, side * (corridor(t, lip) + BEYOND + 0.3));
  const my = ground(t, m.x, m.z, lip);
  pole(kit, m.x, my, m.z, 4.3, 0.14);
  if (lod < 2) streamers(kit, m.x, my + 3.9, m.z, 2, 2.6, seed, m.x - t.x[lip], m.z - t.z[lip]);
}

/** The Causeway Step: step-cheek blocks either side of the lip and heaved pavers; no poles. */
function causewayStep(kit: Kit, lod: Lod, t: Track, r: RampSite) {
  const R = rng(31);
  const lip = sampleAt(t, r.s);
  const yaw = acrossYaw(t, lip);
  for (const side of [-1, 1] as const) {
    const c = corridor(t, lip) + BEYOND;
    const p = t.pointAt(lip, side * (c + 1));
    const top = t.y[lip] + 1.2;
    const base = Math.max(top - 7, Math.min(ground(t, p.x, p.z, lip), t.y[lip]) - 0.3);
    kit.box(stone(RC.sandstone, CELL.sandstone, 0.6), 2, top - base, 4, p.x, (top + base) / 2, p.z, yaw);
    if (lod === 0) for (let k = 0; k < 3; k++) {
      const j = sampleAt(t, r.s - 3 - k * 3.2);
      const q = t.pointAt(j, side * (c + 0.6 + R() * 2.4));
      const gy = Math.max(ground(t, q.x, q.z, j), t.y[j] - 1.0);
      kit.box({ cell: CELL.pavers, tint: '#9a8a70', moss: 0.6 }, 1.3, 0.32, 1.0, q.x, gy + 0.1, q.z, yaw + (R() - 0.5) * 0.5, (R() - 0.5) * 0.4, (R() - 0.5) * 0.4);
    }
  }
}

/** The Root Hop: a root tube rising 4 m beyond the corridor either side, in line with the kicker. */
function rootHop(kit: Kit, lod: Lod, t: Track) {
  for (const rt of checkProps(t).filter((c) => c.kind === 'root-hop-root')) {
    const i = t.nearestGlobal(rt.x, rt.z);
    const pr = (rt.x - t.x[i]) * t.rx[i] + (rt.z - t.z[i]) * t.rz[i];
    const side = pr >= 0 ? 1 : -1;
    const c = corridor(t, i);
    const pts = ([[3.6, -0.6], [4.4, 1.6], [5.5, 2.7], [7, 2.4], [8.8, 1.0], [10.2, -0.5]] as const).map(([lat, up]) => {
      const w = t.pointAt(i, side * (c + lat));
      return V(w.x, ground(t, w.x, w.z, i) + up, w.z);
    });
    kit.tube({ cell: CELL.kapok, tint: RC.kapok, moss: 0.7 }, pts, [0.9, 0.9, 0.85, 0.8, 0.7, 0.6], lod === 0 ? 6 : 4);
  }
}

// ------------------------------------------------------------------------------------------------
// The ring skin: a woven liana hoop with four macaw-colour tassels (about 220 triangles)

export function buildRingSkin(kit: Kit, lod: Lod, r: number) {
  const ring: ShapeOpts = { cell: CELL.rope, tint: '#8d7a55' };
  kit.add('solid', new THREE.TorusGeometry(r, 0.26, lod === 0 ? 6 : 4, lod === 0 ? 16 : 10), ring);
  if (lod === 2) return;
  for (let k = 0; k < 4; k++) {
    const a = -Math.PI / 2 + (k - 1.5) * 0.5;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    kit.add('solid', new THREE.ConeGeometry(0.16, 0.9, 4, 1, true).translate(x, y - 0.5, 0), { cell: CELL.plain, tint: MACAW[k] });
  }
}

/** The rings of the track in one district. */
function ringsIn(t: Track, d: DistrictId) {
  return resolveRings(t).filter((q): q is NonNullable<typeof q> => !!q && districtOf(q.x, q.z) === d);
}

// ------------------------------------------------------------------------------------------------

export function flightDress(): Part[] {
  const ramp = (t: Track, k: number) => routePlacements(t.def).ramps[k];
  const parts: Part[] = [
    { id: 'leap-dress', district: 'plateau', cls: 'large', routes: [SPRINT], build: (lod, kit, t) => buildLeapDress(lod, kit, t) },
    { id: 'lily-dress', district: 'lagoon', cls: 'large', routes: [CIRCUIT], build: (lod, kit, t) => buildLilyDress(lod, kit, t) },
    {
      id: 'kicker-banks', district: 'creek', cls: 'large', routes: [SPRINT],
      build(lod, kit, t) {
        for (const k of [0, 1]) for (const side of [-1, 1] as const) earthBank(kit, lod, t, ramp(t, k), side, k * 2 + (side > 0 ? 1 : 0));
      },
    },
    { id: 'causeway-step', district: 'causeway', cls: 'large', routes: [SPRINT], build: (lod, kit, t) => causewayStep(kit, lod, t, ramp(t, 2)) },
    { id: 'root-hop', district: 'creek', cls: 'large', routes: [CIRCUIT], build: (lod, kit, t) => rootHop(kit, lod, t) },
    {
      id: 'closure-lanterns', district: 'finish', cls: 'small', routes: [SPRINT],
      build(lod, kit, t) {
        const plan = closurePlan(t);
        if (!plan) return;
        for (const side of [-1, 1]) {
          const p = t.pointAt(plan.index, side * (plan.reach + 1.1));
          const gy = ground(t, p.x, p.z, plan.index);
          kit.at(placeAt(p.x, gy, p.z, acrossYaw(t, plan.index) + (side > 0 ? Math.PI : 0)));
          pole(kit, 0, 0, 0, 3.3, 0.12);
          lantern(kit, 0, 3.0, 0, lod);
          kit.at(null);
        }
      },
    },
  ];
  for (const d of ['creek', 'plateau', 'causeway', 'lagoon'] as DistrictId[]) {
    parts.push({
      id: `ring-skins-${d}`, district: d, cls: 'large',
      build(lod, kit, t) {
        for (const q of ringsIn(t, d)) {
          kit.at(placeAt(q.x, q.y, q.z, q.yaw));
          buildRingSkin(kit, lod, q.r);
        }
        kit.at(null);
      },
    });
  }
  return parts;
}
