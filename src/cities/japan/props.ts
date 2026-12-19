// Lake Kagami's props, drawn in code: the torii (each spans its own width of road), the five-storey
// pagoda, the main hall, the red arched bridge, stone lanterns, lantern strings over Lantern
// Street, townhouses, inns and banners. Everything stands still, so all of it is merged in world
// space into one mesh per 400 m cell (a handful of draw calls); paper lanterns, lantern fire boxes
// and windows glow after dark.

import * as THREE from 'three';
import type { PropItem } from '../../world/propsLayout';
import type { PropsBuild } from '../../world/meshKit';
import { gable } from '../../world/meshKit';
import { worldUniforms } from '../../world/terrainMesh';
import { mulberry32 } from '../../core/rng';
import { TORII, STRING } from './kit';
import { type Part, box, post, beam, hipRoof, shoji, place, VERMILION, BLACK, GRANITE, TILE, TIMBER, BRONZE, GOLD, DARK_WOOD } from './propKit';
import { fence, sacredCedar, temizuya, bellTower, emaRack, eaveLantern } from './shrineProps';
import { reeds, boathouse, jetty, minka, bollard, bridgeRail, crestLantern, inletGate } from './lakeProps';
import { bambooClump } from './trees';
import { bladeSign, roofBoard, cityBlock, stall, vending, sakura, redPagoda, neonPole, lanternStand } from './neonProps';

/** A myōjin torii spanning 2 x half metres between its posts (at scale 1): black-lacquered feet,
 *  a black donor's band up the front and back of each post, and (in the tunnel) a paper lantern
 *  hung from the tie beam's middle. `uplit`: the floating gate, its posts washed with warm light
 *  from below after dark. */
function torii(half: number, lantern: boolean, uplit = false): Part[] {
  const { nuki, top, sink } = TORII;
  const r = TORII.post / 2;
  const parts: Part[] = [];
  const lean = 0.22; // the posts lean in a little, as real ones do
  for (const side of [-1, 1]) {
    const shear = (g: THREE.BufferGeometry) => {
      const p = g.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - side * lean * Math.max(0, p.getY(i)) / top);
      return g;
    };
    const x = side * half;
    parts.push({ geo: shear(post(r * 1.06, r * 0.92, 1.4, top - 1.0, 10, x)), colour: VERMILION, glowY: uplit ? [1.4, 9, 0.55, 0] : undefined });
    // black-lacquered foot, down into the ground wherever the bank falls away
    parts.push({ geo: shear(post(r * 1.14, r * 1.08, -sink, 1.4, 10, x)), colour: BLACK, glowY: uplit ? [0, 1.4, 0.25, 0.4] : undefined });
    // the donor's band: a black strip up the post's front and back (no lettering)
    for (const f of [-1, 1]) parts.push({ geo: shear(box(0.16, 6.2, 0.04, x, 5.4, f * (r * 0.98 + 0.01))), colour: BLACK });
  }
  const tieY = nuki + 0.275;
  parts.push({ geo: box(2 * half + 2.4, 0.55, 0.42, 0, tieY, 0), colour: VERMILION }); // nuki
  parts.push({ geo: box(0.5, top - 1.6 - (nuki + 0.55), 0.36, 0, (nuki + 0.55 + top - 1.6) / 2, 0), colour: VERMILION }); // gakuzuka
  parts.push({ geo: box(2 * half + 3.2, 0.6, 0.62, 0, top - 1.3, 0), colour: VERMILION }); // shimaki
  // kasagi: the black top lintel, its ends sweeping up
  const L = half + 2.6;
  const kasagi = new THREE.BoxGeometry(2 * L, 1.0, 0.95, 16, 1, 1);
  const p = kasagi.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const u = Math.abs(p.getX(i)) / L;
    p.setY(i, p.getY(i) + top - 0.5 + 0.95 * Math.pow(u, 3) + (p.getY(i) > 0 ? 0.08 * u : 0));
  }
  kasagi.computeVertexNormals();
  parts.push({ geo: kasagi, colour: BLACK });
  if (lantern) {
    // a paper lantern (chōchin) on a cord from the tie beam: red paper, black rims, lit after dark
    const y0 = TORII.lantern, y1 = y0 + 1.15;
    const body = new THREE.LatheGeometry([
      new THREE.Vector2(0.3, 0), new THREE.Vector2(0.47, 0.22), new THREE.Vector2(0.5, 0.575),
      new THREE.Vector2(0.47, 0.93), new THREE.Vector2(0.3, 1.15),
    ], 8).translate(0, y0, 0);
    parts.push({ geo: body, colour: '#c8342a', glow: 1 });
    parts.push({ geo: post(0.32, 0.32, y0 - 0.1, y0 + 0.02, 8, 0, 0, false), colour: BLACK });
    parts.push({ geo: post(0.32, 0.32, y1 - 0.02, y1 + 0.1, 8, 0, 0, false), colour: BLACK });
    parts.push({ geo: box(0.04, nuki - y1 - 0.1, 0.04, 0, (nuki + y1 + 0.1) / 2, 0), colour: '#2a2522' });
  }
  return parts;
}

