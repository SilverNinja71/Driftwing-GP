// The bridge (CITY.md section 6; LANDMARKS section 3): two original towers (an elliptical portal,
// diminishing X panels, a round oculus in the crown), the two anchorage gates the road passes
// through, the main cables, the hangers, the deck dress on Fogline s 857-1,897, the lamp standards
// and the lights. One district, L0 near and L1 to the far plane: two draws (solid, cut).
//
// Every absolute height comes from Fogline's road samples (the deck profile), never a constant;
// the towers stand out of the strait from Lantern too, so the bridge is built for both routes
// (Lantern reads the deck from a Fogline track built once, on demand).

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import { Track as TrackClass } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { ROUTES } from '../routes';
import { BRIDGE } from '../places';
import { Kit, arc, circle, at, type V3, type Station } from './kit';
import { ATLAS_CELL } from './atlas';
import { district } from './district';
import { glowFor, type Glow } from './glow';

export const RED = '#b5402c', RED_DK = '#9c3424', CABLE = '#a53a29', CONC = '#b8b0a2', CONC_DK = '#7f786c', MOUTH = '#2a2420', WALK = '#a19a8e', LAMP_Y = '#ffd9a0', AIR = '#ff2a1a', SODIUM = '#ffa54a', LANTERN = '#ffc48a';
/** the deck pools: the sodium colour at about half strength, so a pool under the camera reads as
 *  light on the road, not an orange wash */
const POOL = '#b4733a';

const BX = BRIDGE.x;
export const T = { north: BRIDGE.anchorN, nTower: BRIDGE.northZ, sTower: BRIDGE.southZ, south: BRIDGE.anchorS, gateHalf: 15 };
export const CABLE_X = BRIDGE.cableX, LEAN = (2.0 * Math.PI) / 180, TOP = 152, LEG_X = 17;
const tl = Math.tan(LEAN);
/** leg centre (|x|), across (x) and along (z) at h metres above the deck */
export const legC = (h: number) => LEG_X - h * tl;
export const legW = (h: number) => 5 - (1.5 * h) / 97.8;
const legD = (h: number) => 6 - (2 * h) / 97.8;
const inner = (h: number) => legC(h) - legW(h) / 2;
export const SAG_LOW = 12; // the cable above the deck at mid-span
export const SADDLE_Y = TOP + 1.8;
const zMid = (T.nTower + T.sTower) / 2, half = (T.sTower - T.nTower) / 2;
const mouthZ = (end: 'n' | 's') => (end === 'n' ? T.north + T.gateHalf : T.south - T.gateHalf);

/** The deck's profile: road y at z on x = BX, read off Fogline's samples. */
export interface Deck {
  y(z: number): number;
  /** the ground under (x, z) */
  ground(x: number, z: number): number;
}

export function deckOf(fog: Track): Deck {
  const zs: number[] = [], ys: number[] = [];
  for (let i = 0; i < fog.n; i++) {
    if (Math.abs(fog.x[i] - BX) < 0.75 && fog.z[i] > -1780 && fog.z[i] < -580) { zs.push(fog.z[i]); ys.push(fog.y[i]); }
  }
  const ord = zs.map((_, i) => i).sort((a, b) => zs[a] - zs[b]);
  const Z = Float64Array.from(ord.map((i) => zs[i])), Y = Float64Array.from(ord.map((i) => ys[i]));
  const n = Z.length;
  return {
    y(z: number) {
      if (n === 0) return 54;
      if (z <= Z[0]) return Y[0];
      if (z >= Z[n - 1]) return Y[n - 1];
      let lo = 0, hi = n - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Z[m] <= z) lo = m; else hi = m; }
      return Y[lo] + ((Y[hi] - Y[lo]) * (z - Z[lo])) / (Z[hi] - Z[lo]);
    },
    ground: (x: number, z: number) => fog.def.land.height(x, z),
  };
}

