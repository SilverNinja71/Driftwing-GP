// D3 Paseo and D4 Diosa (CITY.md 7, LANDMARKS 6 and 7): the Gran Paseo's plazas and monuments.
// D3: the Glorieta del Globo with its bronze armillary sphere, the Plaza de la Columna's lid, the
// underpass mouths and La Navegante on her column, the x -280 rail bridge's dressing, and the
// Alameda's pavilion and colonnade (massing). D4: the Fuente de la Diosa (our goddess with two
// bulls and a wheat sheaf), the Palacio del Telégrafo with its clock tower, the Puerta del
// Poniente with its sun disc, and the Edificio del Ave with its phoenix (massing). Every name is
// invented; nothing carries lettering. Hero pieces are at full recipe; LOD2 keeps boxes, prisms
// and lathes of 8-12 segments.

import * as THREE from 'three';
import type { BandLike } from '../../../game/tvCams';
import type { DistrictDef, Kit, Lod, Paint } from './core';
import { MAT, GLOW } from './materials';
import { CELL_A, CELL_C } from './atlas';
import { LM, UNDERPASS, RAIL } from '../places';
import { ANILLO } from '../routes';
import { madridHeight, DIOSA } from '../land';

// ---------------------------------------------------------------------------------------------
// paints

const GRANITE: Paint = { cls: MAT.STONE, cell: CELL_A.GRANITE_ASHLAR };
const GRANITE_R: Paint = { cls: MAT.STONE, cell: CELL_A.GRANITE_RUSTICATED };
const WARM_GRANITE: Paint = { cls: MAT.STONE, cell: CELL_A.GRANITE_ASHLAR, tint: '#efe4d0' };
const LIME: Paint = { cls: MAT.STONE, cell: CELL_A.LIMESTONE };
const WHITE_STONE: Paint = { cls: MAT.STONE, cell: CELL_A.LIMESTONE, tint: '#fbf7ee' };
const BALUSTERS: Paint = { cls: MAT.STONE, cell: CELL_A.BALUSTERS, tile: [3, 1.1] };
const CORNICE: Paint = { cls: MAT.STONE, cell: CELL_A.CORNICE, tile: [4, 1.2] };
const BRONZE: Paint = { cls: MAT.BRONZE, cell: CELL_A.PATINA, tile: [3, 3] };
const BAND: Paint = { cls: MAT.BRONZE, cell: CELL_A.ARMILLARY_BAND, tile: [3, 1.2] };
const GILT: Paint = { cls: MAT.GILT, cell: CELL_A.FLAT, tint: '#c9a24a' };
const MARBLE: Paint = { cls: MAT.STONE, cell: CELL_A.FLAT_SPECKLE, tint: '#e8e2d6' };
const IRON: Paint = { cls: MAT.IRON, cell: CELL_A.FLAT, tint: '#2b2b2b' };
const SLATE: Paint = { cls: MAT.SLATE, cell: CELL_A.ROOF_SLATE_GILT };
const ZINC_ROOF: Paint = { cls: MAT.ZINC, cell: CELL_A.ROOF_ZINC_MANSARD };
const LAWN: Paint = { cls: MAT.PITCH, cell: CELL_A.FLAT_SPECKLE, tint: '#62813f', ao: 0 };
const POOL: Paint = { cls: MAT.GLASS_OFFICE, cell: CELL_A.FLAT, tint: '#2c5a60', ao: 0 };
const SETTS: Paint = { cls: MAT.PAVING, cell: CELL_A.SETTS, ao: 0 };
const ROCK: Paint = { cls: MAT.WATER_STONE, cell: CELL_A.FLAT_SPECKLE, tint: '#8f8a7e' };
const BRICK: Paint = { cls: MAT.BRICK, cell: CELL_A.BRICK };
const GIRDER: Paint = { cls: MAT.IRON, cell: CELL_A.FLAT_SPECKLE, tint: '#3f5a4a' };
const GLASS: Paint = { cls: MAT.GLASS_BRONZE, cell: CELL_A.GLASS_ROOF, tile: [3, 3] };
const LANTERN: Paint = { mat: 'glow', cls: GLOW.NIGHT, cell: CELL_C.LANTERN, power: 1.6 };
const WARM_GLOW: Paint = { mat: 'glow', cls: GLOW.NIGHT, cell: CELL_C.WINDOW_WARM, power: 1.2 };

// ---------------------------------------------------------------------------------------------
// small geometry helpers on top of the Kit

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const Q = (from: THREE.Vector3, to: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize());
const trs = (x: number, y: number, z: number, q = new THREE.Quaternion(), s: [number, number, number] = [1, 1, 1]) =>
  new THREE.Matrix4().compose(V(x, y, z), q, V(s[0], s[1], s[2]));
const yaw = (a: number) => new THREE.Quaternion().setFromAxisAngle(UP, a);
const roll = (a: number) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a);
const H = (x: number, z: number) => madridHeight(x, z);

function put(kit: Kit, geo: THREE.BufferGeometry, p: Paint, m: THREE.Matrix4) {
  kit.add(p.mat ?? 'city', geo, p.cls, p.cell, m, p);
  geo.dispose();
}
/** an ellipsoid (or sphere) with semi-axes r */
function ellipsoid(kit: Kit, r: [number, number, number], ws: number, hs: number, p: Paint, c: THREE.Vector3, q?: THREE.Quaternion) {
  put(kit, new THREE.SphereGeometry(1, ws, hs), p, trs(c.x, c.y, c.z, q, r));
}
/** a (tapering) cylinder from a to b */
function rod(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, seg: number, p: Paint) {
  const d = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1, false).translate(0, d.length() / 2, 0);
  put(kit, g, p, trs(a.x, a.y, a.z, Q(UP, d)));
}
/** a torus round `normal` at c; `band` stretches the tube along the normal (a flat band); `arc` from the local +x up */
function ring(kit: Kit, c: THREE.Vector3, normal: THREE.Vector3, R: number, r: number, radial: number, tubular: number, p: Paint, band = 1, arc = Math.PI * 2) {
  put(kit, new THREE.TorusGeometry(R, r, radial, tubular, arc), p, trs(c.x, c.y, c.z, Q(V(0, 0, 1), normal), [1, 1, band]));
}
/** a square pyramid (top 0) or frustum (top = the top's share of the base) with half sides hx, hz */
function pyramid(kit: Kit, x: number, y: number, z: number, hx: number, hz: number, h: number, top: number, p: Paint) {
  const pts: [number, number][] = top > 0 ? [[1, 0], [top, 1], [0.0001, 1]] : [[1, 0], [0.0001, 1]];
  const g = new THREE.LatheGeometry(pts.map(([r, yy]) => new THREE.Vector2(r, yy)), 4).rotateY(Math.PI / 4);
  put(kit, g, p, trs(x, y, z, undefined, [hx * Math.SQRT2, h, hz * Math.SQRT2]));
}
/** a vertical wall through plan points from yb(i) to yt(i); it faces UP x (direction of travel) */
function strip(kit: Kit, pts: [number, number][], yb: (i: number) => number, yt: (i: number) => number, p: Paint) {
  kit.grid([pts.map(([x, z], i) => V(x, yb(i), z)), pts.map(([x, z], i) => V(x, yt(i), z))], p);
}
/** a band between two plan polylines a -> b; it faces (b - a) x (direction of travel) */
function band(kit: Kit, a: [number, number][], b: [number, number][], ya: (i: number) => number, yb: (i: number) => number, p: Paint) {
  kit.grid([a.map(([x, z], i) => V(x, ya(i), z)), b.map(([x, z], i) => V(x, yb(i), z))], p);
}
/** The Anillo's road height over the x -280 rail bridge (its control points there carry y). */
function anilloRailY(z: number) {
  const pts = ANILLO.filter((p) => p[0] === RAIL.bridges[1] && p[2] !== undefined) as [number, number, number][];
  pts.sort((a, b) => a[1] - b[1]);
  const [a, b] = [pts[0], pts[pts.length - 1]];
  return a[2] + ((b[2] - a[2]) * (z - a[1])) / (b[1] - a[1]);
}