/** Paper lanterns on a sagging line between two poles, `half` metres either side of the middle. */
function lanternString(half: number, variant: number): Part[] {
  const parts: Part[] = [];
  const attach = STRING.wire + 0.5, poleTop = attach + 0.35;
  for (const side of [-1, 1]) parts.push({ geo: post(0.13, 0.09, -0.5, poleTop, 6, side * half), colour: '#3b2a20' });
  const wireY = (x: number) => attach - (attach - STRING.wire) * (1 - (x / half) ** 2);
  const segs = 8;
  for (let k = 0; k < segs; k++) {
    const x0 = -half + (2 * half * k) / segs, x1 = -half + (2 * half * (k + 1)) / segs;
    parts.push({ geo: beam(new THREE.Vector3(x0, wireY(x0), 0), new THREE.Vector3(x1, wireY(x1), 0), 0.05, 0.05), colour: '#2a2522' });
  }
  const n = Math.max(5, Math.round((2 * half - 2.8) / 2.3) + 1);
  // a six-sided paper body with black rims top and bottom: seen from a car at speed it reads round
  const body = new THREE.LatheGeometry(
    [new THREE.Vector2(0.21, -0.36), new THREE.Vector2(0.33, -0.14), new THREE.Vector2(0.33, 0.14), new THREE.Vector2(0.21, 0.36)], 6);
  const shift = Math.floor(variant * 4);
  for (let k = 0; k < n; k++) {
    const x = -half + 1.4 + ((2 * half - 2.8) * k) / (n - 1);
    const y = STRING.lanterns;
    parts.push({ geo: body.clone().translate(x, y, 0), colour: (k + shift) % 3 === 1 ? '#f2e6d0' : '#c8342a', glow: 1 });
    parts.push({ geo: post(0.22, 0.22, y - 0.44, y - 0.34, 6, x, 0, false), colour: BLACK });
    parts.push({ geo: post(0.22, 0.22, y + 0.34, y + 0.44, 6, x, 0, false), colour: BLACK });
    parts.push({ geo: box(0.03, wireY(x) - (y + 0.44), 0.03, x, (wireY(x) + y + 0.44) / 2, 0), colour: '#2a2522' });
  }
  body.dispose();
  return parts;
}

/** A granite lantern (kasuga-dōrō) whose fire box glows after dark (`bright`: three times as
 *  strong, for the causeway and the pond, where nothing else lights the night). 2.7 m. */
function stoneLantern(bright: boolean): Part[] {
  const fire = bright ? 3 : 1;
  return [
    { geo: post(0.58, 0.5, 0, 0.3, 6, 0, 0, false), colour: GRANITE },
    { geo: post(0.18, 0.15, 0.3, 1.35, 8), colour: GRANITE },
    { geo: post(0.3, 0.42, 1.35, 1.57, 6, 0, 0, false), colour: GRANITE },
    { geo: box(0.5, 0.5, 0.5, 0, 1.82, 0), colour: GRANITE },
    { geo: box(0.26, 0.26, 0.54, 0, 1.84, 0), colour: '#ffd9a0', glow: fire },
    { geo: box(0.54, 0.26, 0.26, 0, 1.84, 0), colour: '#ffd9a0', glow: fire },
    { geo: post(0.64, 0.14, 2.07, 2.4, 6, 0, 0, false), colour: GRANITE },
    { geo: post(0.09, 0.07, 2.4, 2.5, 6), colour: GRANITE },
    { geo: new THREE.SphereGeometry(0.13, 6, 4).translate(0, 2.58, 0), colour: GRANITE },
  ];
}

const BANNER = ['#c43a24', '#2e3f6e', '#ece6d6', '#c9922e'];

/** A tall cloth banner (nobori) on a pole: plain colours and a border, no lettering. */
function banner(variant: number): Part[] {
  const k = Math.floor(variant * 4) % 4;
  const main = BANNER[k], edge = BANNER[(k + 2) % 4];
  return [
    { geo: post(0.06, 0.05, 0, 6.6, 6), colour: '#3a2c22' },
    { geo: box(1.05, 0.05, 0.05, 0.52, 6.25, 0), colour: '#3a2c22' },
    { geo: box(0.95, 4.6, 0.03, 0.55, 3.75, 0), colour: main },
    { geo: box(0.95, 0.45, 0.04, 0.55, 5.8, 0), colour: edge },
    { geo: box(0.16, 4.15, 0.04, 0.14, 3.5, 0), colour: edge },
  ];
}