/** main cable height at z (both planes) */
export function cableY(deck: Deck, z: number) {
  const low = deck.y(zMid) + SAG_LOW;
  if (z >= T.nTower && z <= T.sTower) return low + (SADDLE_Y - low) * ((z - zMid) / half) ** 2;
  const end = z < T.nTower ? 'n' : 's';
  const z0 = end === 'n' ? T.nTower : T.sTower, z1 = mouthZ(end), y0 = SADDLE_Y, y1 = deck.y(mouthZ(end)) + 9;
  const u = (z - z0) / (z1 - z0);
  const sag = 1.714e-4 * (z1 - z0) ** 2; // the main span's horizontal tension and load
  return y0 + (y1 - y0) * u - 4 * sag * u * (1 - u);
}

/** The two kits of one level: solid and cut. */
export interface BridgeKits { solid: Kit; cut: Kit }

function tower(k: BridgeKits, deck: Deck, zt: number, lod: 0 | 1) {
  const s = k.solid;
  const yd = deck.y(zt);
  const Y = (h: number) => yd + h;
  const hBase = 8 - yd, hTop = TOP - yd;
  // the towers glow warm from the pier cap up to h 40 at dusk (the flood weight)
  s.floodRange = [8, yd + 40];
  // the pier: a concrete stadium in the strait with a stepped cap, dark below the tide line
  const stadium = (hx: number, hz: number) => [...arc(hx - hz, 0, hz, hz, -Math.PI / 2, Math.PI / 2, lod ? 4 : 8), ...arc(-(hx - hz), 0, hz, hz, Math.PI / 2, (3 * Math.PI) / 2, lod ? 4 : 8)]
    .map(([x, z]) => [BX + x, zt + z] as [number, number]);
  s.paint(ATLAS_CELL.concrete, CONC_DK, [0, 1]);
  s.extrude(stadium(27, 9), -8, 2.5);
  s.paint(ATLAS_CELL.concrete, CONC, [0, 1]);
  s.extrude(stadium(27, 9), 2.5, 6);
  s.extrude(stadium(25, 7.5), 6, 8);
  // the legs: chamfered octagons tapering 5 x 6 m at the deck to 3.5 x 4 m at the top, leaning in 2 degrees
  for (const sd of [-1, 1]) {
    const ring = (h: number, grow = 0) => ({ y: Y(h), cx: BX + sd * legC(h), cz: zt, w: legW(h) + grow, d: legD(h) + grow });
    s.paint(ATLAS_CELL.rivetPlate, RED, [0, 1]);
    s.prism([ring(hBase), ring(hTop)], 0.7, true);
    s.paint(ATLAS_CELL.rivetPlate, RED_DK, [0, 1]);
    if (lod === 0) for (const h of [-7, 27, 48, 67, 84]) s.prism([ring(h - 0.35, 0.5), ring(h + 0.35, 0.5)], 0.8, true, true);
    // the saddle housing, the cable's seat (a half drum along z) and its aircraft lamp
    const sx = BX + sd * legC(hTop);
    s.prism([{ y: TOP, cx: sx, cz: zt, w: 4.3, d: 4.9 }, { y: TOP + 1.0, cx: sx, cz: zt, w: 4.3, d: 4.9 }], 0.4, true);
    s.paint(ATLAS_CELL.rivetPlate, RED, [0, 1]);
    s.geometry(new THREE.CylinderGeometry(1.7, 1.7, 5.4, lod ? 6 : 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2).translate(sx, TOP + 1.0, zt));
    s.paint(ATLAS_CELL.lampGlass, AIR);
    s.box(sx, TOP + 3.1, zt, 0.7, 0.7, 0.7);
  }
  const D = 3.0; // the portal and panels' depth along the bridge
  const place = () => s.transform(at(BX, yd, zt));
  // the portal: an elliptical arch springing 14 m above the deck, crowned at 22 m, beam to 27 m
  const a = inner(14) + 0.2, X = legC(20);
  place();
  s.paint(ATLAS_CELL.rivetPlate, RED, [0, 1]);
  s.plate([[-X, 14], [-X, 27], [X, 27], [X, 14], ...arc(0, 14, a, 8, 0, Math.PI, lod ? 8 : 16)], D);
  // struts at 27, 48, 67 and 84 m, and three X panels between them (21, 19 and 17 m: they
  // diminish upward, so the tower reads taller than it is)
  const struts = [27, 48, 67, 84];
  s.paint(ATLAS_CELL.rivetPlate, RED_DK, [0, 1]);
  for (const h of struts) s.box(0, h, 0, 2 * legC(h), 2.0, D + 0.4);
  for (let i = 0; i < 3; i++) {
    const h0 = struts[i] + 1, h1 = struts[i + 1] - 1;
    const p = (sg: number, h: number): V3 => [sg * (inner(h) + 0.4), h, 0];
    s.paint(ATLAS_CELL.rivetPlate, RED, [0, 1]);
    s.beam(p(-1, h0), p(1, h1), D - 0.6, 1.5);
    s.beam(p(1, h0), p(-1, h1), D - 0.6, 1.5);
    if (lod === 0) {
      s.paint(ATLAS_CELL.rivetPlate, RED_DK, [0, 1]);
      s.transform(at(BX, yd + (h0 + h1) / 2, zt)).plate([[0, 2.2], [2.2, 0], [0, -2.2], [-2.2, 0]], D);
      place();
    }
  }
  // the crown: a deep top beam pierced by the round oculus (ringed at L0), a cap across both legs
  const Xc = legC(91);
  s.paint(ATLAS_CELL.rivetPlate, RED, [0, 1]);
  s.plate([[-Xc, 84], [Xc, 84], [Xc, hTop], [-Xc, hTop]], D, [circle(0, 91.4, 4.3, lod ? 10 : 20)]);
  s.paint(ATLAS_CELL.rivetPlate, RED_DK, [0, 1]);
  if (lod === 0) s.geometry(new THREE.TorusGeometry(4.75, 0.5, 5, 20).translate(0, 91.4, 0));
  s.box(0, hTop + 0.6, 0, 2 * (legC(hTop) + legW(hTop) / 2 + 0.5), 1.2, legD(hTop) + 0.6);
  s.paint(ATLAS_CELL.lampGlass, AIR);
  s.box(0, hTop + 2.25, 0, 0.9, 0.9, 0.9);
  // below the deck: the strut that carries the truss, one big X down to the pier and a foot strut
  s.paint(ATLAS_CELL.rivetPlate, RED_DK, [0, 1]);
  s.box(0, -6.5, 0, 2 * legC(-6.5), 2.0, D + 0.4);
  {
    const h0 = -8, h1 = hBase + 4;
    const p = (sg: number, h: number): V3 => [sg * (inner(h) + 0.4), h, 0];
    s.paint(ATLAS_CELL.rivetPlate, RED, [0, 1]);
    s.beam(p(-1, h0), p(1, h1), D - 0.6, 1.6);
    s.beam(p(1, h0), p(-1, h1), D - 0.6, 1.6);
    s.paint(ATLAS_CELL.rivetPlate, RED_DK, [0, 1]);
    s.box(0, h1, 0, 2 * legC(h1), 1.8, D + 0.4);
  }
  s.transform(null);
  s.floodRange = null;
  s.light = [0, 0];
}

