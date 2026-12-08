// New York art module: el (P3). The Iron Avenue Line: the elevated railway along x -640 from
// z -1,700 to 1,150 (CITY.md 6.2, 7.1; LANDMARKS 4; LAYOUT 3). Green riveted plate girders on
// lathe-turned columns at the kerbs every 15 m, two tracks on a dark tie deck, lattice railings and
// knee braces, and the Cannon Street station with its lit ridge lantern.
//
// Every part is first laid out as a plain box list (`elParts`, pure: no three.js), then drawn from
// that list, so the audit (audit/el.ts) measures exactly what is built.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import { EL } from '../places';
import { nyNaturalHeight } from '../land';
import { at, type ArtModule, type Kit, type NyCtx, type PartOpts } from './core';

/** What a part is (the drawing recipe). */
export type ElWhat =
  | 'girder' | 'stiff' | 'deck' | 'rail' | 'railing' | 'column' | 'xgirder' | 'knee' | 'lamp'
  | 'platform' | 'canopy-post' | 'canopy' | 'house' | 'roof' | 'lantern' | 'stair';

/** One part as an axis-aligned box (world, metres). `dir` is a knee brace's or canopy's side. */
export interface ElPart { what: ElWhat; x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; dir?: number }

/** Bents (column pairs and their cross girders) every 15 m from z0 to z1. */
export function elBentZs(): number[] {
  const out: number[] = [];
  for (let z = EL.z0; z <= EL.z1 + 1e-6; z += EL.colStep) out.push(z);
  return out;
}

const COL_R = 0.62; // the flared base's radius (plan)
const KNEE = 2.2; // knee braces reach 2.2 m in from a column, 2.2 m down from the underside
const ST = EL.station;
const ST_Z0 = ST.z - ST.d / 2, ST_Z1 = ST.z + ST.d / 2;
const PLAT_TOP = 12.6;

/** Is a column at (x, z) inside either route's race corridor (half width + shoulder + margin)? */
function inCorridor(tracks: Track[], x: number, z: number, margin: number): boolean {
  for (const t of tracks) {
    for (let i = 0; i < t.n; i++) {
      const dx = t.x[i] - x, dz = t.z[i] - z;
      if (Math.abs(dx) > 40 || Math.abs(dz) > 40) continue;
      if (Math.hypot(dx, dz) < t.halfW[i] + t.shoulder + margin) return true;
    }
  }
  return false;
}

/** The ground under a column or stair foot (never above the street the El stands on). */
function groundY(x: number, z: number) {
  return Math.min(nyNaturalHeight(x, z), EL.street + 0.4) - 0.5;
}

/** Is (x, z) within r (plan) of a sample of any of the tracks? */
function nearRoad(tracks: Track[], x: number, z: number, r: number): boolean {
  for (const t of tracks) for (let i = 0; i < t.n; i++) if (Math.abs(t.x[i] - x) < r && Math.abs(t.z[i] - z) < r && Math.hypot(t.x[i] - x, t.z[i] - z) < r) return true;
  return false;
}

/** The kept bents (a bent whose either column would stand in a race corridor is dropped, so the
 *  girders span 30 m there; LAYOUT 3's dropped columns). */
export function elKeptBents(tracks: Track[]): number[] {
  return elBentZs().filter((z) => !EL.colX.some((x) => inCorridor(tracks, x, z, COL_R + 1.5)));
}