// =============================================================================================
// D3 Paseo

/** The Glorieta del Globo: island, kerb, basin, plinth and the armillary sphere (LANDMARKS 6.1). */
function glorieta(kit: Kit, lod: Lod) {
  const G = LM.globo, cx = G.x, cz = G.z, g = G.y;
  const ax = G.w / 2, az = G.d / 2;
  if (lod === 0) {
    const n = 48;
    const ell = (f: number, i: number): [number, number] => {
      const t = (i / n) * Math.PI * 2;
      return [cx + Math.cos(t) * ax * f, cz + Math.sin(t) * az * f];
    };
    // the kerb: outer wall, then its top going inwards
    const out = Array.from({ length: n + 1 }, (_, i) => ell(1, i));
    const inn = Array.from({ length: n + 1 }, (_, i) => ell(0.985, i));
    strip(kit, out, (i) => H(...out[i]) - 0.3, (i) => H(...out[i]) + 0.25, GRANITE);
    band(kit, out, inn, (i) => H(...out[i]) + 0.25, (i) => H(...inn[i]) + 0.25, GRANITE);
    // the lawn from the kerb in to the basin (rows outer -> inner face up)
    const m = 32, rows: THREE.Vector3[][] = [];
    for (const f of [1, 0.66, 0.33, 0]) {
      rows.push(Array.from({ length: m + 1 }, (_, i) => {
        const t = (i / m) * Math.PI * 2;
        const ex = cx + Math.cos(t) * ax * 0.985, ez = cz + Math.sin(t) * az * 0.985;
        const bx = cx + Math.cos(t) * 14.6, bz = cz + Math.sin(t) * 14.6;
        const x = bx + (ex - bx) * f, z = bz + (ez - bz) * f;
        return V(x, H(x, z) + 0.15, z);
      }));
    }
    kit.grid(rows, LAWN);
    // the low basin r 14 round the plinth, and its still water
    kit.lathe([[14.6, g - 0.4], [14.6, g + 0.55], [14.1, g + 0.75], [13.6, g + 0.55], [13.6, g - 0.2]], 48, GRANITE, [cx, 0, cz]);
    const water: THREE.Vector3[] = [V(cx, g + 0.4, cz)];
    for (let i = 0; i <= 48; i++) { const t = (i / 48) * Math.PI * 2; water.push(V(cx + Math.cos(t) * 13.65, g + 0.4, cz - Math.sin(t) * 13.65)); }
    kit.fan(water, POOL);
    // plinth: three stepped granite drums r 9, 7, 5 of 2 m (to g + 6), and the 2 m bronze ring stand
    kit.cylinder(9, 9, 2.3, 32, GRANITE, [cx, g - 0.3, cz]);
    kit.cylinder(7, 7, 2, 32, GRANITE, [cx, g + 2, cz]);
    kit.cylinder(5, 5, 2, 32, GRANITE, [cx, g + 4, cz]);
    kit.lathe([[2.6, 0], [2.6, 0.3], [1.2, 0.6], [0.8, 1.2], [0.9, 1.7], [1.6, 2.0]], 24, BRONZE, [cx, g + 6, cz]);
  } else {
    kit.cylinder(1, 1, 0.55, 12, LAWN, trs(cx, g - 0.3, cz, undefined, [ax, 1, az]));
    kit.lathe([[9, -0.3], [9, 2], [7, 2], [7, 4], [5, 4], [5, 6], [1.6, 8], [0.001, 8]], 10, GRANITE, [cx, g, cz]);
  }
  // the armillary sphere: 16 m across, its centre 16 m over the ground; the axis 40.4 degrees up toward the north
  const C = V(cx, g + 16, cz), R = 8;
  const lat = (40.4 * Math.PI) / 180, obl = (23.4 * Math.PI) / 180;
  const A = V(0, Math.sin(lat), -Math.cos(lat)).normalize();
  const E = V(1, 0, 0);
  const col2 = A.clone().cross(E).normalize();
  const ecl = A.clone().applyAxisAngle(E, obl);
  if (lod === 0) {
    ring(kit, C, A, R, 0.2, 6, 48, BRONZE); // equator
    ring(kit, C, ecl, R, 0.16, 6, 48, BAND, 4); // the ecliptic: a wider band with ticks
    ring(kit, C, E, R, 0.2, 6, 48, BRONZE); // the two colures
    ring(kit, C, col2, R, 0.2, 6, 48, BRONZE);
    for (const s of [1, -1]) {
      ring(kit, C.clone().addScaledVector(A, s * R * Math.sin(obl)), A, R * Math.cos(obl), 0.12, 4, 48, BRONZE); // tropics
      ring(kit, C.clone().addScaledVector(A, s * R * Math.cos(obl)), A, R * Math.sin(obl), 0.12, 4, 24, BRONZE); // polar circles
    }
    // the axis rod, out 2 m beyond the sphere, and the gilded sun ball at the centre
    rod(kit, C.clone().addScaledVector(A, -(R + 2)), C.clone().addScaledVector(A, R + 2), 0.22, 0.22, 8, BRONZE);
    ellipsoid(kit, [1.2, 1.2, 1.2], 16, 12, GILT, C);
    ellipsoid(kit, [0.45, 0.45, 0.45], 8, 6, GILT, C.clone().addScaledVector(A, R + 2));
  } else {
    ring(kit, C, A, R, 0.25, 3, 12, BRONZE);
    ring(kit, C, E, R, 0.25, 3, 12, BRONZE);
  }
}

/** The plaza either side of the slot (outside its cut). */
const plazaY = (z: number) => H(15.5, z);
/** The underpass road's surface on its centre line. */
const slotRoad = (z: number) => H(UNDERPASS.x, z);

/** Columna geometry numbers the tests share. */
export const COLUMNA = {
  /** the lid's underside at its south mouth: the underpass floor + 6.9 */
  under: UNDERPASS.floorY + UNDERPASS.lid.clear,
  /** ... and at its north mouth, where the smoothed road under the lid is still 0.7 m higher (42.5) */
  underN: 42.5 + UNDERPASS.lid.clear,
  /** the plaza on the lid */
  top: 50.2,
  /** the walls' faces toward the road (4.2 m beyond the corridor's edge) */
  inner: 13.8,
  /** the mouth piers' width and depth */
  pier: 3.6, pierD: 1.6,
};

