// Village shapes (CITY.md 7.5 and 8.1): the house kinds, the churches, the bell tower, the chapels,
// the windmill towers and the kamara (a port of docs/cities/greece/lm/kit.ts lines 620-790 onto the
// Baker, plus Kato Poli's Byzantine church), and the windmills' turning sails (millWheels: one
// InstancedMesh of 5). Every shape builds in its item's frame: origin at its base, +z its front.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { HOUSE_KINDS, houseDims, houseHash, baseY, TOWN_SIZES, type HouseKind } from '../town';
import { MILLS, KAMARA } from '../places';
import { Baker, CELL, type BakeOpts } from './geo';
import type { Shape } from './props';
import { greekMaterial, GR_U } from './material';

/** Vertex colours (LANDMARKS 6). */
export const PAL = {
  whitewash: '#f4f1ea', shade: '#e6e1d6', blue: '#1f5fa8', blueDeep: '#173f78', door: '#2a5d9c',
  green: '#3f7d5a', oxblood: '#8a3b2e', glass: '#2b3a4a', terracotta: '#b75b3a', timber: '#6b4a30',
  canvas: '#f3eee2', iron: '#2b2d31', bronze: '#a07a3a', rope: '#8a7a60', capTimber: '#7c6a55',
  millBase: '#d9d2c4', ochre: '#e8d3a4', cream: '#efe4d0', rose: '#ecc9c4', shutterGreen: '#2f5a3c',
  cloisonne: '#c9a27a', byzDoor: '#5a3a26',
};
/** Whitewash and three off-whites (CITY.md 8.1). */
const WHITES = ['#f4f1ea', '#f1ede4', '#efeae0', '#f3eee6'];

// ---------- transforms and primitives (load time only) ----------
const M = () => new THREE.Matrix4();
const T = (x: number, y: number, z: number) => M().makeTranslation(x, y, z);
const RY = (a: number) => M().makeRotationY(a);
const mul = (...ms: THREE.Matrix4[]) => ms.reduce((a, b) => a.multiply(b), M());
const at = (m: THREE.Matrix4, x: number, y: number, z: number) => mul(m.clone(), T(x, y, z));

let unit: THREE.BoxGeometry | null = null;
/** A box `w` x `h` x `d` standing on the origin of `m` (its base centre). Bottom dropped unless asked. */
function box(b: Baker, w: number, h: number, d: number, m: THREE.Matrix4, colour: string, o: BakeOpts = {}, noBottom = true) {
  if (!unit) unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  b.add(unit, colour, m.clone().multiply(M().makeScale(w, h, d)), { ...o, noBottom });
}

/** A half cylinder (a barrel vault) of radius r along z, `len` long, its crown up, flattened by `flat`. */
function barrel(r: number, len: number, seg: number, flat: number) {
  return new THREE.CylinderGeometry(r, r, len, seg, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, flat, 1);
}

const W = { cell: CELL.WHITEWASH } as const;

// ---------- houses (LANDMARKS 4.1) ----------

function paintOf(v: number) {
  const h = houseHash(v, 9);
  return h < 0.7 ? PAL.door : h < 0.85 ? PAL.green : h < 0.95 ? PAL.oxblood : PAL.glass;
}