/** Every part of the El, the station included. */
export function elParts(tracks: Track[]): ElPart[] {
  const P: ElPart[] = [];
  const add = (what: ElWhat, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, dir?: number) =>
    P.push({ what, x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1, z0: Math.min(z0, z1), z1: Math.max(z0, z1), dir });
  const xw = EL.x - EL.deckW / 2, xe = EL.x + EL.deckW / 2; // -645, -635
  const U = EL.underside, R = EL.rail, G = EL.girderTop, T = EL.railingTop;
  const bents = elBentZs();
  const inStation = (z0: number, z1: number) => z1 > ST_Z0 && z0 < ST_Z1;

  // bays
  for (let k = 1; k < bents.length; k++) {
    const z0 = bents[k - 1], z1 = bents[k];
    add('deck', xw + 0.5, xe - 0.5, U, U + 0.75, z0, z1);
    for (const tx of EL.trackX) for (const o of [-0.7, 0.7]) add('rail', tx + o - 0.05, tx + o + 0.05, U + 0.75, R, z0, z1);
    if (inStation(z0, z1)) continue; // the platforms take the girders' place
    for (const [x, s] of [[xw, -1], [xe, 1]] as const) {
      add('girder', x - 0.25 * s, x + 0.25 * s, U, G, z0, z1, s);
      add('railing', x - 0.05, x + 0.05, G, T, z0, z1, s);
      for (let q = 1; q <= 3; q++) {
        const zz = z0 + (z1 - z0) * (q / 4);
        add('stiff', x + 0.25 * s, x + 0.33 * s, U + 0.05, G - 0.05, zz - 0.12, zz + 0.12, s);
      }
    }
  }

  // bents: columns, a cross girder, knee braces
  const kept = elKeptBents(tracks);
  for (const z of kept) {
    for (const x of EL.colX) {
      const s = x < EL.x ? 1 : -1; // towards the axis
      add('column', x - COL_R, x + COL_R, groundY(x, z), U, z - COL_R, z + COL_R);
      add('knee', x, x + s * KNEE, U - KNEE, U, z - 0.1, z + 0.1, s);
    }
    add('xgirder', EL.colX[0] - 0.5, EL.colX[1] + 0.5, U, U + 0.9, z - 0.35, z + 0.35);
  }

  // the Cannon Street station: platforms on both sides, canopies, the house over the tracks, stairs
  for (const s of [-1, 1]) {
    const xi = EL.x + s * EL.deckW / 2, xo = EL.x + s * ST.w / 2;
    add('platform', xi, xo, U, PLAT_TOP, ST_Z0, ST_Z1, s);
    for (let z = ST_Z0 + 5; z < ST_Z1; z += 10) add('canopy-post', xo - s * 0.6 - 0.12, xo - s * 0.6 + 0.12, PLAT_TOP, 15.8, z - 0.12, z + 0.12);
    add('canopy', xi - s * 0.4, xo + s * 0.4, 15.6, 16.3, ST_Z0, ST_Z1, s);
    const sx = xo + s * 1.2;
    add('stair', sx - 0.8, sx + 0.8, groundY(sx, ST_Z1 + 24) + 0.5, PLAT_TOP, ST_Z1, ST_Z1 + 24, s);
  }
  // the house is a hall over the tracks: brick side walls on the platforms, the gabled roof above
  // the trains' roofs (15.6)
  for (const s of [-1, 1]) add('house', EL.x + s * 6.4, EL.x + s * 7, PLAT_TOP, 15.7, ST.z - 8, ST.z + 8, s);
  add('roof', EL.x - 7.4, EL.x + 7.4, 15.8, 17.3, ST.z - 8.4, ST.z + 8.4);
  add('lantern', EL.x - 1, EL.x + 1, 17.1, ST.top, ST.z - 4, ST.z + 4);

  // bracket lamps on the columns (facing the street under the deck), every other kept bent near a
  // road
  let n = 0;
  for (const z of kept) {
    if (!nearRoad(tracks, EL.x, z, 160) || n++ % 2) continue;
    for (const x of EL.colX) {
      const lx = x + (x < EL.x ? 0.75 : -0.75);
      add('lamp', lx - 0.18, lx + 0.18, 7.6, 8.05, z - 0.18, z + 0.18);
    }
  }
  return P;
}

// --------------------------------------------------------------------------------------------
// drawing

const STEEL = '#3d5a4c';
const STEEL_DARK = '#2c4136';
const TIES = '#1d1b19';
const RAIL = '#8e8a84';
const IRON = '#3a3d3f';
const CONCRETE = '#8a867e';
const SLATE = '#3c4048';
const BRICK = '#7a4a38';
const LANTERN = '#ffcf7a';

const steel: PartOpts = { colour: STEEL, rough: 0.55, metal: 0.35 };
const steelDark: PartOpts = { colour: STEEL_DARK, rough: 0.6, metal: 0.3 };

function boxOf(k: Kit, p: ElPart, o: PartOpts, bottom = false) {
  k.box(p.x1 - p.x0, p.y1 - p.y0, p.z1 - p.z0, (p.x0 + p.x1) / 2, p.y0, (p.z0 + p.z1) / 2, 0, o, bottom);
}