/** The Plaza de la Columna: lid, mouths, ramp walls, the column and La Navegante (LANDMARKS 6.3). */
function columna(kit: Kit, lod: Lod) {
  const U = UNDERPASS, L = U.lid, K = COLUMNA;
  const zc = (L.z0 + L.z1) / 2, len = L.z1 - L.z0;
  const { under, top, inner, pier } = K;
  /** the underside slopes with the road under it, 6.9 m clear everywhere */
  const underAt = (z: number) => K.underN + ((under - K.underN) * (z - L.z0)) / len;
  // the lid slab (its bottom face sloping) and its paving round the column
  const slab = new THREE.BoxGeometry(L.w, 1, len);
  const sp = slab.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) sp.setY(i, sp.getY(i) > 0 ? top : underAt(zc + sp.getZ(i)));
  slab.computeVertexNormals();
  put(kit, slab, GRANITE, trs(U.x, 0, zc));
  if (lod === 0) {
    kit.cylinder(14, 14, 0.04, 32, { ...SETTS, tint: '#efe6d6' }, [U.x, top, zc]);
    // four small fountain basins round the column (their jets are fx's, at x +-10, z +-30)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const fx = U.x + sx * 10, fz = zc + sz * 30;
      kit.lathe([[2.4, 0], [2.4, 0.5], [2.1, 0.6], [1.9, 0.5], [1.9, 0.1]], 16, WARM_GRANITE, [fx, top, fz]);
      const disc: THREE.Vector3[] = [V(fx, top + 0.35, fz)];
      for (let i = 0; i <= 16; i++) { const t = (i / 16) * Math.PI * 2; disc.push(V(fx + Math.cos(t) * 1.95, top + 0.35, fz - Math.sin(t) * 1.95)); }
      kit.fan(disc, POOL);
    }
  }
  // the underpass's side walls under the lid
  for (const s of [-1, 1]) kit.box(0.8, K.underN - U.floorY + 0.2, len, GRANITE, [U.x + s * (inner + 0.4), U.floorY - 0.2, zc]);
  // the two mouths: rusticated piers, a flat head 6.9 m clear, a keystone, two bronze lanterns
  const parapet = top + 1.2;
  for (const [zf, dir] of [[L.z0, -1], [L.z1, 1]] as const) {
    const zm = zf + (dir * K.pierD) / 2, hu = underAt(zf);
    for (const s of [-1, 1]) kit.box(pier, parapet - U.floorY + 0.2, K.pierD, GRANITE_R, [U.x + s * (inner + pier / 2), U.floorY - 0.2, zm]);
    kit.box(2 * inner, parapet - hu, K.pierD, GRANITE_R, [U.x, hu, zm]);
    if (lod === 0) {
      kit.box(1.8, parapet - hu + 0.4, K.pierD + 0.4, WARM_GRANITE, [U.x, hu, zm]);
      for (const s of [-1, 1]) {
        const lx = U.x + s * (inner + pier / 2);
        kit.cylinder(0.1, 0.16, 2.2, 6, IRON, [lx, parapet, zm]);
        kit.box(0.55, 0.75, 0.55, LANTERN, [lx, parapet + 2.2, zm]);
        kit.cylinder(0.05, 0.42, 0.35, 4, IRON, [lx, parapet + 2.95, zm, Math.PI / 4]);
      }
    }
  }
  // the ramps' retaining walls with balustrades, from where the slot is about a metre deep to the mouths
  const ramps: [number, number][] = [[-700, L.z0 - K.pierD], [L.z1 + K.pierD, -390]];
  for (const [za, zb] of ramps) {
    const steps = Math.ceil((zb - za) / 5);
    const zs = Array.from({ length: steps + 1 }, (_, i) => za + ((zb - za) * i) / steps);
    for (const s of [-1, 1]) {
      const xi = U.x + s * inner, xo = U.x + s * (inner + 0.8);
      if (lod) {
        const zm = (za + zb) / 2, lo = Math.min(slotRoad(za), slotRoad(zb)) - 0.3;
        kit.box(0.8, plazaY(zm) + 1.1 - lo, zb - za, GRANITE, [U.x + s * (inner + 0.4), lo, zm]);
        continue;
      }
      const fwd = (x: number): [number, number][] => zs.map((z) => [x, z]);
      // a wall travelling +z faces +x: the face looking `look` runs +z when look > 0
      const facing = (x: number, look: number) => (look > 0 ? fwd(x) : fwd(x).reverse());
      const inF = facing(xi, -s), outF = facing(xo, s);
      strip(kit, inF, (i) => slotRoad(inF[i][1]) - 0.3, (i) => plazaY(inF[i][1]), GRANITE);
      strip(kit, inF, (i) => plazaY(inF[i][1]), (i) => plazaY(inF[i][1]) + 1.1, BALUSTERS);
      strip(kit, outF, (i) => plazaY(outF[i][1]) - 0.2, (i) => plazaY(outF[i][1]) + 1.1, BALUSTERS);
      // the coping, facing up
      const a = s > 0 ? fwd(xo) : fwd(xo).reverse(), b = s > 0 ? fwd(xi) : fwd(xi).reverse();
      band(kit, a, b, (i) => plazaY(a[i][1]) + 1.25, (i) => plazaY(b[i][1]) + 1.25, GRANITE);
      for (let z = za + 4; z < zb - 2; z += 9) kit.box(0.8, 1.45, 0.8, GRANITE, [U.x + s * (inner + 0.4), plazaY(z) - 0.1, z]);
    }
  }
  // the column: pedestal 8 x 8 x 6, base, fluted shaft, capital, figure plinth (to plaza + 36), figure (to + 40)
  const y0 = top, x = U.x;
  kit.box(9.6, 0.6, 9.6, GRANITE, [x, y0, zc]);
  kit.box(8, 4.8, 8, WARM_GRANITE, [x, y0 + 0.6, zc]);
  kit.box(8.8, 0.6, 8.8, GRANITE, [x, y0 + 5.4, zc]);
  if (lod) {
    kit.lathe([[1.9, 0], [1.6, 1], [1.4, 26], [2.3, 28], [1.3, 30]], 8, WARM_GRANITE, [x, y0 + 6, zc]);
    kit.lathe([[0.9, 0], [0.6, 2.4], [0.35, 3.7], [0.001, 4]], 8, BRONZE, [x, y0 + 36, zc]);
    return;
  }
  // carved panels (abstract laurel coffers) and four bronze lamp standards on the plinth's corners
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    kit.quad(5, 3, { cls: MAT.STONE, cell: CELL_A.COFFERS, tile: [2.5, 1.5], tint: '#efe4d0' }, trs(x + Math.sin(a) * 4.02, y0 + 1.5, zc + Math.cos(a) * 4.02, yaw(a)));
    const lx = x + (k & 1 ? 1 : -1) * 4.4, lz = zc + (k & 2 ? 1 : -1) * 4.4;
    kit.cylinder(0.1, 0.18, 4, 6, BRONZE, [lx, y0 + 0.6, lz]);
    ellipsoid(kit, [0.35, 0.35, 0.35], 8, 6, LANTERN, V(lx, y0 + 4.9, lz));
  }
  kit.lathe([[2.1, 0], [2.1, 0.35], [1.9, 0.5], [1.95, 0.7], [1.7, 0.85], [1.6, 1.0]], 24, WARM_GRANITE, [x, y0 + 6, zc]);
  // the fluted shaft: 16 flutes, 3.2 to 2.8 m across, 25 m
  const cols = 64, rows: THREE.Vector3[][] = [];
  for (const [hh, r] of [[0, 1.6], [12.5, 1.53], [25, 1.4]] as const) {
    rows.push(Array.from({ length: cols + 1 }, (_, j) => {
      const t = (j / cols) * Math.PI * 2;
      const rr = r * (1 - 0.045 * (0.5 - 0.5 * Math.cos(16 * t)));
      return V(x + Math.cos(t) * rr, y0 + 7 + hh, zc + Math.sin(t) * rr);
    }));
  }
  kit.grid(rows, WARM_GRANITE);
  kit.lathe([[1.45, 0], [1.55, 0.3], [1.6, 0.7], [1.9, 1.3], [2.3, 1.8], [2.3, 2.0]], 24, WARM_GRANITE, [x, y0 + 32, zc]);
  kit.box(4.6, 0.5, 4.6, WARM_GRANITE, [x, y0 + 34, zc]);
  kit.cylinder(1.3, 1.4, 1.5, 16, GRANITE, [x, y0 + 34.5, zc]);
  navegante(kit, V(x, y0 + 36, zc));
}