function houseShape(kind: HouseKind): Shape {
  return (b, it) => {
    const v = it.variant;
    const D = houseDims(kind, v, it.height);
    const { w, d, wallH } = D;
    const m = M();
    const h = houseHash(v, 5), h2 = houseHash(v, 10), h3 = houseHash(v, 11);
    const lit: [number, number] = [houseHash(v, 8), 0];
    if (kind === 'house_neo') {
      // a neoclassical town house: ochre, cream or rose stucco, white cornice, hipped tile roof,
      // tall shutters in rows (some open, their windows lit at night)
      const wall = h2 < 0.3 ? PAL.ochre : h2 < 0.75 ? PAL.cream : PAL.rose;
      box(b, w, wallH + 1.5, d, at(m, 0, -1.5, 0), wall, { cell: CELL.STUCCO });
      box(b, w + 0.4, 0.35, d + 0.4, at(m, 0, wallH, 0), PAL.whitewash, W, false);
      const roof = new THREE.ConeGeometry(1, 1.6, 4, 1).rotateY(Math.PI / 4)
        .scale((w / 2 + 0.2) * Math.SQRT2, 1, (d / 2 + 0.2) * Math.SQRT2).translate(0, wallH + 0.35 + 0.8, 0);
      b.add(roof, PAL.terracotta, undefined, { cell: CELL.TILES, noBottom: true });
      const sh = wallH / D.storeys;
      let k = 0;
      for (let s = 0; s < D.storeys; s++) {
        for (let x = -w / 2 + 1.2; x < w / 2 - 0.8; x += 2.1, k++) {
          const open = houseHash(v, 20 + k) < 0.45;
          box(b, 0.95, sh * 0.6, 0.1, at(m, x, s * sh + sh * 0.2, d / 2 + 0.02), open ? PAL.glass : PAL.shutterGreen,
            open ? { cell: CELL.WINDOW, lit: [houseHash(v, 40 + k), 0] } : { cell: CELL.LOUVRES });
        }
      }
      return;
    }
    const white = WHITES[Math.floor(houseHash(v, 7) * 4)];
    box(b, w, wallH + 1.5, d, at(m, 0, -1.5, 0), white, W);
    // the parapet: a slightly wider rim (the lime rounds every edge)
    box(b, w + 0.15, 0.4, d + 0.15, at(m, 0, wallH - 0.15, 0), PAL.whitewash, W, false);
    if (kind === 'house_vault' || kind === 'house_cave') {
      b.add(barrel(w / 2, d, 10, 0.55).translate(0, wallH, 0), PAL.whitewash, undefined, W);
    }
    if (kind === 'house_stack') {
      // a roof room pushed to a back corner, a pergola on the free roof, an outside stair (4 flights)
      const w2 = w * (0.45 + 0.25 * h2), d2 = d * (0.5 + 0.3 * h3), sx = h3 > 0.5 ? 1 : -1;
      box(b, w2, 2.9, d2, at(m, ((w - w2) / 2) * sx, wallH, -(d - d2) / 2), white, W);
      if (D.pergola) {
        const px = -((w - w2) / 2) * sx * 0.6, pw = Math.min(3.0, w - 0.6);
        for (const s of [-1, 1]) box(b, 0.15, 2.3, 0.15, at(m, px + s * (pw / 2 - 0.2), wallH, d / 2 - 0.6), PAL.timber, { cell: CELL.GRAIN });
        box(b, pw, 0.12, Math.min(2.4, d - 0.6), at(m, px, wallH + 2.3, d / 2 - 1.5), PAL.timber, { cell: CELL.GRAIN });
      }
      if (D.stair) {
        for (let k = 0; k < 4; k++) box(b, 0.9, (k + 1) * (wallH / 4) + 1.5, 0.63, at(m, w / 2 + 0.45, -1.5, d / 2 - 0.45 - k * 0.63), PAL.whitewash, W);
      }
    }
    // the door and a window on the front; a chimney at a back corner
    box(b, 1.1, 2.1, 0.08, at(m, -w * 0.2, 0, d / 2 + 0.03), paintOf(v), { cell: CELL.PLANKS });
    if (w > 3) box(b, 0.9, 1.1, 0.08, at(m, w * 0.22, 1.2, d / 2 + 0.03), PAL.glass, { cell: CELL.WINDOW, lit });
    if (D.chimney) box(b, 0.55, 0.8 + 0.6 * h + 0.2, 0.55, at(m, w / 2 - 0.6, wallH - 0.2, -d / 2 + 0.6), PAL.whitewash, W);
  };
}

// ---------- churches, chapels and the bell tower (LANDMARKS 4.2) ----------

/** A dome on a drum (churches and chapels), a little iron cross on top. */
function dome(b: Baker, m: THREE.Matrix4, r: number, drumH: number, colour = PAL.blue, cell: number = CELL.DOME) {
  const seg = 18;
  b.add(new THREE.CylinderGeometry(r * 1.02, r * 1.02, drumH, seg, 1, true).translate(0, drumH / 2, 0), PAL.whitewash, m, W);
  b.add(new THREE.SphereGeometry(r, seg, 7, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, drumH, 0), colour, m, { cell: cell as BakeOpts['cell'] });
  b.add(new THREE.CylinderGeometry(r * 0.12, r * 0.12, r * 0.22, 8).translate(0, drumH + r * 1.05, 0), PAL.whitewash, m, W);
  box(b, 0.12, r * 0.45, 0.12, at(m, 0, drumH + r * 1.15, 0), PAL.iron, { cell: CELL.METAL });
  box(b, r * 0.22, 0.1, 0.1, at(m, 0, drumH + r * 1.38, 0), PAL.iron, { cell: CELL.METAL });
}