const NOREN = ['#2c3e6b', '#7a2a22', '#b8862e', '#3f5a3a'];
const PLASTERS = ['#ddd4c2', '#cdbfa6', '#e2d8c4', '#d4c6ae'];

/** Street clutter in front of a house, by look: a potted pine, a rain barrel, a bicycle, a blank
 *  signboard on a stand (no lettering anywhere). */
function clutter(k: number, x: number, z: number): Part[] {
  switch (k) {
    case 0: return [
      { geo: post(0.32, 0.26, 0, 0.5, 8, x, z, false), colour: '#6b4f3a' },
      { geo: new THREE.IcosahedronGeometry(0.5, 0).scale(1.2, 0.7, 1).translate(x, 1.0, z), colour: '#3d5a30' },
    ];
    case 1: return [
      { geo: post(0.33, 0.36, 0, 0.95, 8, x, z, false), colour: '#5a4030' },
      { geo: post(0.36, 0.36, 0.2, 0.28, 8, x, z, false), colour: '#2a2522' },
      { geo: post(0.36, 0.36, 0.7, 0.78, 8, x, z, false), colour: '#2a2522' },
    ];
    case 2: {
      const wheel = (dx: number) => new THREE.TorusGeometry(0.33, 0.03, 4, 10).translate(x + dx, 0.34, z);
      return [
        { geo: wheel(-0.5), colour: '#1f1f22' }, { geo: wheel(0.5), colour: '#1f1f22' },
        { geo: beam(new THREE.Vector3(x - 0.5, 0.34, z), new THREE.Vector3(x + 0.2, 0.85, z), 0.05, 0.05), colour: '#6d7f8c' },
        { geo: beam(new THREE.Vector3(x + 0.2, 0.85, z), new THREE.Vector3(x + 0.5, 0.34, z), 0.05, 0.05), colour: '#6d7f8c' },
        { geo: beam(new THREE.Vector3(x - 0.3, 0.9, z), new THREE.Vector3(x + 0.25, 0.85, z), 0.05, 0.05), colour: '#6d7f8c' },
        { geo: box(0.36, 0.3, 0.28, x + 0.62, 0.85, z), colour: '#8a6a40' },
      ];
    }
    default: return [
      { geo: box(0.08, 1.3, 0.08, x - 0.3, 0.65, z), colour: DARK_WOOD },
      { geo: box(0.08, 1.3, 0.08, x + 0.3, 0.65, z), colour: DARK_WOOD },
      { geo: box(0.7, 1.0, 0.05, x, 1.0, z + 0.05), colour: k === 3 ? '#2f2a24' : '#e8e0cc' },
    ];
  }
}

/** A two-storey townhouse (machiya): a timber lattice front over lit shoji with a door curtain, a
 *  little eave, a plastered upper floor with a slatted window, a tiled roof parallel to the
 *  street, and odds and ends out front. Storey height and eave depth vary by look. Front +z. */
function townhouse(variant: number): Part[] {
  const W = 8, D = 9, k = Math.floor(variant * 4) % 4;
  const f = D / 2;
  const up = [2.4, 2.1, 2.7, 2.25][k], deep = [1.6, 1.25, 1.9, 1.45][k];
  // the little tiled eave over the shop front
  const eave = new THREE.BoxGeometry(W + 0.4, 0.16, deep).rotateX(0.38).translate(0, 3.55, f + deep / 2 - 0.25);
  const top = 3.3 + up;
  const parts: Part[] = [
    { geo: box(W, 3.3, D, 0, 1.65, 0), colour: TIMBER },
    ...shoji(W - 1.2, 2.2, -0.3, 1.6, f + 0.02, 0.5, false),
    { geo: box(1.6, 1.1, 0.05, W / 2 - 1.5, 2.15, f + 0.3), colour: NOREN[k] },
    { geo: eave, colour: TILE },
    { geo: box(W, up, D - 1.6, 0, 3.3 + up / 2, -0.8), colour: PLASTERS[(k + 1) % 4] },
    ...shoji(W - 2.4, 0.8, 0, 3.3 + up * 0.55, f - 1.55, 0.45, false),
    { geo: gable(D + 0.6 + (k % 2) * 0.6, 2.6, W + 0.8, 0, top, -0.4, true), colour: TILE },
    { geo: box(W + 0.9, 0.25, 0.32, 0, top + 2.7, -0.4), colour: '#2e3136' },
  ];
  // lattice slats over the lit front
  for (let i = 0; i < 9; i++) parts.push({ geo: box(0.09, 2.3, 0.12, -W / 2 + 0.9 + i * 0.62, 1.6, f + 0.12), colour: DARK_WOOD });
  for (let i = 0; i < 6; i++) parts.push({ geo: box(0.08, 0.8, 0.12, -2.4 + i * 0.96, 3.3 + up * 0.55, f - 1.48), colour: PLASTERS[(k + 1) % 4] });
  parts.push(...clutter(k, -W / 2 + 0.9, f + 0.9));
  // Neon Lantern Street: a blade sign off the upper floor's corner, out over the pavement
  if (variant % 0.25 < 0.19) parts.push(...bladeSign(variant, 3.6).map((p) => ({ ...p, geo: p.geo.translate(W / 2 - 0.5, 0, f - 1.6) })));
  return parts;
}