/** La Navegante: a cloaked woman holding an astrolabe up to the north, 4 m, in bronze. */
function navegante(kit: Kit, b: THREE.Vector3) {
  kit.lathe([[0.95, 0], [0.92, 0.4], [0.78, 1.4], [0.58, 2.2], [0.44, 2.65], [0.3, 2.95], [0.001, 3.05]], 12, BRONZE, [b.x, b.y, b.z]);
  // the cloak falling behind her (to the south): a half lathe
  kit.lathe([[1.05, 0.05], [0.95, 1.3], [0.7, 2.3], [0.46, 2.85]], 8, BRONZE, trs(b.x, b.y, b.z, yaw(-Math.PI / 2)), Math.PI);
  ellipsoid(kit, [0.3, 0.34, 0.3], 10, 8, BRONZE, V(b.x, b.y + 3.3, b.z - 0.04));
  // the raised right arm with the astrolabe held up toward the north; the left arm at her side
  const sh = V(b.x + 0.32, b.y + 2.75, b.z), hand = V(b.x + 0.2, b.y + 3.35, b.z - 0.55);
  rod(kit, sh, hand, 0.11, 0.08, 6, BRONZE);
  rod(kit, V(b.x - 0.34, b.y + 2.7, b.z), V(b.x - 0.48, b.y + 1.7, b.z - 0.12), 0.11, 0.08, 6, BRONZE);
  const ac = V(hand.x, hand.y + 0.15, hand.z - 0.15);
  ring(kit, ac, V(0, 0.2, -1), 0.38, 0.05, 4, 16, GILT);
  ring(kit, ac, V(1, 0, 0), 0.3, 0.035, 3, 12, GILT);
}

/** The x -280 rail bridge: four granite corner pylons with iron lanterns and the plate-girder fascias (massing). */
function railBridge(kit: Kit, lod: Lod) {
  const bx = RAIL.bridges[1], P = RAIL.pylon;
  for (const s of [-1, 1]) for (const z of [RAIL.z - RAIL.halfW - 2.9, RAIL.z + RAIL.halfW + 2.9]) {
    const x = bx + s * P.off, gy = H(x, z) - 0.1;
    if (lod) { kit.box(P.size, P.h, P.size, GRANITE_R, [x, gy, z]); continue; }
    kit.box(P.size, P.h - 0.6, P.size, GRANITE_R, [x, gy, z]);
    kit.box(P.size, 0.25, P.size, GRANITE, [x, gy + P.h - 0.6, z]);
    kit.box(0.6, 0.35, 0.6, LANTERN, [x, gy + P.h - 0.35, z]);
  }
  // the plate-girder fascias along both sides of the deck, their top 0.5 m (and more) under the road
  const [d0, d1] = RAIL.deck;
  const yTop = Math.min(anilloRailY(d0), anilloRailY(d1)) - 0.55;
  for (const s of [-1, 1]) kit.box(0.4, 1.9, d1 - d0 + 2, GIRDER, [bx + s * 8.2, yTop - 1.9, (d0 + d1) / 2]);
}

/** The Alameda's glass pavilion and stone colonnade (massing; LANDMARKS 6.4). */
function alameda(kit: Kit, lod: Lod) {
  const P = LM.alamedaPavilion, gy = H(P.x, P.z) - 0.2;
  kit.box(P.w, 1.4, P.d, BRICK, [P.x, gy, P.z]);
  kit.box(P.w - 2, 3.6, P.d - 4, { ...GLASS, tile: [3, 3.6] }, [P.x, gy + 1.4, P.z]);
  // the barrel vault along x (a half cylinder, its ends closed) and the little glass dome
  const vr = (P.d - 4) / 2;
  put(kit, new THREE.CylinderGeometry(vr, vr, P.w - 2, lod ? 8 : 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), GLASS, trs(P.x, gy + 5, P.z));
  if (lod === 0) kit.lathe([[3, 0], [2.7, 0.9], [1.6, 1.7], [0.001, 2.0]], 12, GLASS, [P.x, gy + 5 + vr - 1.2, P.z]);
  // the colonnade: a semicircle of 14 columns open to the lake (west), stylobate and entablature
  const C = LM.alamedaColonnade, cy = H(C.x, C.z) - 0.2, r = 15, ccx = C.x + 8;
  const seg = lod ? 8 : 12;
  // the lathe's arc runs from +z round +x; turned by pi it covers the west half
  kit.lathe([[r + 1.2, 0], [r + 1.2, 0.8], [r - 1.2, 0.8], [r - 1.2, 0]], seg, LIME, trs(ccx, cy, C.z, yaw(Math.PI)), Math.PI);
  kit.lathe([[r + 0.9, 0], [r + 0.9, 1.2], [r - 0.9, 1.2], [r - 0.9, 0]], seg, LIME, trs(ccx, cy + 6.8, C.z, yaw(Math.PI)), Math.PI);
  if (lod === 0) for (let k = 0; k < 14; k++) {
    const a = Math.PI + (k / 13) * Math.PI;
    kit.cylinder(0.38, 0.42, 6, 6, LIME, [ccx + Math.sin(a) * r, cy + 0.8, C.z + Math.cos(a) * r]);
  }
}

// =============================================================================================
// D4 Diosa