/** the anchorage gate: the road passes through it; the cables dive into its face above the opening */
function gate(k: BridgeKits, deck: Deck, end: 'n' | 's', lod: 0 | 1) {
  const s = k.solid;
  const zc = end === 'n' ? T.north : T.south, dir = end === 'n' ? 1 : -1; // dir: toward the tower
  const yr = deck.y(zc);
  let gmin = Infinity;
  for (const dx of [-20, 0, 20]) for (const dz of [-15, 0, 15]) gmin = Math.min(gmin, deck.ground(BX + dx, zc + dz));
  const base = Math.min(gmin, yr) - 3;
  const open = 12.6, W = 20, top = yr + 14, step = yr + 11, lintel = yr + 7.0;
  const front = zc + dir * T.gateHalf, mid = zc + dir * (T.gateHalf - 10), back = zc - dir * T.gateHalf;
  const blockZ = (za: number, zb: number, x0: number, x1: number, y0: number, y1: number) => {
    const z0 = Math.min(za, zb), z1 = Math.max(za, zb);
    s.box(BX + (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
  };
  for (const sd of [-1, 1]) {
    const x0 = sd > 0 ? open : -W, x1 = sd > 0 ? W : -open;
    s.paint(ATLAS_CELL.concrete, CONC);
    blockZ(front, mid, x0, x1, base, step); // the front step
    blockZ(mid, back, x0, x1, base, top); // the back block
    if (lod === 0) {
      s.paint(ATLAS_CELL.concrete, CONC_DK);
      blockZ(front + dir * 0.4, back - dir * 0.4, sd > 0 ? x0 : x0 - 0.3, sd > 0 ? x1 + 0.3 : x1, yr + 3.6, yr + 4.2); // band course (never into the opening)
      blockZ(front + dir * 0.3, mid, x0 - 0.2, x1 + 0.2, step - 0.6, step); // the step's cap line
    }
    // the cable's mouth: a dark arched recess in the front face over the opening's corner
    s.paint(ATLAS_CELL.plain, MOUTH);
    s.transform(at(BX + sd * CABLE_X, yr + 9.0, front + dir * 0.05));
    s.plate([...arc(0, 0.6, 1.2, 1.0, 0, Math.PI, 8), [-1.2, -1.6], [1.2, -1.6]] as [number, number][], 0.6);
    s.transform(null);
  }
  s.paint(ATLAS_CELL.concrete, CONC);
  blockZ(front, mid, -open, open, lintel, step);
  blockZ(mid, back, -open, open, lintel, top);
  // a lantern on each landward corner
  for (const sd of [-1, 1]) {
    s.paint(ATLAS_CELL.plain, RED_DK);
    s.cylinder(BX + sd * (W - 1.5), top, back + dir * 1.5, 0.6, 0.5, 2.2, 6);
    s.paint(ATLAS_CELL.lampGlass, LAMP_Y, [0, 1]);
    s.box(BX + sd * (W - 1.5), top + 2.6, back + dir * 1.5, 0.8, 0.9, 0.8);
    s.light = [0, 0];
  }
}

/** z of every hanger (both planes): 46 in the main span, 9 in each side span */
export function hangerZs(): number[] {
  const zN = mouthZ('n'), zS = mouthZ('s');
  const out: number[] = [];
  for (let z = zMid - 337.5; z <= zMid + 337.5 + 0.1; z += 15) out.push(z);
  for (let z = T.nTower - 15; z > zN + 8; z -= 15) out.push(z);
  for (let z = T.sTower + 15; z < zS - 8; z += 15) out.push(z);
  return out;
}
/** z of every lamp standard: -1,180 + 45k, k -11 ... 11 */
export function lampZs(): number[] {
  const out: number[] = [];
  for (let k = -11; k <= 11; k++) out.push(zMid + 45 * k);
  return out;
}

function span(k: BridgeKits, deck: Deck, lod: 0 | 1, poles: boolean) {
  const s = k.solid, c = k.cut;
  const zN = mouthZ('n'), zS = mouthZ('s');
  // the main cables: x = +-13.5 through the saddles, tubes that widen to stay visible
  c.paint(ATLAS_CELL.cableWrap, CABLE);
  c.wide = true;
  for (const sd of [-1, 1]) {
    const pts: V3[] = [];
    const add = (z0: number, z1: number, n: number) => {
      for (let i = 0; i <= n; i++) {
        const z = z0 + ((z1 - z0) * i) / n;
        if (pts.length && Math.abs(pts[pts.length - 1][2] - z) < 0.01) continue;
        pts.push([BX + sd * CABLE_X, cableY(deck, z), z]);
      }
    };
    add(zN, T.nTower, lod ? 10 : 18); add(T.nTower, T.sTower, lod ? 40 : 72); add(T.sTower, zS, lod ? 10 : 18);
    c.tube(pts, 0.45, lod ? 5 : 8);
  }
  // the hangers every 15 m: open 4-sided prisms from the top chord to 0.4 m under the cable
  c.paint(ATLAS_CELL.plain, CABLE);
  for (const z of hangerZs()) for (const sd of [-1, 1]) {
    const y0 = deck.y(z) - 0.3, y1 = cableY(deck, z) - 0.4;
    c.tube([[BX + sd * CABLE_X, y0, z], [BX + sd * CABLE_X, y1, z]], 0.17, 4);
  }
  c.wide = false;
  // the deck, swept along the road's own profile
  const step = lod ? 30 : 15;
  const st: Station[] = [];
  for (let z = zN - 1; z < zS + 1; z += step) st.push({ x: BX, y: deck.y(z), z, rx: 1, rz: 0 });
  st.push({ x: BX, y: deck.y(zS + 1), z: zS + 1, rx: 1, rz: 0 });
  const rect = (cx: number, cy: number, w: number, h: number): [number, number][] => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
  if (lod === 0) {
    for (const sd of [-1, 1]) {
      s.paint(ATLAS_CELL.concrete, WALK);
      // counter-clockwise in (lat, up), as sweep wants, so the tops face up (they faced down and
      // showed the top chord through the walkway)
      s.sweep(st, (sd > 0 ? [[8.6, -0.55], [13.9, -0.55], [13.9, 0.15], [8.6, 0.15], [8.6, 0]] : [[-8.6, 0], [-8.6, 0.15], [-13.9, 0.15], [-13.9, -0.55], [-8.6, -0.55]]) as [number, number][]);
      s.paint(ATLAS_CELL.rivetPlate, RED);
      s.sweep(st, rect(sd * CABLE_X, -0.95, 0.7, 0.8), true); // top chord
      s.sweep(st, rect(sd * CABLE_X, -5.0, 0.7, 1.0), true); // bottom chord
      c.paint(ATLAS_CELL.warrenWeb, RED);
      c.sweep(st, [[sd * CABLE_X, -4.5], [sd * CABLE_X, -1.35]], false, true); // the Warren web
      c.paint(ATLAS_CELL.railing, RED);
      c.sweep(st, [[sd * 13.9, 0.15], [sd * 13.9, 1.3]], false, true); // the outer railing
    }
    s.paint(ATLAS_CELL.rivetPlate, RED_DK);
    s.sweep(st, [[-13.9, -1.0], [13.9, -1.0]]); // the soffit, facing down
    c.paint(ATLAS_CELL.bracing, RED_DK);
    c.sweep(st, [[-CABLE_X, -5.4], [CABLE_X, -5.4]], false, true); // lateral bracing
  } else {
    // far: a closed band with the truss painted on, and the walkway tops
    s.paint(ATLAS_CELL.girders, RED);
    s.sweep(st, [[-13.9, 0.15], [-13.9, -5.5], [13.9, -5.5], [13.9, 0.15]]);
    s.paint(ATLAS_CELL.concrete, WALK);
    for (const sd of [-1, 1]) s.sweep(st, (sd > 0 ? [[13.9, 0.15], [8.6, 0.15]] : [[-8.6, 0.15], [-13.9, 0.15]]) as [number, number][]);
  }
  // the lamp standards on the walkways' outer edge, arms reaching in to heads at +-11.6
  if (lod === 0 && poles) for (const z of lampZs()) for (const sd of [-1, 1]) {
    const y = deck.y(z);
    s.paint(ATLAS_CELL.plain, RED_DK);
    s.cylinder(BX + sd * 13.2, y + 0.15, z, 0.15, 0.11, 7.4, 4, true);
    s.beam([BX + sd * 13.25, y + 7.4, z], [BX + sd * 11.5, y + 7.4, z], 0.12, 0.12);
    // the head: a dark hood over a thin lens that only shows from below (no glowing block)
    s.box(BX + sd * 11.6, y + 7.42, z, 0.8, 0.2, 0.46);
    s.paint(ATLAS_CELL.lampGlass, LAMP_Y, [0, 1]);
    s.box(BX + sd * 11.6, y + 7.27, z, 0.6, 0.1, 0.32);
    s.light = [0, 0];
  }
}

/** One level of the whole bridge. `poles: false` leaves the lamp standards off (Low). */
export function buildBridge(deck: Deck, lod: 0 | 1, poles = true): BridgeKits {
  const k: BridgeKits = { solid: new Kit(), cut: new Kit() };
  tower(k, deck, T.nTower, lod); tower(k, deck, T.sTower, lod);
  gate(k, deck, 'n', lod); gate(k, deck, 's', lod);
  span(k, deck, lod, poles);
  return k;
}

/** The bridge's lights (section 6.3): deck lamp halos and pools, aircraft lamps, gate lanterns. */
export function bridgeLights(g: Glow, deck: Deck) {
  for (const z of lampZs()) {
    const y = deck.y(z);
    const grade = (deck.y(z + 1) - deck.y(z - 1)) / 2;
    for (const sd of [-1, 1]) {
      g.halo(BX + sd * 11.6, y + 7.15, z, 2.2, SODIUM);
      g.pool(BX + sd * 4.0, y, z, 7, POOL, 0, 1.4, Math.atan(grade), 0);
    }
  }
  // aircraft lamps: the four saddles and the two crowns, 1 s on and 1 s off, the towers half a period apart
  for (const [zt, phase] of [[T.nTower, 0], [T.sTower, 1]] as const) {
    const hTop = TOP - deck.y(zt);
    for (const sd of [-1, 1]) g.halo(BX + sd * legC(hTop), TOP + 3.1, zt, 3, AIR, { period: 2, on: 1, phase });
    g.halo(BX, TOP + 2.25, zt, 3, AIR, { period: 2, on: 1, phase });
  }
  // the gate lanterns on the landward corners
  for (const [zl, zc] of [[-1713.5, T.north], [-646.5, T.south]] as const) {
    for (const sd of [-1, 1]) g.halo(BX + sd * 18.5, deck.y(zc) + 16.6, zl, 2.4, LANTERN);
  }
}

let fogCache: Track | null = null;
/** Fogline's track (the deck's heights): the current one when it is Fogline, else built once. */
export function foglineTrack(track: Track): Track {
  if (track.def.id === 'baycity-fogline') return track;
  if (!fogCache) fogCache = new TrackClass(ROUTES['baycity-fogline']());
  return fogCache;
}

/** The cells (m) the bridge's near level is gathered into for the shadow test. */
export const SHADOW_CELL = 40;

/** Bounding spheres of the geometries' triangles gathered into SHADOW_CELL cells (by centroid):
 *  every triangle lies wholly inside its cell's sphere. */
export function triangleCells(geos: THREE.BufferGeometry[], cell = SHADOW_CELL): THREE.Sphere[] {
  const cells = new Map<string, number[]>();
  for (const g of geos) {
    const p = g.getAttribute('position'), idx = g.index;
    const n = idx ? idx.count : p.count;
    for (let t = 0; t + 2 < n; t += 3) {
      const v = [0, 1, 2].map((k) => (idx ? idx.getX(t + k) : t + k));
      const cx = (p.getX(v[0]) + p.getX(v[1]) + p.getX(v[2])) / 3, cy = (p.getY(v[0]) + p.getY(v[1]) + p.getY(v[2])) / 3, cz = (p.getZ(v[0]) + p.getZ(v[1]) + p.getZ(v[2])) / 3;
      const key = `${Math.floor(cx / cell)},${Math.floor(cy / cell)},${Math.floor(cz / cell)}`;
      let pts = cells.get(key);
      if (!pts) cells.set(key, (pts = []));
      for (const i of v) pts.push(p.getX(i), p.getY(i), p.getZ(i));
    }
  }
  return [...cells.values()].map((pts) => {
    const box = new THREE.Box3();
    const v = new THREE.Vector3();
    for (let i = 0; i < pts.length; i += 3) box.expandByPoint(v.set(pts[i], pts[i + 1], pts[i + 2]));
    const sp = box.getBoundingSphere(new THREE.Sphere());
    let r = 0;
    for (let i = 0; i < pts.length; i += 3) r = Math.max(r, sp.center.distanceTo(v.set(pts[i], pts[i + 1], pts[i + 2])));
    sp.radius = r + 0.5;
    return sp;
  });
}

/** Whether any of the spheres lies in the sun's shadow box this frame. */
export function inShadowBox(sun: THREE.DirectionalLight, spheres: THREE.Sphere[]): boolean {
  sun.updateWorldMatrix(true, false);
  sun.target.updateWorldMatrix(true, false);
  sun.shadow.updateMatrices(sun);
  const f = sun.shadow.getFrustum();
  for (const s of spheres) if (f.intersectsSphere(s)) return true;
  return false;
}

/** The bridge district: L0 within 0.9 D1 of its bounding sphere (Low 190 m), L1 to the far plane.
 *  Its near level casts shadows only while some part of it is in the sun's shadow box (the
 *  district's one sphere, 560 m across, would put it in the shadow pass from far beyond). */
export function bridgeExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  if (track.def.id !== 'baycity-fogline' && track.def.id !== 'baycity-lantern') return [];
  const deck = deckOf(foglineTrack(track));
  const low = ctx.preset.name === 'low';
  const l0 = buildBridge(deck, 0, !low), l1 = buildBridge(deck, 1, false);
  bridgeLights(glowFor(track), deck);
  const near = { solid: l0.solid.build(), cut: l0.cut.build() };
  const cells = triangleCells([near.solid, near.cut]);
  const ex = district({
    name: 'bridge',
    centre: [BX, 80, zMid],
    radius: 560,
    lods: [near, { solid: l1.solid.build(), cut: l1.cut.build() }],
    near: (p) => [p.name === 'low' ? 190 : 0.9 * p.sceneryDistance, p.far + 1000],
    shadows: 'near',
  }, ctx);
  const casters = ex.object.children.filter((o) => o.name.startsWith('bridge-L0-')) as THREE.Mesh[];
  let shadows = ctx.shadows, sun: THREE.DirectionalLight | null = null;
  const findSun = () => {
    let root: THREE.Object3D = ex.object;
    while (root.parent) root = root.parent;
    root.traverse((o) => { if (!sun && (o as THREE.DirectionalLight).isDirectionalLight && o.castShadow) sun = o as THREE.DirectionalLight; });
  };
  const districtUpdate = ex.update!.bind(ex), districtShadows = ex.setShadows!.bind(ex);
  ex.update = (time, atm, camera) => {
    districtUpdate(time, atm, camera);
    if (!shadows || ex.level !== 0) return;
    if (!sun) findSun();
    const cast = !sun || inShadowBox(sun, cells);
    for (const m of casters) m.castShadow = cast;
  };
  ex.setShadows = (on: boolean) => { shadows = on; districtShadows(on); };
  return [ex];
}