/** A one-storey shop with a plastered band and a steep roof, a red lantern by its door and a blank
 *  signboard over it. */
function shop(variant: number): Part[] {
  const W = 7.6, D = 8.4, k = Math.floor(variant * 4) % 4;
  const f = D / 2;
  const band = [0.8, 1.2, 0.6, 1.0][k];
  const parts: Part[] = [
    { geo: box(W, 3.6, D, 0, 1.8, 0), colour: '#5a4030' },
    ...shoji(W - 1.4, 2.6, 0, 1.6, f + 0.02, 0.55, false),
    { geo: box(2.4, 1.0, 0.05, 0, 2.5, f + 0.3), colour: NOREN[(k + 2) % 4] },
    { geo: box(W, band, D, 0, 3.6 + band / 2, 0), colour: PLASTERS[k] },
    { geo: gable(D + 0.8, 2.6, W + 0.8, 0, 3.6 + band, 0, true), colour: TILE },
    { geo: box(W + 0.9, 0.25, 0.32, 0, 6.3 + band, 0), colour: '#2e3136' },
    { geo: post(0.24, 0.24, 2.2, 2.75, 8, W / 2 - 0.5, f + 0.45, false), colour: '#c8342a', glow: 1 },
    { geo: box(2.6, 0.6, 0.08, 0, 3.6 + band / 2, f + 0.1), colour: k % 2 ? '#3a2a1e' : '#6b4a32' },
  ];
  for (let i = 0; i < 7; i++) parts.push({ geo: box(0.08, 2.7, 0.12, -W / 2 + 1.0 + i * 0.93, 1.6, f + 0.12), colour: DARK_WOOD });
  parts.push(...clutter((k + 1) % 4, -W / 2 + 0.8, f + 0.9));
  // Neon Lantern Street: a neon board on the ridge, and a blade sign by the door
  parts.push(...roofBoard(variant, W * 0.72, 1.8, 6.6 + band).map((p) => ({ ...p, geo: p.geo.translate(0, 0, -0.5) })));
  if (k % 2 === 0) parts.push(...bladeSign(variant + 0.5, 3.0).map((p) => ({ ...p, geo: p.geo.translate(-W / 2 + 0.5, 0, f) })));
  return parts;
}

/** A lakeside inn (ryokan): two floors of lit shoji behind a balcony, paper lanterns at the door,
 *  a low garden wall with a pine either side of the gate, facing the lake (+z). */