/** The Fuente de la Diosa: rim, rock, shell chariot, two bulls and the goddess with the wheat sheaf (LANDMARKS 7.1). */
function diosa(kit: Kit, lod: Lod) {
  const cx = DIOSA.x, cz = DIOSA.z, w = DIOSA.level;
  const rim = w + 0.6;
  // the stone rim (outer face up, over the top, inner face down) and an outer step
  if (lod === 0) {
    kit.lathe([[18.6, w - 0.6], [18.6, rim - 0.2], [18.4, rim], [17.6, rim], [17.4, rim - 0.2], [17.4, w - 1.0]], 64, WARM_GRANITE, [cx, 0, cz]);
    kit.lathe([[20.0, w - 0.4], [20.0, w + 0.5], [18.6, w + 0.5]], 64, GRANITE, [cx, 0, cz]);
    // the eight bronze spouts of the arching jets on the rim, each a small head with its lip toward the centre
    for (let k = 0; k < 8; k++) {
      const a = ((k + 0.5) / 8) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      ellipsoid(kit, [0.45, 0.4, 0.4], 8, 6, BRONZE, V(cx + ca * 17.9, rim + 0.35, cz + sa * 17.9), yaw(-a));
      kit.tube([V(cx + ca * 17.8, rim + 0.45, cz + sa * 17.8), V(cx + ca * 17.3, rim + 0.55, cz + sa * 17.3), V(cx + ca * 17.2, rim + 0.3, cz + sa * 17.2)], 0.12, 6, 4, BRONZE);
    }
  } else kit.lathe([[18.6, w - 0.6], [18.6, rim], [17.4, rim], [17.4, w - 1.0]], 16, WARM_GRANITE, [cx, 0, cz]);
  // the rocky mound r 5, 2.4 m over the water, a little rough
  const rock0 = w - 0.9, rockTop = w + 2.4;
  if (lod === 0) {
    const prof: [number, number][] = [[5.2, rock0], [4.8, w + 0.5], [3.9, w + 1.4], [2.6, w + 2.1], [1.0, rockTop], [0.001, rockTop + 0.05]];
    const seg = 16, rows: THREE.Vector3[][] = [];
    for (let i = 0; i < prof.length; i++) {
      rows.push(Array.from({ length: seg + 1 }, (_, j) => {
        const t = (j / seg) * Math.PI * 2, jj = j % seg;
        const nz = i === 0 || i === prof.length - 1 ? 0 : 0.35 * Math.sin(jj * 2.3 + i * 1.7) * Math.cos(jj * 0.9 + i);
        const r = prof[i][0] + nz;
        return V(cx + Math.cos(t) * r, prof[i][1] + 0.6 * nz, cz + Math.sin(t) * r);
      }));
    }
    kit.grid(rows, ROCK);
  } else kit.lathe([[5.2, rock0], [3.5, w + 1.6], [0.001, rockTop]], 8, ROCK, [cx, 0, cz]);
  // the scallop-shell chariot, 6 m across, its open back to the west, on two wheels; it heads east
  const sx = cx + 0.6, sy = rockTop - 0.3;
  if (lod === 0) {
    const prof: [number, number][] = [[0.3, 0], [1.6, 0.25], [2.5, 0.6], [2.9, 1.1], [3.05, 1.45]]; // low, so she shows over it
    const cols = 24, rows: THREE.Vector3[][] = [];
    for (const [r, y] of prof) {
      rows.push(Array.from({ length: cols + 1 }, (_, j) => {
        const a = -Math.PI / 2 + (j / cols) * Math.PI;
        const rib = j % 2 ? 0.93 : 1; // twelve ribs
        return V(sx + Math.cos(a) * r * rib * 0.75, sy + y, cz + Math.sin(a) * r * rib);
      }));
    }
    kit.grid(rows, MARBLE);
    kit.grid(rows.slice().reverse().map((row) => row.map((p) => V(sx + (p.x - sx) * 0.96, p.y + 0.02, cz + (p.z - cz) * 0.96))), MARBLE);
    for (const s of [-1, 1]) ring(kit, V(sx + 0.4, sy + 0.9, cz + s * 2.4), V(0, 0, 1), 1.1, 0.14, 4, 16, BRONZE);
  } else kit.lathe([[0.4, 0], [2.5, 0.6], [3.0, 1.45]], 8, MARBLE, [sx, sy, cz], Math.PI);
  // two bronze bulls striding out of the water ahead of the chariot
  for (const s of [-1, 1]) bull(kit, lod, V(cx + 8.2, w, cz + s * 1.9), s);
  // the goddess, seated, 4 m, the wheat sheaf raised in her right hand: its top 9 m over the water
  goddess(kit, lod, V(sx - 0.6, sy + 0.4, cz));
}

/** One bull facing +x: body, chest, lowered head, horns, legs (one foreleg raised), tail. */
function bull(kit: Kit, lod: Lod, at: THREE.Vector3, side: number) {
  const y = at.y + 1.3;
  if (lod) {
    kit.box(3.2, 1.4, 1.2, BRONZE, [at.x, y - 0.4, at.z]);
    kit.box(0.9, 0.8, 0.7, BRONZE, [at.x + 2.0, y - 0.3, at.z]);
    return;
  }
  ellipsoid(kit, [1.6, 0.8, 0.65], 12, 8, BRONZE, V(at.x, y + 0.3, at.z));
  ellipsoid(kit, [0.75, 0.85, 0.72], 10, 6, BRONZE, V(at.x + 1.1, y + 0.35, at.z));
  kit.box(0.7, 0.75, 0.6, BRONZE, trs(at.x + 2.05, y - 0.05, at.z, roll(-0.5)));
  ellipsoid(kit, [0.32, 0.3, 0.32], 8, 6, BRONZE, V(at.x + 2.45, y - 0.25, at.z));
  for (const h of [-1, 1]) {
    kit.tube([V(at.x + 2.1, y + 0.5, at.z + h * 0.25), V(at.x + 2.2, y + 0.75, at.z + h * 0.6), V(at.x + 2.5, y + 1.0, at.z + h * 0.62)], 0.07, 6, 4, GILT);
  }
  const legs: [number, number, number][] = [[1.1, 1, 0], [1.1, -1, 1], [-1.1, 1, 0], [-1.1, -1, 0]];
  for (const [dx, dz, raised] of legs) {
    const top = V(at.x + dx, y + 0.1, at.z + dz * 0.4);
    if (raised) {
      const knee = V(top.x + 0.55, y - 0.35, top.z + side * 0.05);
      rod(kit, top, knee, 0.2, 0.15, 6, BRONZE);
      rod(kit, knee, V(knee.x + 0.15, y - 0.95, knee.z), 0.15, 0.1, 6, BRONZE);
    } else rod(kit, top, V(top.x + (dx > 0 ? 0.25 : -0.2), at.y - 0.3, top.z), 0.2, 0.1, 6, BRONZE);
  }
  kit.tube([V(at.x - 1.55, y + 0.5, at.z), V(at.x - 1.85, y + 0.2, at.z + 0.1), V(at.x - 1.9, y - 0.5, at.z + 0.2)], 0.06, 6, 3, BRONZE);
}