/** How far the churches' and chapels' walls carry on below their base: they stand at the ground
 *  under their centre, on terraces at the cliff's edge. */
const SK = 4;

/** The prototypes face -z: turned half round so their doors face the item's front. */
const FLIP = () => RY(Math.PI);

/** The Church of the Balcony: a cross-in-square church, its dome 10 m across (blue; terracotta on
 *  one of Asprochori's small churches, variant >= 0.5). */
const church: Shape = (b, it) => {
  const m = FLIP();
  const w = PAL.whitewash;
  box(b, 16, 7 + SK, 12, at(m, 0, -SK, 0), w, W);
  box(b, 8, 8 + SK, 15.5, at(m, 0, -SK, 0), w, W);
  box(b, 19.5, 8 + SK, 6, at(m, 0, -SK, 0), w, W);
  // barrel vaults over the cross's arms
  for (const [len, rot] of [[15.5, 0], [19.5, Math.PI / 2]] as [number, number][]) {
    b.add(barrel(3.0, len, 12, 0.5).rotateY(rot).translate(0, 8, 0), w, m, W);
  }
  box(b, 9.0, 1.6, 9.0, at(m, 0, 8, 0), w, W);
  const terracotta = it.variant >= 0.5;
  dome(b, at(m, 0, 9.6, 0), 5.0, 2.2, terracotta ? PAL.terracotta : PAL.blue, terracotta ? CELL.TILES : CELL.DOME);
  // a bell gable over the west door: a pierced wall with two bells
  box(b, 4.2, 4.0, 0.9, at(m, -2, 8.0, -7.8), w, W);
  for (const x of [-3.0, -1.0]) b.add(new THREE.CylinderGeometry(0.18, 0.38, 0.6, 8).translate(x, 10.0, -7.8), PAL.bronze, m, { cell: CELL.METAL });
  box(b, 1.6, 2.6, 0.12, at(m, 0, 0, -7.8), PAL.blueDeep, { cell: CELL.PLANKS });
  // arched windows at the ends of the arms, lit once it is dark
  for (const [x, z, ry] of [[-2.2, -7.78, 0], [2.2, -7.78, 0], [-9.78, 0, Math.PI / 2], [9.78, 0, Math.PI / 2], [0, 7.78, 0]] as [number, number, number][]) {
    box(b, 0.7, 1.5, 0.1, mul(m.clone(), T(x, 3.6, z), RY(ry)), PAL.glass, { cell: CELL.CHURCH_WINDOW });
  }
};