function inn(variant: number): Part[] {
  const W = 17, D = 8.6, f = D / 2, k = Math.floor(variant * 4) % 4;
  const parts: Part[] = [
    { geo: box(W, 3.4, D, 0, 1.7, 0), colour: TIMBER },
    ...shoji(W - 2, 2.2, 0, 1.7, f + 0.02, 0.5),
    { geo: box(W + 0.4, 0.22, 1.4, 0, 3.5, f + 0.6), colour: '#5a3e2c' },
    { geo: box(W + 0.4, 0.9, 0.08, 0, 4.05, f + 1.25), colour: '#4a3324' },
    { geo: box(W, 3.0, D, 0, 5.1, 0), colour: PLASTERS[k] },
    { geo: gable(D + 1.6, 3.4, W + 1.4, 0, 6.6, 0, true), colour: TILE },
    { geo: box(W + 1.5, 0.3, 0.34, 0, 10.05, 0), colour: '#2e3136' },
    { geo: box(2.6, 1.0, 0.05, 0, 2.4, f + 0.35), colour: NOREN[k] },
  ];
  for (let i = 0; i < 5; i++) parts.push(...shoji(2.2, 1.3, -6.4 + i * 3.2, 5.1, f + 0.03, 0.5));
  // the balcony's rail posts
  for (let i = 0; i <= 8; i++) parts.push({ geo: box(0.08, 0.9, 0.08, -W / 2 + (W * i) / 8, 4.05, f + 1.25), colour: '#3a2a1e' });
  for (const x of [-7.6, 7.6]) parts.push({ geo: post(0.24, 0.24, 2.5, 3.05, 8, x, f + 0.9, false), colour: '#f2e6d0', glow: 1 });
  // a low garden wall either side of the gate, a pine inside each
  for (const side of [-1, 1]) {
    parts.push({ geo: box(4.4, 1.3, 0.4, side * 4.4, 0.65, f + 2.5), colour: PLASTERS[(k + 2) % 4] });
    parts.push({ geo: box(4.6, 0.18, 0.6, side * 4.4, 1.38, f + 2.5), colour: TILE });
    parts.push({ geo: post(0.13, 0.1, 0, 2.2, 5, side * 4.0, f + 1.4), colour: '#7e4a32' });
    parts.push({ geo: new THREE.IcosahedronGeometry(1, 0).scale(1.3, 0.5, 1.1).translate(side * 4.3, 2.4, f + 1.4), colour: '#2c4a3a' });
  }
  return parts;
}

/** The five-storey pagoda: dark timber storeys 2.6 m high framed by vermilion posts, deep dark
 *  eaves (3 m past the walls) with upturned corners and a bronze lantern under each, and a 7 m
 *  bronze finial (sōrin) of nine rings and a gold jewel. 34 m. Faces +z. */
function pagoda(): Part[] {
  const parts: Part[] = [{ geo: box(12.5, 1.4, 12.5, 0, 0.7, 0), colour: '#a9a499' }];
  const corners: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  let y = 1.4;
  for (let k = 0; k < 5; k++) {
    const w = 7.2 - 0.5 * k, h = k === 0 ? 3.4 : 2.6;
    parts.push({ geo: box(w, h, w, 0, y + h / 2, 0), colour: '#4a3426' });
    for (const [cx, cz] of corners) parts.push({ geo: box(0.4, h, 0.4, (cx * w) / 2, y + h / 2, (cz * w) / 2), colour: VERMILION });
    parts.push({ geo: box(w + 0.04, 0.28, w + 0.04, 0, y + h - 0.3, 0), colour: VERMILION });
    // a vermilion door in the middle of each face
    parts.push({ geo: box(w * 0.28, h * 0.62, w + 0.06, 0, y + h * 0.4, 0), colour: '#a83a24' });
    parts.push({ geo: box(w + 0.06, h * 0.62, w * 0.28, 0, y + h * 0.4, 0), colour: '#a83a24' });
    y += h;
    // the bracket course under the eave, lit warm vermilion at night
    parts.push({ geo: box(w + 1.3, 0.45, w + 1.3, 0, y + 0.22, 0), colour: '#ff4818', glow: 1.0 });
    y += 0.45;
    const eave = w / 2 + 3.0, lift = 1.45;
    const topHalf = k === 4 ? 0.5 : (7.2 - 0.5 * (k + 1)) / 2 + 0.35;
    const rise = k === 4 ? 2.6 : 1.5;
    parts.push({ geo: hipRoof(eave, eave, topHalf, topHalf, rise, lift, w / 2 + 0.6, w / 2 + 0.6).translate(0, y, 0), colour: '#2f3237' });
    for (const [cx, cz] of corners) parts.push(...eaveLantern(cx * (eave - 0.7), y + lift - 0.55, cz * (eave - 0.7)));
    y += rise;
  }
  // the finial: a mast with nine rings and a jewel
  parts.push({ geo: post(0.24, 0.15, y - 0.3, y + 7.2, 8), colour: BRONZE });
  parts.push({ geo: box(1.3, 0.5, 1.3, 0, y + 0.25, 0), colour: BRONZE });
  for (let i = 0; i < 9; i++) parts.push({ geo: post(0.55 - i * 0.02, 0.55 - i * 0.02, y + 1.3 + i * 0.55, y + 1.42 + i * 0.55, 8, 0, 0, false), colour: BRONZE });
  parts.push({ geo: new THREE.SphereGeometry(0.36, 8, 6).translate(0, y + 7.5, 0), colour: GOLD });
  return parts;
}

/** The main hall: a stone platform, a veranda of vermilion columns before white walls and lit
 *  lattice doors, a great copper-green roof with gold-capped ridge logs. Faces +z. */