function drawPart(c: NyCtx, p: ElPart, _col: THREE.BufferGeometry, _flare: THREE.BufferGeometry) {
  const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2;
  const k = c.tiles.nearAt(cx, cz);
  switch (p.what) {
    case 'deck': boxOf(k, p, { colour: TIES, rough: 0.9 }, true); break;
    case 'rail': boxOf(k, p, { colour: RAIL, rough: 0.35, metal: 0.8 }); break;
    case 'girder': boxOf(k, p, steel, true); break;
    case 'stiff': boxOf(k, p, steelDark); break;
    case 'xgirder': boxOf(k, p, steel, true); break;
    case 'railing': {
      const s = p.dir ?? 1;
      const x = (p.x0 + p.x1) / 2;
      const a = { x, y: p.y0, z: s > 0 ? p.z0 : p.z1 }, b = { x, y: p.y0, z: s > 0 ? p.z1 : p.z0 };
      c.lattice.quad(a, b, { x, y: p.y1, z: b.z }, { x, y: p.y1, z: a.z }, { colour: STEEL, rough: 0.6, metal: 0.4, pattern: 2 });
      break;
    }
    case 'knee': {
      const s = p.dir ?? 1;
      const xc = s > 0 ? p.x0 : p.x1, xi = s > 0 ? p.x1 : p.x0, z = cz;
      c.lattice.tri(xc, p.y0, z, xc, p.y1, z, xi, p.y1, z, { colour: STEEL, rough: 0.6, metal: 0.4, pattern: 1 });
      break;
    }
    case 'column': {
      const h = p.y1 - p.y0;
      k.geo(_flare, at(cx, p.y0 + 0.6, cz, 0, 1, 1.2, 1), steelDark);
      k.geo(_col, at(cx, p.y0 + 1.2 + (h - 1.9) / 2, cz, 0, 1, h - 1.9, 1), steel);
      k.box(1.0, 0.7, 1.0, cx, p.y1 - 0.7, cz, 0, steelDark); // the cap
      break;
    }
    case 'platform': {
      boxOf(k, p, { colour: CONCRETE, rough: 0.85 }, true);
      // the platform edge's yellow-white stripe (no letters)
      const s = p.dir ?? 1, xe = s > 0 ? p.x0 : p.x1;
      k.box(0.4, 0.02, p.z1 - p.z0, xe + s * 0.25, p.y1, cz, 0, { colour: '#d8c870', rough: 0.7 });
      break;
    }
    case 'canopy-post': boxOf(k, p, { colour: IRON, rough: 0.5, metal: 0.5 }); break;
    case 'canopy': {
      // monopitch, falling outwards
      const s = p.dir ?? 1, w = p.x1 - p.x0, tilt = Math.atan2(p.y1 - p.y0 - 0.2, w);
      const g = new THREE.BoxGeometry(w, 0.2, p.z1 - p.z0);
      const m = new THREE.Matrix4().makeRotationZ(-s * tilt).premultiply(new THREE.Matrix4().makeTranslation(cx, (p.y0 + p.y1) / 2, cz));
      k.geo(g, m, { colour: SLATE, rough: 0.7, metal: 0.2 });
      g.dispose();
      break;
    }
    case 'house': boxOf(k, p, { colour: BRICK, rough: 0.8, windows: 1 }); break;
    case 'roof': {
      const o: PartOpts = { colour: SLATE, rough: 0.6, metal: 0.1 };
      const y0 = p.y0, y1 = p.y1, x0 = p.x0, x1 = p.x1, z0 = p.z0, z1 = p.z1;
      // two slopes (ridge along z) and the two gable ends
      k.quad({ x: x0, y: y0, z: z0 }, { x: x0, y: y0, z: z1 }, { x: cx, y: y1, z: z1 }, { x: cx, y: y1, z: z0 }, o);
      k.quad({ x: x1, y: y0, z: z1 }, { x: x1, y: y0, z: z0 }, { x: cx, y: y1, z: z0 }, { x: cx, y: y1, z: z1 }, o);
      // the underside, seen from the platforms
      k.quad({ x: x0, y: y0, z: z1 }, { x: x0, y: y0, z: z0 }, { x: x1, y: y0, z: z0 }, { x: x1, y: y0, z: z1 }, { colour: '#4a3a30', rough: 0.9 });
      const g: PartOpts = { colour: BRICK, rough: 0.8 };
      k.tri(x0 + 0.4, y0, z1 - 0.4, x1 - 0.4, y0, z1 - 0.4, cx, y1 - 0.2, z1 - 0.4, g);
      k.tri(x1 - 0.4, y0, z0 + 0.4, x0 + 0.4, y0, z0 + 0.4, cx, y1 - 0.2, z0 + 0.4, g);
      break;
    }
    case 'lantern': {
      boxOf(k, p, { colour: LANTERN, rough: 0.4, glow: 2.6 });
      k.box(p.x1 - p.x0 + 0.6, 0.15, p.z1 - p.z0 + 0.6, cx, p.y1 - 0.15, cz, 0, { colour: SLATE, rough: 0.6 });
      break;
    }
    case 'stair': {
      const s = p.dir ?? 1;
      const len = Math.hypot(p.z1 - p.z0, p.y1 - p.y0);
      const g = new THREE.BoxGeometry(p.x1 - p.x0, 0.5, len);
      const m = new THREE.Matrix4().makeRotationX(Math.atan2(p.y1 - p.y0, p.z1 - p.z0)).premultiply(new THREE.Matrix4().makeTranslation(cx, (p.y0 + p.y1) / 2 - 0.25, cz));
      k.geo(g, m, { colour: CONCRETE, rough: 0.85 });
      g.dispose();
      const xr = s > 0 ? p.x1 : p.x0;
      c.lattice.quad({ x: xr, y: p.y1, z: p.z0 }, { x: xr, y: p.y0, z: p.z1 }, { x: xr, y: p.y0 + 1.1, z: p.z1 }, { x: xr, y: p.y1 + 1.1, z: p.z0 }, { colour: IRON, rough: 0.6, metal: 0.4, pattern: 2 });
      break;
    }
    case 'lamp': {
      boxOf(k, p, { colour: '#ffd9a0', rough: 0.4, glow: 1.2 });
      c.glows.push({ x: cx, y: p.y0 + 0.2, z: cz, colour: '#ffc880', size: 2.2, intensity: 0.8, kind: 'lamp' });
      c.lights.push({ x: cx, y: p.y0 + 0.2, z: cz, colour: '#ffc880', radius: 14, gain: 1 });
      if (cx < EL.x) {
        // once per lamp bent: a lit strip under the cross girder and a lamp hung at the axis, so
        // the deck's underside reads at night
        k.box(EL.colX[1] - EL.colX[0] - 2, 0.14, 0.3, EL.x, EL.underside - 0.14, cz, 0, { colour: '#ffd9a0', rough: 0.4, glow: 1.4 });
        c.glows.push({ x: EL.x, y: EL.underside - 0.5, z: cz, colour: '#ffc880', size: 5, intensity: 0.7, kind: 'lamp' });
        c.lights.push({ x: EL.x, y: EL.underside - 0.5, z: cz, colour: '#ffc880', radius: 18, gain: 1 });
      }
      break;
    }
  }
}