/** The Balcony's bell tower: three stages, an open belfry with a bell, a small blue cupola. Floodlit (0.5). */
const bellTower: Shape = (b) => {
  const m = FLIP();
  const w = PAL.whitewash;
  box(b, 4, 6 + SK, 4, at(m, 0, -SK, 0), w, { cell: CELL.WHITEWASH, lit: [-1, 0.5] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(b, 0.9, 3.6, 0.9, at(m, sx * 1.45, 6, sz * 1.45), w, { cell: CELL.WHITEWASH, lit: [-1, 0.32] });
  box(b, 4.0, 0.7, 4.0, at(m, 0, 9.6, 0), w, { cell: CELL.WHITEWASH, lit: [-1, 0.25] }, false);
  b.add(new THREE.CylinderGeometry(0.3, 0.6, 0.9, 10).translate(0, 7.9, 0), PAL.bronze, m, { cell: CELL.METAL });
  box(b, 2.8, 1.8, 2.8, at(m, 0, 10.3, 0), w, { cell: CELL.WHITEWASH, lit: [-1, 0.2] });
  dome(b, at(m, 0, 12.1, 0), 1.25, 0.3);
};

/** A Cycladic chapel: barrel-vaulted nave, blue dome near the east end, a one-bell gable at the west. */
const chapel: Shape = (b) => {
  const m = FLIP();
  const w = PAL.whitewash;
  box(b, 5.2, 4.1 + SK, 8.0, at(m, 0, -SK, 0), w, W);
  b.add(barrel(2.6, 8.0, 10, 0.5).translate(0, 4.1, 0), w, m, W);
  dome(b, at(m, 0, 5.0, 1.0), 1.8, 0.8);
  box(b, 2.0, 2.2, 0.6, at(m, 0, 4.1, -4.0), w, W);
  b.add(new THREE.CylinderGeometry(0.15, 0.3, 0.45, 8).translate(0, 4.75, -4.0), PAL.bronze, m, { cell: CELL.METAL });
  box(b, 1.1, 2.0, 0.1, at(m, 0, 0, -4.03), PAL.blueDeep, { cell: CELL.PLANKS });
  for (const s of [-1, 1]) box(b, 0.1, 1.0, 0.5, at(m, s * 2.63, 2.0, 1.5), PAL.glass, { cell: CELL.CHURCH_WINDOW });
};

/** Kato Poli's Byzantine church (LANDMARKS P9): a 12 x 10 m cross-in-square in cloisonne masonry,
 *  tiled vaults, a half-round apse, a terracotta dome on a tall octagonal drum with arched windows. */
const churchByz: Shape = (b) => {
  const m = M();
  const c = { cell: CELL.CLOISONNE } as const, tiles = { cell: CELL.TILES } as const;
  box(b, 12, 6 + SK, 10, at(m, 0, -SK, 0), PAL.cloisonne, c);
  // the cross's arms rise above the corners, under tiled barrel roofs
  box(b, 5, 7 + SK, 11, at(m, 0, -SK, 0), PAL.cloisonne, c);
  box(b, 13, 7 + SK, 4.6, at(m, 0, -SK, 0), PAL.cloisonne, c);
  b.add(barrel(2.6, 11.4, 8, 0.45).translate(0, 7, 0), PAL.terracotta, m, tiles);
  b.add(barrel(2.4, 13.4, 8, 0.45).rotateY(Math.PI / 2).translate(0, 7, 0), PAL.terracotta, m, tiles);
  // the apse at the east end (+x), its half-cone roof
  b.add(new THREE.CylinderGeometry(2.3, 2.3, 6.5, 10, 1, true, 0, Math.PI).translate(6, 1.75, 0), PAL.cloisonne, m, c);
  b.add(new THREE.ConeGeometry(2.4, 1.4, 10, 1, true, 0, Math.PI).translate(6, 5.7, 0), PAL.terracotta, m, tiles);
  // the drum and its dome
  box(b, 5.4, 1.2, 5.4, at(m, 0, 7.0, 0), PAL.cloisonne, c);
  b.add(new THREE.CylinderGeometry(2.4, 2.5, 3.0, 8, 1, true).rotateY(Math.PI / 8).translate(0, 9.7, 0), PAL.cloisonne, m, c);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    box(b, 0.55, 1.5, 0.1, mul(m.clone(), RY(a), T(0, 9.1, 2.33)), PAL.glass, { cell: CELL.CHURCH_WINDOW });
  }
  b.add(new THREE.SphereGeometry(2.55, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 11.2, 0), PAL.terracotta, m, tiles);
  box(b, 0.12, 1.1, 0.12, at(m, 0, 13.7, 0), PAL.iron, { cell: CELL.METAL });
  box(b, 0.6, 0.1, 0.1, at(m, 0, 14.35, 0), PAL.iron, { cell: CELL.METAL });
  // the west door on the front (+z) and two windows beside it
  box(b, 1.6, 2.8, 0.12, at(m, 0, 0, 5.52), PAL.byzDoor, { cell: CELL.PLANKS });
  for (const x of [-3.6, 3.6]) box(b, 0.6, 1.4, 0.1, at(m, x, 3.2, 5.02), PAL.glass, { cell: CELL.CHURCH_WINDOW });
};

// ---------- windmills (LANDMARKS 4.3) ----------

/** The windmill's tower (static): whitewashed drum on a greyer foot, a timber cone cap, door and window. */
const millTower: Shape = (b) => {
  b.add(new THREE.CylinderGeometry(2.9, 3.1, 8.0, 16, 1, true).translate(0, 4.0, 0), PAL.whitewash, undefined, W);
  b.add(new THREE.CylinderGeometry(3.12, 3.14, 1.5, 16, 1, true).translate(0, -0.75, 0), PAL.millBase, undefined, { cell: CELL.RUBBLE });
  b.add(new THREE.ConeGeometry(3.3, 3.4, 16, 1, true).translate(0, 8.0 + 1.7, 0), PAL.capTimber, undefined, { cell: CELL.GRAIN });
  box(b, 1.1, 2.0, 0.3, T(0, 0, 3.0), PAL.timber, { cell: CELL.PLANKS });
  box(b, 0.6, 0.7, 0.3, T(0, 5.2, -2.95), PAL.glass, { cell: CELL.WINDOW, lit: [0.2, 0] });
};

/** The hub of a mill's wheel in the tower's frame: on the cap's south face. */
export const MILL_HUB = { y: 8.9, z: 3.0 };

/** The wheel (one instance, turning on its hub): eight spars with triangular canvas sails, the
 *  bowsprit and its rope stays to every spar tip. Hub at the origin, the wheel in the xy plane. */
export function millWheel(b: Baker) {
  const n = 8, len = 6.2;
  b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 8).rotateX(Math.PI / 2), PAL.timber, undefined, { cell: CELL.GRAIN });
  b.add(new THREE.CylinderGeometry(0.07, 0.1, 3.6, 6).rotateX(Math.PI / 2).translate(0, 0, 1.8), PAL.timber, undefined, { cell: CELL.GRAIN });
  const tip = new THREE.Vector3(0, 0, 3.6), up = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
    b.add(new THREE.BoxGeometry(len, 0.12, 0.12).translate(len / 2, 0, 0).rotateZ(a), PAL.timber, undefined, { cell: CELL.GRAIN });
    // the sail: a triangle from near the hub to the tip, trailing the spar (both faces)
    const p0 = new THREE.Vector3(dx * 0.9, dy * 0.9, 0.05), p1 = new THREE.Vector3(dx * len, dy * len, 0.05);
    const p2 = new THREE.Vector3(dx * (len - 0.4) - dy * 1.9, dy * (len - 0.4) + dx * 1.9, 0.05);
    b.tri(p0, p1, p2, PAL.canvas, { cell: CELL.WEAVE });
    b.tri(p0, p2, p1, '#e6dfcf', { cell: CELL.WEAVE });
    // the stay: from the bowsprit's tip to the spar's tip
    const mid = p1.clone().add(tip).multiplyScalar(0.5), L = p1.distanceTo(tip);
    const q = new THREE.Quaternion().setFromUnitVectors(up, p1.clone().sub(tip).normalize());
    b.add(new THREE.BoxGeometry(0.035, L, 0.035), PAL.rope, M().compose(mid, q, new THREE.Vector3(1, 1, 1)));
  }
}