/** The goddess seated on the chariot, facing east: robe, shoulders, head with a wheat wreath, the sheaf and sceptre. */
function goddess(kit: Kit, lod: Lod, b: THREE.Vector3) {
  const sheafTop = DIOSA.level + 9;
  if (lod) {
    kit.lathe([[1.4, 0], [0.9, 1.8], [0.45, 2.9], [0.3, 3.6], [0.001, 3.9]], 8, MARBLE, [b.x, b.y, b.z]);
    kit.cylinder(0.25, 0.3, sheafTop - (b.y + 3.2), 6, GILT, [b.x + 0.35, b.y + 3.2, b.z + 0.75]);
    return;
  }
  kit.lathe([[1.5, 0], [1.45, 0.4], [1.2, 1.2], [0.9, 1.8], [0.62, 2.5], [0.5, 2.95], [0.001, 3.1]], 16, MARBLE, [b.x, b.y, b.z]);
  ellipsoid(kit, [0.95, 0.45, 0.75], 10, 6, MARBLE, V(b.x + 0.7, b.y + 1.5, b.z)); // the lap
  ellipsoid(kit, [0.4, 0.55, 0.62], 10, 6, MARBLE, V(b.x, b.y + 2.95, b.z)); // the shoulders
  const hy = b.y + 3.65;
  ellipsoid(kit, [0.3, 0.36, 0.3], 10, 8, MARBLE, V(b.x + 0.05, hy, b.z));
  // the wheat wreath with its spikes
  ring(kit, V(b.x + 0.05, hy + 0.18, b.z), UP, 0.3, 0.06, 4, 12, GILT);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    kit.cylinder(0.001, 0.06, 0.28, 4, GILT, [b.x + 0.05 + Math.cos(a) * 0.3, hy + 0.2, b.z + Math.sin(a) * 0.3]);
  }
  // the right arm (+z side) raised with the sheaf: twelve stalks bound at the hand, the ears a cone
  const sh = V(b.x + 0.05, b.y + 3.05, b.z + 0.55), hand = V(b.x + 0.35, b.y + 4.5, b.z + 0.75);
  rod(kit, sh, hand, 0.13, 0.1, 6, MARBLE);
  const earsY = sheafTop - 0.9;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2, rr = 0.12 + 0.06 * (k % 3);
    rod(kit, V(hand.x + Math.cos(a) * 0.08, hand.y - 0.6, hand.z + Math.sin(a) * 0.08), V(hand.x + Math.cos(a) * rr * 2.2, earsY, hand.z + Math.sin(a) * rr * 2.2), 0.03, 0.03, 4, GILT);
  }
  kit.cylinder(0.001, 0.55, 0.9, 8, GILT, [hand.x, earsY, hand.z]);
  // the left arm and the sceptre
  rod(kit, V(b.x + 0.1, b.y + 2.85, b.z - 0.6), V(b.x + 0.75, b.y + 2.0, b.z - 0.75), 0.12, 0.1, 6, MARBLE);
  rod(kit, V(b.x + 0.75, b.y + 0.4, b.z - 0.8), V(b.x + 0.75, b.y + 4.0, b.z - 0.8), 0.05, 0.05, 6, GILT);
  ellipsoid(kit, [0.14, 0.14, 0.14], 6, 4, GILT, V(b.x + 0.75, b.y + 4.05, b.z - 0.8));
}

/** The Palacio del Telégrafo: white body over an arcade base, turrets, the clock tower to 70 m (LANDMARKS 7.2). */
function telegrafo(kit: Kit, lod: Lod) {
  const T = LM.telegrafo, g = T.y, b = g - 0.3;
  const x0 = T.x - T.w / 2, x1 = T.x + T.w / 2, z0 = T.z - T.d / 2, z1 = T.z + T.d / 2;
  const cor = g + 28; // the cornice's top
  const order: Paint = { cls: MAT.STONE, cell: CELL_A.STOREY_GRAND_ORDER, tile: [5, 10.5] };
  kit.box(T.w, g + 6 - b, T.d, { cls: MAT.STONE, cell: CELL_A.GROUND_ARCADE, tint: '#fbf7ee', tile: [5, 6.3] }, [T.x, b, T.z]);
  kit.box(T.w, cor - 1 - (g + 6), T.d, order, [T.x, g + 6, T.z]);
  kit.box(T.w + 1.6, 1, T.d + 1.6, CORNICE, [T.x, cor - 1, T.z]);
  pyramid(kit, T.x, cor, T.z, T.w / 2 - 1.2, T.d / 2 - 1.2, 5, 0.86, SLATE); // the slate mansard
  // four corner turrets 10 x 10 to 36 m, slate pyramid caps to 42 m
  for (const [tx, tz] of [[x0 + 5, z0 + 5], [x1 - 5, z0 + 5], [x0 + 5, z1 - 5], [x1 - 5, z1 - 5]]) {
    kit.box(10, g + 35.2 - b, 10, order, [tx, b, tz]);
    kit.box(10.8, 0.8, 10.8, CORNICE, [tx, g + 35.2, tz]);
    pyramid(kit, tx, g + 36, tz, 5, 5, 6, 0, SLATE);
    if (lod === 0) kit.lathe([[0.35, 0], [0.5, 0.4], [0.2, 0.9], [0.4, 1.2], [0.001, 1.6]], 6, GILT, [tx, g + 41.2, tz]);
  }
  // the clock tower at the centre of the west façade, facing the fountain: 14 x 14 to 56 m, stage to 64, spire to 70
  const cx = x0 + 7, cz = T.z;
  kit.box(14, g + 55 - b, 14, { ...order, tile: [3.5, 8] }, [cx, b, cz]);
  kit.box(15, 1, 15, CORNICE, [cx, g + 55, cz]);
  kit.box(10.4, 8, 10.4, WHITE_STONE, [cx, g + 56, cz]);
  kit.box(12, 0.6, 12, CORNICE, [cx, g + 64, cz]);
  pyramid(kit, cx, g + 64.6, cz, 5, 5, 70 - 64.6, 0, SLATE);
  if (lod) {
    kit.box(4, 8, 64, { cls: MAT.STONE, cell: CELL_A.GROUND_ARCADE, tint: '#fbf7ee', tile: [7.1, 8] }, [x0 - 2, b, cz]);
    return;
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    kit.box(1.6, 8, 1.6, WHITE_STONE, [cx + sx * 5.2, g + 56, cz + sz * 5.2]);
    pyramid(kit, cx + sx * 5.2, g + 64.6, cz + sz * 5.2, 0.7, 0.7, 3.2, 0, SLATE);
  }
  // the four clock faces (tick marks, no numerals), each one atlas tile (tiles start at the face's edge), and lit windows under them
  const fy = g + 57.2, off = 5.25;
  const fs = 5.5, face: Paint = { cls: MAT.STONE, cell: CELL_A.CLOCK_FACE, tile: [fs, fs], ao: 0 };
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    kit.quad(fs, fs, face, trs(cx + Math.sin(a) * off, fy, cz + Math.cos(a) * off, yaw(a)));
  }
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    kit.quad(3, 1.4, WARM_GLOW, trs(cx + Math.sin(a) * 7.03, g + 50, cz + Math.cos(a) * 7.03, yaw(a)));
  }
  // the roof balustrade with urns
  kit.box(T.w - 0.6, 1.1, 0.4, BALUSTERS, [T.x, cor, z0 + 0.4]);
  kit.box(T.w - 0.6, 1.1, 0.4, BALUSTERS, [T.x, cor, z1 - 0.4]);
  kit.box(0.4, 1.1, T.d - 0.6, BALUSTERS, [x0 + 0.4, cor, T.z]);
  kit.box(0.4, 1.1, T.d - 0.6, BALUSTERS, [x1 - 0.4, cor, T.z]);
  const urn: [number, number][] = [[0.3, 0], [0.45, 0.35], [0.2, 0.75], [0.35, 1.0], [0.001, 1.3]];
  for (const x of [T.x - 20, T.x, T.x + 20]) for (const z of [z0 + 0.4, z1 - 0.4]) kit.lathe(urn, 8, LIME, [x, cor + 1.1, z]);
  for (const z of [T.z - 30, T.z - 15, T.z + 15, T.z + 30]) for (const x of [x0 + 0.4, x1 - 0.4]) kit.lathe(urn, 8, LIME, [x, cor + 1.1, z]);
  // pilasters every 10 m on the four façades (none behind the clock tower)
  for (let z = z0 + 15; z <= z1 - 15; z += 10) {
    if (Math.abs(z - cz) < 10) continue;
    kit.box(0.6, 21, 1.4, WHITE_STONE, [x0 - 0.3, g + 6, z]);
    kit.box(0.6, 21, 1.4, WHITE_STONE, [x1 + 0.3, g + 6, z]);
  }
  for (let x = x0 + 15; x <= x1 - 15; x += 10) {
    kit.box(1.4, 21, 0.6, WHITE_STONE, [x, g + 6, z0 - 0.3]);
    kit.box(1.4, 21, 0.6, WHITE_STONE, [x, g + 6, z1 + 0.3]);
  }
  // dormers in the mansard
  for (let x = x0 + 12; x <= x1 - 12; x += 8) for (const z of [z0 + 2.6, z1 - 2.6]) {
    kit.box(1.8, 2.2, 1.6, { cls: MAT.STONE, cell: CELL_A.STOREY_CREAM_MIRADOR, tile: [1.8, 2.2] }, [x, cor + 0.6, z]);
    kit.cylinder(0.001, 1.35, 0.9, 4, SLATE, [x, cor + 2.8, z, Math.PI / 4]);
  }
  arcade(kit, x0, cz, b, g);
}