function hall(): Part[] {
  const W = 20, D = 14;
  const parts: Part[] = [
    { geo: box(W + 2, 1.2, D + 2, 0, 0.6, 0), colour: '#a9a499' },
    { geo: box(6, 0.6, 1.8, 0, 0.3, D / 2 + 1.9), colour: '#a9a499' },
    { geo: box(6, 0.6, 0.9, 0, 0.9, D / 2 + 1.45), colour: '#a9a499' },
    { geo: box(W + 1, 0.3, D + 1, 0, 1.35, 0), colour: '#6b4a32' },
    { geo: box(W - 2, 4.6, D - 3, 0, 3.8, -0.3), colour: '#ebe5d8' },
    ...shoji(W - 5, 3.2, 0, 3.4, (D - 3) / 2 - 0.22, 0.4),
    { geo: box(W + 0.2, 0.55, 0.45, 0, 6.35, D / 2 - 0.4), colour: VERMILION },
    { geo: box(W + 0.2, 0.55, 0.45, 0, 6.35, -D / 2 + 0.4), colour: VERMILION },
    { geo: box(0.45, 0.55, D, -W / 2 + 0.3, 6.35, 0), colour: VERMILION },
    { geo: box(0.45, 0.55, D, W / 2 - 0.3, 6.35, 0), colour: VERMILION },
    { geo: hipRoof(W / 2 + 3, D / 2 + 3, W / 2 - 3.5, 0.7, 6, 1.3, W / 2, D / 2).translate(0, 6.6, 0), colour: '#5f7a6e' },
    { geo: box(W - 6.4, 0.7, 1.1, 0, 12.95, 0), colour: '#4c6458' },
  ];
  for (let i = 0; i < 6; i++) {
    const x = -W / 2 + 0.6 + (i * (W - 1.2)) / 5;
    for (const z of [D / 2 - 0.4, -D / 2 + 0.4]) parts.push({ geo: post(0.3, 0.28, 1.5, 6.1, 8, x, z), colour: VERMILION });
  }
  for (const z of [-2.2, 2.2]) for (const x of [-W / 2 + 0.3, W / 2 - 0.3]) parts.push({ geo: post(0.3, 0.28, 1.5, 6.1, 8, x, z), colour: VERMILION });
  // ridge logs (katsuogi) across the ridge
  for (let i = 0; i < 5; i++) parts.push({ geo: new THREE.CylinderGeometry(0.22, 0.22, 1.9, 8).rotateX(Math.PI / 2).translate(-4 + i * 2, 13.55, 0), colour: '#4a3426' });
  for (const x of [-4, 4]) parts.push({ geo: post(0.34, 0.34, 4.6, 5.4, 8, x, D / 2 + 1.0, false), colour: '#f2e6d0', glow: 1 });
  return parts;
}

/** The drum bridge (taiko-bashi) over the koi pond's waist, its span along z: a half-round deck
 *  between vermilion railings with bronze onion caps, a dark arch under it and a paper lantern on
 *  each end post. */
function redBridge(): Part[] {
  const parts: Part[] = [];
  const L = 8, segs = 14;
  const deck = (z: number) => 0.5 + 3.7 * Math.pow(Math.max(0, Math.cos((Math.PI / 2) * (z / L))), 0.75);
  for (let k = 0; k < segs; k++) {
    const z0 = -L + (2 * L * k) / segs, z1 = -L + (2 * L * (k + 1)) / segs;
    const a = new THREE.Vector3(0, deck(z0), z0), b = new THREE.Vector3(0, deck(z1), z1);
    parts.push({ geo: beam(a.clone().setY(a.y - 0.25), b.clone().setY(b.y - 0.25), 2.9, 0.5), colour: VERMILION });
    parts.push({ geo: beam(a.clone().setY(a.y + 0.03), b.clone().setY(b.y + 0.03), 2.6, 0.06), colour: '#7a5136' });
    // the arch's dark underside, a little inside the deck
    parts.push({ geo: beam(a.clone().setY(a.y * 0.7 - 0.6), b.clone().setY(b.y * 0.7 - 0.6), 2.2, 0.35), colour: '#3a2a22' });
    for (const x of [-1.35, 1.35]) {
      parts.push({ geo: beam(new THREE.Vector3(x, a.y + 0.95, z0), new THREE.Vector3(x, b.y + 0.95, z1), 0.14, 0.14), colour: VERMILION });
      parts.push({ geo: beam(new THREE.Vector3(x, a.y + 0.5, z0), new THREE.Vector3(x, b.y + 0.5, z1), 0.09, 0.09), colour: VERMILION });
    }
  }
  for (let k = 0; k <= segs; k += 2) {
    const z = -L + (2 * L * k) / segs;
    for (const x of [-1.35, 1.35]) parts.push({ geo: box(0.16, 1.05, 0.16, x, deck(z) + 0.5, z), colour: VERMILION });
  }
  for (const z of [-L, L]) for (const x of [-1.35, 1.35]) {
    parts.push({ geo: new THREE.SphereGeometry(0.16, 8, 6).scale(1, 1.25, 1).translate(x, deck(z) + 1.2, z), colour: BRONZE });
    parts.push({ geo: post(0.2, 0.2, deck(z) + 1.4, deck(z) + 1.8, 6, x, z, false), colour: '#f2e6d0', glow: 2 });
  }
  for (const z of [-4.5, 4.5]) for (const x of [-1.0, 1.0]) parts.push({ geo: post(0.16, 0.16, -1.2, deck(z) - 0.4, 6, x, z), colour: '#3b2a20' });
  return parts;
}

