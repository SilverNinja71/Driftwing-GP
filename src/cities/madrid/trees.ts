// Madrid's scenery kit (CITY.md 9; ATMOSPHERE 3): six kinds, London planes, white poplars, groves of
// holm oak and stone pine, stone pines, clipped box and topiary (`shrub`) and granite boulders (`rock`),
// and the `pick` that grows them in ATMOSPHERE 3.2's zones. Pure TS (no three.js).
//
// The framework scatters round the loaded route only and gives `pick` no road distance, so this file
// keeps its own: both routes' centre lines (their Tracks' samples, run-off included) in a 50 m
// spatial hash. With it `pick` refuses every point within 14 m of either
// route, finds the avenue-row windows by route distance, and tells the near band (6.5 m cells, under
// 150 m from the nearer route) from the far one (14 m cells) to turn a zone's metres per tree into a
// chance per cell.

import type { SceneryKit } from '../types';
import { ROUTES } from './routes';
import { Track } from '../../world/track';
import { LM } from './places';
import { fabricOccupied } from './art/blocks/layout';

export const SCENERY_KINDS = ['plane', 'poplar', 'grove', 'pine', 'shrub', 'rock'];

const RADIUS: Record<string, number> = { plane: 4.0, poplar: 3.1, grove: 10.8, pine: 4.6, shrub: 1.4, rock: 1.2 };

const BANDS: Record<string, [number, number, number][]> = {
  plane: [[0.4, 0, 4.2], [4.0, 4.2, 9.4]],
  poplar: [[0.35, 0, 6], [3.1, 6, 18]],
  grove: [[10.8, 0.5, 7.1]],
  pine: [[0.45, 0, 9.6], [4.3, 8.7, 11.7]],
  shrub: [[1.4, 0, 2.8]],
  rock: [[1.2, 0, 1.0]],
};

/** No tree this close to either route's centre line (m). */
export const ROUTE_CLEAR = 14;
/** The framework's scatter bands: near (under 150 m from the route) and far, and their cells (m²). */
export const NEAR = 150;
export const CELL_NEAR = 6.5 * 6.5, CELL_FAR = 14 * 14;

// ---------- the two routes' centre lines ----------

/** A route's centre line as a polyline with the distance along it at every vertex: the Track's own
 *  samples (every 4 m), run-off included. */
interface Line { xs: Float64Array; zs: Float64Array; s: Float64Array }
function centreLine(t: Track, stride = 2): Line {
  const ids: number[] = [];
  const last = t.closed ? t.n : t.n - 1;
  for (let i = 0; i < last; i += stride) ids.push(i);
  ids.push(last);
  const xs = new Float64Array(ids.length), zs = new Float64Array(ids.length), s = new Float64Array(ids.length);
  ids.forEach((i, k) => {
    xs[k] = t.x[i % t.n]; zs[k] = t.z[i % t.n];
    if (k) s[k] = s[k - 1] + Math.hypot(xs[k] - xs[k - 1], zs[k] - zs[k - 1]);
  });
  return { xs, zs, s };
}

const HASH = 50;
const key = (cx: number, cz: number) => (cx + 4096) * 8192 + (cz + 4096);
/** Every segment within NEAR of a 50 m cell is listed in it, so one cell's list gives the exact
 *  distance to anything nearer than NEAR. */
class RouteIndex {
  lines: Line[];
  private cells = new Map<number, number[]>();
  constructor(lines: Line[]) {
    this.lines = lines;
    lines.forEach((ln, r) => {
      for (let i = 0; i + 1 < ln.xs.length; i++) {
        const x0 = Math.min(ln.xs[i], ln.xs[i + 1]) - NEAR, x1 = Math.max(ln.xs[i], ln.xs[i + 1]) + NEAR;
        const z0 = Math.min(ln.zs[i], ln.zs[i + 1]) - NEAR, z1 = Math.max(ln.zs[i], ln.zs[i + 1]) + NEAR;
        for (let cx = Math.floor(x0 / HASH); cx <= Math.floor(x1 / HASH); cx++) {
          for (let cz = Math.floor(z0 / HASH); cz <= Math.floor(z1 / HASH); cz++) {
            const k = key(cx, cz);
            let list = this.cells.get(k);
            if (!list) this.cells.set(k, (list = []));
            list.push(r, i);
          }
        }
      }
    });
  }
  /** Distance to each route's centre line (Infinity past NEAR) and the distance along it there. */
  query(x: number, z: number, out: { d: number[]; s: number[] }) {
    out.d.fill(Infinity); out.s.fill(0);
    const list = this.cells.get(key(Math.floor(x / HASH), Math.floor(z / HASH)));
    if (!list) return out;
    for (let k = 0; k < list.length; k += 2) {
      const r = list[k], i = list[k + 1], ln = this.lines[r];
      const ax = ln.xs[i], az = ln.zs[i], dx = ln.xs[i + 1] - ax, dz = ln.zs[i + 1] - az;
      const l2 = dx * dx + dz * dz;
      const t = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < out.d[r]) { out.d[r] = d; out.s[r] = ln.s[i] + t * Math.sqrt(l2); }
    }
    return out;
  }
}