/** The Telégrafo's west arcade: a front wall with nine round arches 4 m in front of the façade, its terrace and balustrade. */
function arcade(kit: Kit, xFace: number, zc: number, b: number, g: number) {
  const L = 64, n = 9, pitch = L / n, ow = 4.6, spring = g + 4.2 - b, top = g + 8 - b;
  // the elevation as one outline (a comb, no holes), counter-clockwise
  const pts: THREE.Vector2[] = [new THREE.Vector2(-L / 2, 0)];
  for (let i = 0; i < n; i++) {
    const c = -L / 2 + pitch * (i + 0.5);
    pts.push(new THREE.Vector2(c - ow / 2, 0), new THREE.Vector2(c - ow / 2, spring));
    for (let k = 1; k < 8; k++) {
      const a = Math.PI - (k / 8) * Math.PI;
      pts.push(new THREE.Vector2(c + (Math.cos(a) * ow) / 2, spring + (Math.sin(a) * ow) / 2));
    }
    pts.push(new THREE.Vector2(c + ow / 2, spring), new THREE.Vector2(c + ow / 2, 0));
  }
  pts.push(new THREE.Vector2(L / 2, 0), new THREE.Vector2(L / 2, top), new THREE.Vector2(-L / 2, top));
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 1, bevelEnabled: false, curveSegments: 1 });
  // shape x -> world +z, shape y -> up, extrusion -> world -x (out from the façade): the wall spans x - 4 .. x - 3
  put(kit, geo, { cls: MAT.STONE, cell: CELL_A.LIMESTONE, tint: '#fbf7ee' }, trs(xFace - 3, b, zc, yaw(-Math.PI / 2)));
  kit.box(3.2, 0.6, L, WHITE_STONE, [xFace - 1.6, top + b - 0.6, zc]);
  kit.box(0.4, 1.1, L, BALUSTERS, [xFace - 3.6, top + b, zc]);
  for (let i = 0; i < n; i++) {
    const c = zc - L / 2 + pitch * (i + 0.5);
    ring(kit, V(xFace - 4.05, b + spring, c), V(-1, 0, 0), ow / 2 + 0.25, 0.22, 4, 12, WHITE_STONE, 1, Math.PI);
  }
}

/** The Puerta del Poniente: five openings, paired pilasters, the entablature at 15 m, the attic with the sun disc (LANDMARKS 7.3). */
function puerta(kit: Kit, lod: Lod) {
  const P = LM.puerta, g = P.y, b = g - 0.3;
  const z0 = P.z - P.d / 2;
  const body = g + 13.5 - b; // up to the entablature
  // centre x, width, jamb height (over the ground), arch radius (0: square-headed)
  const open: [number, number, number, number][] = [
    [-15, 3.5, 6, 0], [-8.25, 4.5, 6.75, 2.25], [0, 6, 8, 3], [8.25, 4.5, 6.75, 2.25], [15, 3.5, 6, 0],
  ];
  const segs = lod ? 4 : 10;
  const pts: THREE.Vector2[] = [new THREE.Vector2(-P.w / 2, 0)];
  for (const [c, wd, j, r] of open) {
    const jj = j + (g - b);
    pts.push(new THREE.Vector2(c - wd / 2, 0), new THREE.Vector2(c - wd / 2, jj));
    for (let k = 1; k < segs && r > 0; k++) {
      const a = Math.PI - (k / segs) * Math.PI;
      pts.push(new THREE.Vector2(c + Math.cos(a) * r, jj + Math.sin(a) * r));
    }
    pts.push(new THREE.Vector2(c + wd / 2, jj), new THREE.Vector2(c + wd / 2, 0));
  }
  pts.push(new THREE.Vector2(P.w / 2, 0), new THREE.Vector2(P.w / 2, body), new THREE.Vector2(-P.w / 2, body));
  put(kit, new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: P.d, bevelEnabled: false, curveSegments: 1 }),
    { cls: MAT.STONE, cell: CELL_A.GRANITE_RUSTICATED, tint: '#efe4cf' }, trs(P.x, b, z0));
  kit.box(P.w + 1, 1.5, P.d + 1, CORNICE, [P.x, g + 13.5, P.z]);
  kit.box(14, 5, 8, WARM_GRANITE, [P.x, g + 15, P.z]);
  for (const s of [-1, 1]) kit.box(13, 2.4, P.d, WARM_GRANITE, [P.x + s * 13.5, g + 15, P.z]);
  // the sun disc in relief on both faces of the attic: a gilt disc with twelve rays (no arms, no lettering)
  for (const f of [-1, 1]) {
    const fz = P.z + f * 4.05, dy = g + 17.4;
    put(kit, new THREE.CylinderGeometry(1.7, 1.7, 0.3, lod ? 8 : 24), GILT, trs(P.x, dy, fz, Q(UP, V(0, 0, f))));
    if (lod === 0) for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      kit.box(0.3, 0.75, 0.16, GILT, trs(P.x + Math.sin(a) * 1.75, dy + Math.cos(a) * 1.75, fz, roll(-a)));
    }
  }
  if (lod) return;
  // paired pilasters on both faces, with their capitals
  for (const c of [-18.6, -11.9, -4.4, 4.4, 11.9, 18.6]) for (const f of [-1, 1]) {
    const fz = P.z + f * (P.d / 2 + 0.2);
    for (const s of [-1, 1]) kit.box(0.7, body - 0.6, 0.4, LIME, [P.x + c + s * 0.55, b, fz]);
    kit.box(2.0, 0.6, 0.6, LIME, [P.x + c, b + body - 0.6, fz]);
  }
  // archivolts round the three arches on both faces
  for (const [c, , j, r] of open) {
    if (!r) continue;
    for (const f of [-1, 1]) ring(kit, V(P.x + c, g + j, P.z + f * (P.d / 2 + 0.15)), V(0, 0, 1), r + 0.3, 0.3, 4, 12, LIME, 1, Math.PI);
  }
  // four flaming urns and two trophies of stacked shields and a helmet on the side attics
  for (const x of [-17.5, -9.5, 9.5, 17.5]) {
    kit.lathe([[0.45, 0], [0.7, 0.25], [0.5, 0.6], [0.8, 1.0], [0.85, 1.35], [0.55, 1.55], [0.001, 1.6]], 12, LIME, [P.x + x, g + 17.4, P.z]);
    kit.lathe([[0.45, 0], [0.35, 0.5], [0.12, 0.85], [0.001, 0.95]], 6, GILT, [P.x + x, g + 19.0, P.z]);
  }
  for (const x of [-13.5, 13.5]) {
    kit.box(0.6, 1.0, 0.6, LIME, [P.x + x, g + 17.4, P.z]);
    for (const [dy, r] of [[0.3, 0.75], [0.6, 0.6]] as const) put(kit, new THREE.CylinderGeometry(r, r, 0.2, 12), BRONZE, trs(P.x + x, g + 17.4 + dy + 0.4, P.z, Q(UP, V(0, 0.3, 1))));
    put(kit, new THREE.SphereGeometry(0.45, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), BRONZE, trs(P.x + x, g + 18.9, P.z));
  }
}