/** A clump of bamboo lining the esses: fewer culms than the forest's, baked into the props. */
function bambooRow(variant: number): Part[] {
  const rng = mulberry32(911 + Math.floor(variant * 3));
  return bambooClump(0, rng, 10, 5).map((p) => ({ geo: p.geo, colour: p.colour.clone().multiplyScalar(0.92) }));
}

function shapeOf(it: PropItem): Part[] {
  const s = it.scale ?? 1;
  switch (it.kind) {
    case 'torii': return torii((it.arch?.half ?? 10.5 * s) / s, it.variant === 1, it.variant === 2);
    case 'lantern_string': return lanternString(it.arch?.half ?? 11, it.variant);
    case 'stone_lantern': return stoneLantern(it.variant >= 0.5);
    case 'banner': return banner(it.variant);
    case 'townhouse': return townhouse(it.variant);
    case 'townhouse_b': return shop(it.variant);
    case 'inn': return inn(it.variant);
    case 'pagoda': return pagoda();
    case 'hall': return hall();
    case 'red_bridge': return redBridge();
    case 'fence': return fence(8);
    case 'sacred_cedar': return sacredCedar(it.variant);
    case 'temizuya': return temizuya();
    case 'bell_tower': return bellTower();
    case 'ema': return emaRack(it.variant);
    case 'bamboo_row': return bambooRow(it.variant);
    case 'reeds': return reeds(it.variant);
    case 'boathouse': return boathouse();
    case 'jetty': return jetty(14);
    case 'minka': return minka(it.variant);
    case 'bollard': return bollard();
    case 'bridge_rail': return bridgeRail(4, it.variant >= 0.5);
    case 'crest_lantern': return crestLantern();
    case 'inlet_gate': return inletGate();
    case 'city_block': return cityBlock(it.variant);
    case 'stall': return stall(it.variant);
    case 'vending': return vending(it.variant);
    case 'sakura': return sakura(it.variant);
    case 'neon_pole': return neonPole(it.variant ?? 0);
    case 'lantern_stand': return lanternStand(it.variant ?? 0);
    case 'red_pagoda': return redPagoda();
    default: return [];
  }
}

/** A prop's triangles, in its own frame: positions, normals, colours (linear) and glow. */
interface Baked { pos: Float32Array; nor: Float32Array; col: Float32Array; glow: Float32Array }

function bake(parts: Part[]): Baked {
  const geos = parts.map((p) => {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo;
    if (g !== p.geo) p.geo.dispose();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    return g;
  });
  const count = geos.reduce((n, g) => n + g.getAttribute('position').count, 0);
  const out: Baked = { pos: new Float32Array(count * 3), nor: new Float32Array(count * 3), col: new Float32Array(count * 3), glow: new Float32Array(count) };
  const c = new THREE.Color();
  let at = 0;
  geos.forEach((g, k) => {
    const p = g.getAttribute('position') as THREE.BufferAttribute, n = g.getAttribute('normal') as THREE.BufferAttribute;
    const part = parts[k];
    c.set(part.colour);
    // a part may bring its own vertex colours (the cherry tree), tinted by its colour
    const vc = g.getAttribute('color') as THREE.BufferAttribute | undefined;
    for (let i = 0; i < p.count; i++, at++) {
      out.pos.set([p.getX(i), p.getY(i), p.getZ(i)], at * 3);
      out.nor.set([n.getX(i), n.getY(i), n.getZ(i)], at * 3);
      if (vc) out.col.set([c.r * vc.getX(i), c.g * vc.getY(i), c.b * vc.getZ(i)], at * 3);
      else out.col.set([c.r, c.g, c.b], at * 3);
      if (part.glowY) {
        const [y0, y1, g0, g1] = part.glowY;
        const t = Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0)));
        out.glow[at] = g0 + (g1 - g0) * t;
      } else out.glow[at] = part.glow ?? 0;
    }
    g.dispose();
  });
  return out;
}