let index: RouteIndex | null = null;
/** Both routes' centre lines (built on first use): [0] the Paseo, [1] the Anillo. */
export function routeIndex() {
  return (index ??= new RouteIndex(['madrid-paseo', 'madrid-anillo'].map((id) => centreLine(new Track(ROUTES[id]())))));
}
const Q = { d: [0, 0], s: [0, 0] };

// ---------- zones (ATMOSPHERE 3.2) ----------

type Box = [number, number, number, number]; // x0, x1, z0, z1
const inBox = (b: Box, x: number, z: number) => x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3];

/** One zone: where, what grows and how many square metres per tree. */
export interface Zone { id: string; box: Box; kind: string; per: number; skip?: Box }
export const ZONES: Zone[] = [
  // the belts are 30 m strips, which the scatter's 14 m grid samples about 10 % short: 180, not 200
  { id: 'alameda-west', box: [140, 170, -420, 250], kind: 'plane', per: 180 },
  { id: 'alameda-north', box: [170, 1100, -420, -390], kind: 'plane', per: 180 },
  { id: 'alameda-groves', box: [170, 1100, -390, 250], kind: 'grove', per: 4000, skip: [420, 620, -110, -50] },
  // 200 per tree over the whole garden, so 175 on what the monument's clearing leaves
  { id: 'espana', box: [-850, -750, -55, 35], kind: 'plane', per: 175 },
  { id: 'cuesta', box: [-1300, -920, -130, 250], kind: 'pine', per: 700 },
  { id: 'pine-walk', box: [-1420, -1300, -600, 450], kind: 'pine', per: 900 },
  { id: 'casa-de-campo', box: [-2400, -1545, -1000, 1600], kind: 'grove', per: 2000 },
];

/** The row zones: without the engine's `rows` (E11) they are loose lines in a 10 m window. */
export interface RowZone { id: string; x: number; z0: number; z1: number; kind: string; every: number }
export const ROWS: RowZone[] = [
  { id: 'west-bank', x: -1508, z0: -1000, z1: 1300, kind: 'poplar', every: 11 },
  // ATMOSPHERE's x -1452 lies inside the canal's walls (-1494 to -1446): the row stands 11 m east of the
  // wall, inside one column of the scatter's 160 m cells (x -1440 to -1280)
  { id: 'east-bank', x: -1435, z0: -994, z1: 300, kind: 'poplar', every: 11 },
  { id: 'beach', x: -1330, z0: 450, z1: 860, kind: 'pine', every: 12 },
];
/** The Jardines de la Cuesta grow stone pines west of this x, clipped topiary east of it. */
export const CUESTA_PINES = -1120;
export const ROW_HALF = 5, ROW_HALF_FAR = 7;

/** The avenue rows: windows of distance along each route ([route, from, to]; the Paseo's are
 *  ATMOSPHERE's + 150 m, as its start moved 150 m north). */
export const AVENUE_ROWS: [number, number, number][] = [
  [0, 710, 840], [0, 1300, 1990],
  [1, 0, 650], [1, 1390, 1540], [1, 2030, 2494],
];
/** Plane trees grow this far from the centre line in the avenue windows (CITY.md 9). */
export const AVENUE_BAND: [number, number] = [18.1, 20.1];
/** Square metres per street tree in the old city ('plaza' biome), in the far band. */
export const STREET_PER = 650;
/** ... and only east of this x: the old city west of it fills the Avenida's and the Cuesta's views. */
export const STREET_WEST = -450;
/** The verge between the road and the planes: clipped box, and a few granite guard stones. */
export const VERGE_BAND: [number, number] = [16, 18];
const VERGE_SHRUB = 0.75, VERGE_ROCK = 0.12;
/** The stretches whose verges get the box and the guard stones ([route, from, to]: short ones, as
 *  every kind in a cell is a draw call). The boulevard's plane trees (furniture.ts) now stand over most
 *  of the Paseo's first, so it has a second south of the Diosa and the Anillo's is 100 m longer. */
export const VERGE_ROWS: [number, number, number][] = [[0, 710, 840], [0, 1300, 1400], [1, 100, 440]];

/** No-tree areas (ATMOSPHERE 3.2): circles [x, z, r] and boxes. */
const NO_CIRCLES: [number, number, number][] = [
  [-280, -1000, 45], // the circuit's start and its crowds
  [-48, 0, 42], // the Plaza de la Diosa
  [16, -1272, 75], // the Glorieta del Globo
  [0, -550, 26], // the Plaza de la Columna
  [-800, -10, 22], // the Plaza de los Jinetes' monument and pool
];
const NO_BOXES: Box[] = [
  [-40, 40, -1500, -1440], [-320, -240, -1500, -1440], // the rail bridges
  [-230, 230, -1900, -1385], // the tower district's plazas
];
/** Landmarks taller than this keep trees off their footprint (the low ones are gardens and beaches). */
const LM_MIN_H = 3;
const LANDMARKS = Object.values(LM).filter((p) => p.h > LM_MIN_H);