/** The Edificio del Ave: a wedge with its rounded point to the east, a domed crown and the phoenix (massing; LANDMARKS 7.4). */
function ave(kit: Kit, lod: Lod) {
  const A = LM.ave, g = A.y, b = g - 0.3;
  const xw = A.x - A.w / 2, zn = A.z - A.d / 2, zs = A.z + A.d / 2;
  const [px, pz] = [A.x + A.w / 2 - 8, zn + 8]; // the rounded point's centre (r 8)
  const a0 = -Math.PI / 2, a1 = Math.atan2(42, 37); // round from the north face to the diagonal street front
  const poly: [number, number][] = [[xw, zn], [px, zn]];
  const ns = lod ? 3 : 6;
  for (let k = 1; k <= ns; k++) { const a = a0 + ((a1 - a0) * k) / ns; poly.push([px + Math.cos(a) * 8, pz + Math.sin(a) * 8]); }
  const tp = poly[poly.length - 1];
  poly.push([tp[0] - (42 * (zs - tp[1])) / 37, zs], [xw, zs]);
  const mx = poly.reduce((s, p) => s + p[0], 0) / poly.length, mz = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  const inset = poly.map(([x, z]) => [mx + (x - mx) * 0.95, mz + (z - mz) * 0.95] as [number, number]);
  kit.prism(poly, b, g + 5 - b, { cls: MAT.STONE, cell: CELL_A.GROUND_CAFE, tint: '#f1e8d6' });
  kit.prism(poly, g + 5, 22, { cls: MAT.STONE, cell: CELL_A.STOREY_CREAM_MIRADOR });
  kit.prism(inset, g + 27, 4, ZINC_ROOF);
  // the corner crown: drum r 7 x 6 m, slate ogee dome, lantern, the flame plinth and the phoenix (wing tips at 45 m)
  const seg = lod ? 8 : 16;
  kit.cylinder(7, 7, 6, seg, { cls: MAT.STONE, cell: CELL_A.STOREY_CREAM_MIRADOR, tile: [2.75, 3] }, [px, g + 27, pz]);
  kit.lathe([[7.3, 0], [7.0, 1.2], [5.6, 3.0], [3.0, 4.6], [1.5, 5.6], [1.0, 6.4]], seg, SLATE, [px, g + 33, pz]);
  kit.cylinder(1.1, 1.1, 1.2, lod ? 6 : 8, LIME, [px, g + 39.4, pz]);
  kit.cylinder(0.001, 1.2, 1.2, lod ? 6 : 8, GILT, [px, g + 40.6, pz]);
  if (lod) { kit.box(3.5, 2.6, 0.6, GILT, [px, g + 41.8, pz]); return; }
  // the giant order of columns round the rounded point (three storeys)
  for (let k = 0; k < 6; k++) {
    const a = a0 + ((a1 - a0) * (k + 0.5)) / 6;
    kit.cylinder(0.45, 0.5, 13, 6, LIME, [px + Math.cos(a) * 8.6, g + 8, pz + Math.sin(a) * 8.6]);
  }
  // the phoenix rising, wings half raised: body, S-neck, two fans of five feathers, a tail fan of seven
  const fy = g + 41.6;
  ellipsoid(kit, [0.5, 0.75, 0.45], 8, 6, GILT, V(px, fy + 0.4, pz));
  kit.tube([V(px, fy + 0.9, pz), V(px + 0.3, fy + 1.5, pz), V(px + 0.15, fy + 2.0, pz), V(px + 0.5, fy + 2.2, pz)], 0.13, 6, 4, GILT);
  for (const s of [-1, 1]) {
    const fan: THREE.Vector3[] = [V(px, fy + 0.8, pz + s * 0.3)];
    for (let k = 0; k <= 9; k++) {
      const a = 0.25 + (k / 9) * 1.1, r = k % 2 ? 1.5 : 2.35;
      fan.push(V(px - 0.12 * Math.cos(a) * r, fy + 0.8 + Math.sin(a) * r, pz + s * (0.3 + Math.cos(a) * r)));
    }
    kit.fan(fan, GILT);
    kit.fan([fan[0], ...fan.slice(1).reverse()], GILT);
  }
  const tail: THREE.Vector3[] = [V(px - 0.3, fy + 0.2, pz)];
  for (let k = 0; k <= 12; k++) { const a = -0.9 + (k / 12) * 1.8, r = k % 2 ? 0.9 : 1.5; tail.push(V(px - 0.3 - Math.cos(a) * r, fy + 0.1 - 0.2 * Math.abs(a), pz + Math.sin(a) * r)); }
  kit.fan(tail, GILT);
  kit.fan([tail[0], ...tail.slice(1).reverse()], GILT);
}

// ---------------------------------------------------------------------------------------------

/** TV-camera blockers: the globe, the column, the clock tower and the Puerta. */
export const CIVIC_BANDS: BandLike[] = [
  { x: LM.globo.x, z: LM.globo.z, r: 9, y0: LM.globo.y, y1: LM.globo.y + 24 },
  { x: UNDERPASS.x, z: LM.columna.z, r: 4.5, y0: COLUMNA.top, y1: COLUMNA.top + 40 },
  { x: LM.telegrafo.x - LM.telegrafo.w / 2 + 7, z: LM.telegrafo.z, r: 9, y0: LM.telegrafo.y, y1: LM.telegrafo.y + 70 },
  { x: LM.puerta.x, z: LM.puerta.z, r: 21, y0: LM.puerta.y, y1: LM.puerta.y + 20 },
];

export function civic(): DistrictDef[] {
  return [
    {
      id: 'D3',
      build(lod, kit) {
        glorieta(kit, lod);
        columna(kit, lod);
        railBridge(kit, lod);
        alameda(kit, lod);
      },
      bands: CIVIC_BANDS.slice(0, 2),
    },
    {
      id: 'D4',
      build(lod, kit) {
        diosa(kit, lod);
        telegrafo(kit, lod);
        puerta(kit, lod);
        ave(kit, lod);
      },
      bands: CIVIC_BANDS.slice(2),
    },
  ];
}