/** One prop's shape in its own frame (not yet scaled, turned or moved): position, normal, colour
 *  and aGlow, as the cells carry them. */
export function propGeometry(it: PropItem): THREE.BufferGeometry {
  const b = bake(shapeOf(it));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(b.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(b.col, 3));
  g.setAttribute('aGlow', new THREE.BufferAttribute(b.glow, 1));
  return g;
}

/** Shapes that don't depend on the item's size are baked once per kind and look. */
function cacheKey(it: PropItem) {
  switch (it.kind) {
    case 'torii': return `torii:${((it.arch?.half ?? 0) / (it.scale ?? 1)).toFixed(2)}:${it.variant === 1 || it.variant === 2 ? it.variant : 0}`;
    case 'lantern_string': return `string:${(it.arch?.half ?? 0).toFixed(2)}:${Math.floor(it.variant * 4)}`;
    case 'banner': case 'inn': case 'ema': return `${it.kind}:${Math.floor(it.variant * 4) % 4}`;
    // the street's houses each carry their own neon, so they are baked by their exact look
    case 'townhouse': case 'townhouse_b': case 'city_block': case 'stall': case 'vending': case 'sakura': case 'neon_pole': case 'lantern_stand': return `${it.kind}:${it.variant.toFixed(3)}`;
    case 'stone_lantern': case 'bridge_rail': case 'reeds': return `${it.kind}:${it.variant >= 0.5 ? 1 : 0}`;
    case 'bamboo_row': return `${it.kind}:${Math.floor(it.variant * 3)}`;
    case 'sacred_cedar': case 'minka': return `${it.kind}:${Math.floor(it.variant * 3)}`;
    default: return it.kind;
  }
}

const CELL = 400;

export function buildProps(items: PropItem[], shadows: boolean): PropsBuild {
  const group = new THREE.Group();
  group.name = 'props';
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uLights = worldUniforms.uLights;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLights;\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  // paper and lit windows: warm light from inside, after dark. A glow of 2.5 and above is neon
  // (neonProps.ts): the tube's own colour, lit from dusk, at strength glow - 2.
  float neon = step(2.5, vGlow);
  vec3 warm = mix(diffuseColor.rgb, vec3(1.0, 0.62, 0.3), 0.45) * vGlow * uLights * 2.6;
  vec3 tube = diffuseColor.rgb * (vGlow - 2.0) * (0.3 + 0.7 * uLights) * 2.4;
  totalEmissiveRadiance += mix(warm, tube, neon);`);
  };
  const baked = new Map<string, Baked>();
  const cells = new Map<string, { item: PropItem; b: Baked }[]>();
  for (const it of items) {
    const key = cacheKey(it);
    let b = baked.get(key);
    if (!b) {
      const parts = shapeOf(it);
      if (!parts.length) continue;
      baked.set(key, (b = bake(parts)));
    }
    const ck = `${Math.floor(it.x / CELL)},${Math.floor(it.z / CELL)}`;
    let list = cells.get(ck);
    if (!list) cells.set(ck, (list = []));
    list.push({ item: it, b });
  }
  const meshes: THREE.Mesh[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const v = new THREE.Vector3(), s = new THREE.Vector3(), at = new THREE.Vector3();
  for (const [ck, list] of cells) {
    const count = list.reduce((n, e) => n + e.b.glow.length, 0);
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3), glow = new Float32Array(count);
    let o = 0;
    for (const { item, b } of list) {
      const sc = item.scale ?? 1;
      q.setFromAxisAngle(up, item.rot);
      m.compose(at.set(item.x, item.y, item.z), q, s.set(sc, sc, sc));
      const n = b.glow.length;
      for (let i = 0; i < n; i++) {
        v.fromArray(b.pos, i * 3).applyMatrix4(m).toArray(pos, (o + i) * 3);
        v.fromArray(b.nor, i * 3).applyQuaternion(q).toArray(nor, (o + i) * 3);
      }
      col.set(b.col, o * 3);
      glow.set(b.glow, o);
      o += n;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material);
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    mesh.name = `props-${ck}`;
    group.add(mesh);
    meshes.push(mesh);
  }
  return {
    group,
    update() {},
    setShadows(on) {
      for (const mesh of meshes) mesh.castShadow = on;
    },
    loadBaked: () => Promise.resolve(),
    dispose() {
      for (const mesh of meshes) mesh.geometry.dispose();
      material.dispose();
      group.clear();
    },
  };
}