function blocked(x: number, z: number) {
  if ((x / 135) ** 2 + ((z + 900) / 160) ** 2 < 1) return true; // La Caldera and its plazas
  for (const [cx, cz, r] of NO_CIRCLES) if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true;
  for (const b of NO_BOXES) if (inBox(b, x, z)) return true;
  return false;
}
function onLandmark(x: number, z: number, radius: number) {
  for (const p of LANDMARKS) if ((x - p.x) ** 2 + (z - p.z) ** 2 < (p.r + radius) ** 2) return true;
  return false;
}

/** The zone a point belongs to ('' for none; 'avenue' is left to the route windows). For tests. */
export function zoneAt(x: number, z: number): string {
  for (const row of ROWS) if (Math.abs(x - row.x) < ROW_HALF_FAR && z >= row.z0 && z <= row.z1) return row.id;
  for (const zn of ZONES) if (inBox(zn.box, x, z) && !(zn.skip && inBox(zn.skip, x, z))) return zn.id;
  return '';
}

/** What grows at (x, z): ATMOSPHERE 3.2's zones with p = cell area / square metres per tree. */
function pick(biome: string, x: number, z: number, _h: number, slope: number, r: number): string | null {
  if (biome === 'canal' || slope > 0.8) return null;
  const { d, s } = routeIndex().query(x, z, Q);
  const rd = Math.min(d[0], d[1]);
  if (rd < ROUTE_CLEAR + 0.25 || blocked(x, z)) return null; // 0.25: the 4 m chords cut bends
  const cell = rd < NEAR ? CELL_NEAR : CELL_FAR;
  let kind: string | null = null;
  if (biome === 'avenue') {
    // avenue planes: a loose line each side, 18.1-20.1 m from the centre line, in the windows
    for (const [ri, s0, s1] of AVENUE_ROWS) {
      if (s[ri] >= s0 && s[ri] <= s1 && d[ri] >= AVENUE_BAND[0] && d[ri] <= AVENUE_BAND[1]) { kind = 'plane'; break; }
    }
    for (const [ri, s0, s1] of VERGE_ROWS) {
      if (kind || s[ri] < s0 || s[ri] > s1 || d[ri] < VERGE_BAND[0] || d[ri] >= VERGE_BAND[1]) continue;
      if (r < VERGE_ROCK) kind = 'rock';
      else if (r < VERGE_ROCK + VERGE_SHRUB) kind = 'shrub';
      else return null;
    }
    if (!kind) return null;
  } else if (biome === 'plaza') {
    // street trees in the old city's squares and side streets, wherever the fabric leaves room: only
    // in the far band (over 150 m from both routes), where they cost the simple shape's 64 triangles
    // and share the far cells' few calls, and east of the Avenida (the Cuesta's views are full)
    if (rd < NEAR || x < STREET_WEST || r >= Math.min(1, cell / STREET_PER)) return null;
    kind = 'plane';
  } else {
    // the far band's 14 m cells need a 14 m window to catch a point in every row of cells
    const half = rd < NEAR ? ROW_HALF : ROW_HALF_FAR;
    for (const row of ROWS) {
      if (Math.abs(x - row.x) < half && z >= row.z0 && z <= row.z1) {
        // one tree per `every` metres of the line, on average
        if (r >= Math.min(1, cell / (2 * half * row.every))) return null;
        kind = row.kind;
        break;
      }
    }
    if (!kind) {
      const zn = ZONES.find((q) => inBox(q.box, x, z) && !(q.skip && inBox(q.skip, x, z)));
      if (!zn) return null;
      const p = Math.min(1, cell / zn.per);
      if (r >= p) return null;
      // the Jardines de la Cuesta: clipped topiary walks on the upper terraces, stone pines on the lower
      // slopes west of x -1120 (a near cells' edge), so few of the scatter's cells draw both kinds
      kind = zn.id === 'cuesta' && x >= CUESTA_PINES ? 'shrub' : zn.kind;
    }
  }
  if (onLandmark(x, z, RADIUS[kind])) return null;
  // nothing grows inside the city's buildings and churches (a crown may brush a facade, a trunk may not)
  if (fabricOccupied(x, z, kind === 'grove' ? RADIUS.grove : Math.min(RADIUS[kind], 2))) return null;
  return kind;
}

export const scenery: SceneryKit = {
  kinds: SCENERY_KINDS,
  radius: RADIUS,
  shadowless: [],
  bands: BANDS,
  pick,
  scale(kind, v, far) {
    void far;
    return kind === 'grove' ? 0.85 + v * 0.3 : kind === 'rock' ? 0.7 + v * 0.6 : 0.82 + v * 0.4;
  },
  drop(kind, scale, slope) {
    if (kind === 'grove') return 0.4 * scale;
    // a shrub's or a boulder's flat base: sunk so its uphill edge meets the slope and the downhill
    // edge never hangs
    if (kind === 'shrub' || kind === 'rock') return 0.12 + Math.min(slope, 1) * RADIUS[kind] * scale;
    return 0.25;
  },
};