/** The cheap L1 version: per 60 m one deck-and-girder slab and one pair of columns. */
function drawFar(c: NyCtx, kept: Set<number>) {
  const o: PartOpts = { colour: STEEL, rough: 0.6, metal: 0.3 };
  for (let z0 = EL.z0; z0 < EL.z1; ) {
    const z1 = Math.min(EL.z1, (Math.floor(z0 / 60) + 1) * 60);
    const zm = (z0 + z1) / 2;
    const hide: PartOpts['hide'] = [...c.tiles.tileCentre(EL.x, zm), 1];
    const k = c.tiles.farAt(EL.x, zm);
    k.box(EL.deckW, EL.girderTop - EL.underside, z1 - z0, EL.x, EL.underside, zm, 0, { ...o, hide }, true);
    // a column pair at the chunk's middle bent, if that bent stands
    const zb = EL.z0 + Math.round((zm - EL.z0) / EL.colStep) * EL.colStep;
    if (kept.has(zb)) for (const x of EL.colX) k.box(0.7, EL.underside - EL.street + 0.5, 0.7, x, EL.street - 0.5, zb, 0, { ...o, hide });
    z0 = z1;
  }
  const hide: PartOpts['hide'] = [...c.tiles.tileCentre(ST.x, ST.z), 1];
  c.tiles.farAt(ST.x, ST.z).box(ST.w, 15.6 - EL.underside, ST.d, ST.x, EL.underside, ST.z, 0, { colour: SLATE, rough: 0.7, hide });
}

export const el: ArtModule = (c) => {
  const tracks = Object.values(c.tracks);
  const parts = elParts(tracks);
  const col = new THREE.CylinderGeometry(0.34, 0.38, 1, 8, 1, true);
  const flare = new THREE.CylinderGeometry(0.38, COL_R, 1, 8, 1, true);
  for (const p of parts) drawPart(c, p, col, flare);
  col.dispose(); flare.dispose();
  const kept = new Set(elKeptBents(tracks));
  drawFar(c, kept);

  // the replay cameras' bands along the girders near either route
  for (const z of elBentZs()) if (nearRoad(tracks, EL.x, z, 160)) c.bands.push({ x: EL.x, z, r: 6.5, y0: EL.underside, y1: EL.railingTop });
  // the station's ridge lantern and platform lamps
  c.glows.push({ x: ST.x, y: 17.6, z: ST.z, colour: LANTERN, size: 10, intensity: 1.5, kind: 'lamp' });
  c.lights.push({ x: ST.x, y: 17.6, z: ST.z, colour: LANTERN, radius: 40, gain: 1.6 });
  for (const s of [-1, 1]) for (const z of [ST_Z0 + 10, ST.z, ST_Z1 - 10]) {
    c.glows.push({ x: EL.x + s * 7, y: 15.3, z, colour: '#fff0d0', size: 2.4, intensity: 1.0, kind: 'lamp' });
  }
  return [];
};