// ---------- the kamara (LANDMARKS 4.4, CITY.md 7.5) ----------

const _n = new THREE.Vector3(), _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3();
/** A triangle wound so its face looks along `want`. */
function triFacing(b: Baker, a: THREE.Vector3, c1: THREE.Vector3, c2: THREE.Vector3, want: THREE.Vector3, colour: string, o: BakeOpts) {
  _n.crossVectors(_e1.subVectors(c1, a), _e2.subVectors(c2, a));
  if (_n.dot(want) >= 0) b.tri(a, c1, c2, colour, o); else b.tri(a, c2, c1, colour, o);
}

/** The kamara's plaster: whitewash and its off-whites, a greyer lime and a warmer, older coat. */
const PLASTER = ['#f4f1ea', '#efebe2', '#ebe6dc', '#f2eee6', '#e4dfd4', '#ede5d6'];
const plaster = (i: number, j: number) => PLASTER[Math.floor(hash01(i * 13 + 7, j * 29 + 3) * PLASTER.length)];
/** The voussoir ring and the worn patches: poros in two tones, and the darker plinth. */
const STONE = ['#cdbd9e', '#bfae8e', '#d6c8ab'], PLINTH = '#b5aa96';
/** A deterministic 0..1 from two integers. */
function hash01(a: number, b: number) {
  const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

/** A whitewashed house bridging the road on a semi-elliptic vault: piers to `springing`, then the
 *  vault rising `rise` more. Local x across the road, z along it; the road's crown at y = 0. The
 *  plaster varies coat by coat; a darker rubble plinth, worn patches of stone near the base, an
 *  impost band at the springing, a poros voussoir ring round each face and a capping cornice. */
export function kamara(b: Baker, m: THREE.Matrix4, span = KAMARA.opening, rise = KAMARA.rise, along = KAMARA.length, springing = KAMARA.springing) {
  const w = PAL.whitewash, pier = 3.4, top = springing + rise + 1.2;
  const Wp = { cell: CELL.WHITEWASH, uvScale: 4 } as const, St = { cell: CELL.RUBBLE, uvScale: 1.6 } as const;
  const px = span / 2 + pier / 2;
  // the piers: a rubble plinth to 1.1 m, then coats of plaster in bands
  const bands = [1.1, 3.0, 4.2 + 0.45, 7.6, top];
  for (const s of [-1, 1]) {
    box(b, pier, 1.1 + 2, along, at(m, s * px, -2, 0), PLINTH, St);
    for (let k = 0; k + 1 < bands.length; k++) box(b, pier, bands[k + 1] - bands[k], along, at(m, s * px, bands[k], 0), plaster(k, s), Wp);
    // worn patches where the plaster has come away, low on the faces (0.04 m proud)
    for (let k = 0; k < 4; k++) {
      const hz = hash01(k, s + 5), hy = hash01(k + 9, s + 2), pw = 0.8 + 1.0 * hash01(k + 3, s), ph = 0.5 + 0.6 * hy;
      const z = (k < 2 ? -1 : 1) * (along / 2 + 0.02), x = s * px + (hz - 0.5) * (pier - pw - 0.4);
      box(b, pw, ph, 0.04, at(m, x, 1.1 + 0.2 + 0.9 * hy, z), STONE[k % 3], St);
      // and on the face towards the road
      const zz = (k / 3 - 0.5) * (along - 4) + (hz - 0.5) * 2;
      box(b, 0.04, ph * 0.9, pw, at(m, s * (span / 2 - 0.02), 1.1 + 0.15 + 0.7 * hz, zz), STONE[(k + 1) % 3], St);
    }
    // the impost band at the springing, round the pier's three free faces
    box(b, pier + 0.3 - 0.2, 0.45, along + 0.24, at(m, s * (px - 0.25), springing, 0), PAL.shade, Wp, false);
  }
  const seg = 28, a = span / 2;
  const Y = (x: number) => springing + rise * Math.sqrt(Math.max(0, 1 - (x / a) ** 2));
  const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(m);
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  const N = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix3(nm).normalize();
  const zf = along / 2, nF = N(0, 0, -1), nB = N(0, 0, 1), nD = N(0, -1, 0), nU = N(0, 1, 0);
  const soffit = { cell: CELL.WHITEWASH, uvScale: 3 } as const;
  const quad = (p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3, p3: THREE.Vector3, n: THREE.Vector3, c: string, o: BakeOpts) => {
    triFacing(b, p0, p1, p2, n, c, o);
    triFacing(b, p0, p2, p3, n, c, o);
  };
  const ring = 0.95, proud = 0.12;
  for (let k = 0; k < seg; k++) {
    const x0 = -a + (span * k) / seg, x1 = -a + (span * (k + 1)) / seg, y0 = Y(x0), y1 = Y(x1);
    // the soffit looks down towards the vault's axis; its coats vary along the vault
    const nIn = N(-(x0 + x1) / 2 / (a * a), -(((y0 + y1) / 2 - springing) / (rise * rise)) - 1e-6, 0);
    const sc = k % 7 === 3 ? '#ddd7ca' : PAL.shade;
    quad(P(x0, y0, -zf), P(x1, y1, -zf), P(x1, y1, zf), P(x0, y0, zf), nIn, sc, soffit);
    for (const [z, n, sz] of [[-zf, nF, -1], [zf, nB, 1]] as const) {
      // the spandrel in two coats (the band under the cornice another), behind the ring
      const yA0 = Math.max(y0, top - 2.0), yA1 = Math.max(y1, top - 2.0);
      quad(P(x0, y0, z), P(x1, y1, z), P(x1, yA1, z), P(x0, yA0, z), n, plaster(k >> 2, sz + 3), Wp);
      quad(P(x0, yA0, z), P(x1, yA1, z), P(x1, top, z), P(x0, top, z), n, plaster((k >> 3) + 5, sz + 7), Wp);
      // the voussoir: a stone of the ring, proud of the face, the keystone up to the cornice
      const key = k === seg / 2 - 1 || k === seg / 2;
      const r0 = key ? top - 0.4 : Math.min(y0 + ring, top - 0.55), r1 = key ? top - 0.4 : Math.min(y1 + ring, top - 0.55);
      const zo = z + sz * proud, c = key ? STONE[2] : STONE[(k + (sz > 0 ? 1 : 0)) % 2];
      quad(P(x0, y0, zo), P(x1, y1, zo), P(x1, r1, zo), P(x0, r0, zo), n, c, St);
      quad(P(x0, y0, z), P(x1, y1, z), P(x1, y1, zo), P(x0, y0, zo), nD, c, St); // its underside
      quad(P(x0, r0, z), P(x1, r1, z), P(x1, r1, zo), P(x0, r0, zo), nU, c, St); // its top
    }
  }
  // the capping cornice: a projecting band round the top, then the deck
  box(b, span + 2 * pier - 0.4, 0.4, along + 0.3, at(m, 0, top - 0.4, 0), PAL.whitewash, Wp, false);
  box(b, span + 2 * pier, 0.5, along, at(m, 0, top, 0), PAL.shade, Wp, false);
  // the room on top, set back, with a little dome and a terrace parapet
  box(b, span * 0.6, 3.4, along * 0.7, at(m, -span * 0.12, top + 0.5, 0), w, W);
  box(b, span + 2 * pier, 0.9, 0.3, at(m, 0, top + 0.5, -along / 2 + 0.15), plaster(1, 9), W);
  box(b, span + 2 * pier, 0.9, 0.3, at(m, 0, top + 0.5, along / 2 - 0.15), plaster(2, 9), W);
  dome(b, at(m, -span * 0.12, top + 3.9, 0), 1.6, 0.6);
  for (let k = 0; k < 3; k++) {
    box(b, 1.0, 1.3, 0.1, at(m, -span * 0.32 + k * 2.6, top + 1.7, -along * 0.35 - 0.05), PAL.glass, { cell: CELL.WINDOW, lit: [0.15 + 0.3 * k, 0] });
    box(b, 1.0, 1.3, 0.1, at(m, -span * 0.32 + k * 2.6, top + 1.7, along * 0.35 + 0.05), PAL.glass, { cell: CELL.WINDOW, lit: [0.3 + 0.2 * k, 0] });
  }
  // a blue door to the room's terrace
  box(b, 0.08, 2.1, 1.1, at(m, span * 0.18 + 0.04, top + 0.5, 0), PAL.door, { cell: CELL.PLANKS });
}

const kamaraShape: Shape = (b) => kamara(b, M());

// ---------- the table ----------

export const VILLAGE_SHAPES: Record<string, Shape> = {
  ...Object.fromEntries(HOUSE_KINDS.map((k) => [k, houseShape(k)])),
  church, church_byz: churchByz, bell_tower: bellTower, chapel, mill_tower: millTower, kamara: kamaraShape,
};

// ---------- the mill wheels: one InstancedMesh of 5, turning (still on Low) ----------

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const _z = new THREE.Vector3(0, 0, 1);

export function millWheels(track: Track, ctx: ExtrasContext): CityExtra {
  const group = new THREE.Group();
  group.name = 'greece-mill-wheels';
  const b = new Baker();
  millWheel(b);
  const geo = b.geometry();
  const mesh = new THREE.InstancedMesh(geo, greekMaterial(), MILLS.length);
  mesh.name = 'greece-mill-wheels';
  mesh.castShadow = ctx.shadows;
  mesh.receiveShadow = true;
  const r = TOWN_SIZES.mill_tower.radius;
  // each hub where placeProps stands its tower (the lowest ground under it, minus 0.12)
  const hubs = MILLS.map((p) => ({ x: p.x, y: baseY(track, p.x, p.z, r) + MILL_HUB.y, z: p.z + MILL_HUB.z }));
  const rate = MILLS.map((_, k) => (0.25 + 0.15 * ((k * 0.618) % 1)) * Math.PI * 2);
  const phase = MILLS.map((_, k) => k * 1.3);
  const still = ctx.preset.name === 'low';
  const pose = (time: number) => {
    for (let k = 0; k < hubs.length; k++) {
      _q.setFromAxisAngle(_z, phase[k] + (still ? 0 : rate[k] * time));
      _m.compose(_p.set(hubs[k].x, hubs[k].y, hubs[k].z), _q, _s);
      mesh.setMatrixAt(k, _m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  pose(0);
  mesh.computeBoundingSphere();
  group.add(mesh);
  return {
    object: group,
    update(time, atm) {
      GR_U.uLights.value = atm.lights;
      GR_U.uTime.value = time;
      if (!still) pose(time);
    },
    setShadows(on) { mesh.castShadow = on; },
    dispose() {
      geo.dispose();
      mesh.dispose();
      group.clear();
    },
  };
}
