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
import { TORII, STRING } from './kit';

/** A part of a prop: a shape, its colour (sRGB hex) and how much it glows after dark (0..1). */
interface Part { geo: THREE.BufferGeometry; colour: string; glow?: number }

const VERMILION = '#dc5230', BLACK = '#1c1a1a', GRANITE = '#9a978f', TILE = '#3b3f46', TIMBER = '#3f2d22';
const DARK_GLASS = '#2a2420', BRONZE = '#5b4a32', GOLD = '#b08d3a';

const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/** A cylinder from y0 up to y1. */
const post = (r0: number, r1: number, y0: number, y1: number, sides: number, x = 0, z = 0, open = true) =>
  new THREE.CylinderGeometry(r1, r0, y1 - y0, sides, 1, open).translate(x, (y0 + y1) / 2, z);

/** A beam of w x h cross-section from a to b, its top kept facing up. */
function beam(a: THREE.Vector3, b: THREE.Vector3, w: number, h: number) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = d.length();
  const g = new THREE.BoxGeometry(w, h, len);
  g.rotateX(-Math.atan2(d.y, Math.hypot(d.x, d.z)));
  g.rotateY(Math.atan2(d.x, d.z));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** A hipped roof with upturned corners: eaves round a rectangle of half-sizes (ax, az) at y 0, rising
 *  to a top rectangle (bx, bz) at `rise` (a ridge when bz is small), with an underside back to the
 *  walls (wx, wz). Corners lift by `lift`. */
function hipRoof(ax: number, az: number, bx: number, bz: number, rise: number, lift: number, wx: number, wz: number) {
  const per = 4; // points per side
  const ring = (hx: number, hz: number, y: number, up: number) => {
    const pts: THREE.Vector3[] = [];
    const sides: [number, number, number, number][] = [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]];
    for (const [x0, z0, x1, z1] of sides) {
      for (let k = 0; k < per; k++) {
        const t = k / per;
        const x = (x0 + (x1 - x0) * t) * hx, z = (z0 + (z1 - z0) * t) * hz;
        // lift grows towards the corners: |s| is 1 at a corner, 0 mid-side
        const s = Math.abs(t * 2 - 1);
        pts.push(new THREE.Vector3(x, y + up * Math.pow(s, 3), z));
      }
    }
    return pts;
  };
  const eave = ring(ax, az, 0, lift), top = ring(bx, bz, rise, 0), under = ring(wx, wz, -0.35, 0);
  const pos: number[] = [];
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const n = eave.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    // the tiles, facing up and out
    tri(eave[i], eave[j], top[i]);
    tri(eave[j], top[j], top[i]);
    // the underside, facing down
    tri(eave[i], under[i], eave[j]);
    tri(eave[j], under[i], under[j]);
  }
  // the top: a flat cap (hidden under a ridge or the next storey)
  for (let i = 1; i < n - 1; i++) tri(top[0], top[i], top[i + 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** A myōjin torii spanning 2 x half metres between its posts (at scale 1): black-lacquered feet,
 *  a black donor's band up the front and back of each post, and (in the tunnel) a paper lantern
 *  hung from the tie beam's middle. */
function torii(half: number, lantern: boolean): Part[] {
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
    parts.push({ geo: shear(post(r * 1.06, r * 0.92, 1.4, top - 1.0, 10, x)), colour: VERMILION });
    // black-lacquered foot, down into the ground wherever the bank falls away
    parts.push({ geo: shear(post(r * 1.14, r * 1.08, -sink, 1.4, 10, x)), colour: BLACK });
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

/** A granite lantern (kasuga-dōrō) whose fire box glows after dark. 2.7 m. */
function stoneLantern(): Part[] {
  return [
    { geo: post(0.58, 0.5, 0, 0.3, 6, 0, 0, false), colour: GRANITE },
    { geo: post(0.18, 0.15, 0.3, 1.35, 8), colour: GRANITE },
    { geo: post(0.3, 0.42, 1.35, 1.57, 6, 0, 0, false), colour: GRANITE },
    { geo: box(0.5, 0.5, 0.5, 0, 1.82, 0), colour: GRANITE },
    { geo: box(0.26, 0.26, 0.54, 0, 1.84, 0), colour: '#ffd9a0', glow: 1 },
    { geo: box(0.54, 0.26, 0.26, 0, 1.84, 0), colour: '#ffd9a0', glow: 1 },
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

/** A two-storey townhouse (machiya): a timber lattice front with a door curtain, a little eave, a
 *  plastered upper floor with a slatted window, a tiled roof parallel to the street. Front +z. */
function townhouse(variant: number): Part[] {
  const W = 8, D = 9, k = Math.floor(variant * 4) % 4;
  const f = D / 2;
  // the little tiled eave over the shop front
  const eave = new THREE.BoxGeometry(W + 0.4, 0.16, 1.6).rotateX(0.38).translate(0, 3.55, f + 0.55);
  const parts: Part[] = [
    { geo: box(W, 3.3, D, 0, 1.65, 0), colour: TIMBER },
    { geo: box(W - 1.2, 2.2, 0.1, -0.3, 1.6, f + 0.02), colour: DARK_GLASS, glow: 0.8 },
    { geo: box(1.6, 1.1, 0.05, W / 2 - 1.5, 2.15, f + 0.3), colour: NOREN[k] },
    { geo: eave, colour: TILE },
    { geo: box(W, 2.4, D - 1.6, 0, 4.5, -0.8), colour: PLASTERS[(k + 1) % 4] },
    { geo: box(W - 2.4, 0.8, 0.1, 0, 4.6, f - 1.55), colour: DARK_GLASS, glow: 0.8 },
    { geo: gable(D + 0.6, 2.6, W + 0.8, 0, 5.7, -0.4, true), colour: TILE },
    { geo: box(W + 0.9, 0.25, 0.32, 0, 8.4, -0.4), colour: '#2e3136' },
  ];
  // lattice slats over the lit front
  for (let i = 0; i < 9; i++) parts.push({ geo: box(0.09, 2.3, 0.12, -W / 2 + 0.9 + i * 0.62, 1.6, f + 0.1), colour: '#2e2018' });
  for (let i = 0; i < 6; i++) parts.push({ geo: box(0.08, 0.8, 0.12, -2.4 + i * 0.96, 4.6, f - 1.5), colour: PLASTERS[(k + 1) % 4] });
  return parts;
}

/** A one-storey shop with a plastered band and a steep roof, and a red lantern by its door. */
function shop(variant: number): Part[] {
  const W = 7.6, D = 8.4, k = Math.floor(variant * 4) % 4;
  const f = D / 2;
  const parts: Part[] = [
    { geo: box(W, 3.6, D, 0, 1.8, 0), colour: '#5a4030' },
    { geo: box(W - 1.4, 2.6, 0.1, 0, 1.6, f + 0.02), colour: DARK_GLASS, glow: 0.9 },
    { geo: box(2.4, 1.0, 0.05, 0, 2.5, f + 0.3), colour: NOREN[(k + 2) % 4] },
    { geo: box(W, 0.8, D, 0, 4.0, 0), colour: PLASTERS[k] },
    { geo: gable(D + 0.8, 2.6, W + 0.8, 0, 4.4, 0, true), colour: TILE },
    { geo: box(W + 0.9, 0.25, 0.32, 0, 7.1, 0), colour: '#2e3136' },
    { geo: post(0.24, 0.24, 2.2, 2.75, 8, W / 2 - 0.5, f + 0.45, false), colour: '#c8342a', glow: 1 },
  ];
  for (let i = 0; i < 7; i++) parts.push({ geo: box(0.08, 2.7, 0.12, -W / 2 + 1.0 + i * 0.93, 1.6, f + 0.1), colour: '#2e2018' });
  return parts;
}

/** A lakeside inn (ryokan): two floors of lit windows behind a balcony, facing the lake (+z). */
function inn(variant: number): Part[] {
  const W = 17, D = 8.6, f = D / 2, k = Math.floor(variant * 4) % 4;
  const parts: Part[] = [
    { geo: box(W, 3.4, D, 0, 1.7, 0), colour: TIMBER },
    { geo: box(W - 2, 2.2, 0.1, 0, 1.7, f + 0.02), colour: DARK_GLASS, glow: 0.8 },
    { geo: box(W + 0.4, 0.22, 1.4, 0, 3.5, f + 0.6), colour: '#5a3e2c' },
    { geo: box(W + 0.4, 0.9, 0.08, 0, 4.05, f + 1.25), colour: '#4a3324' },
    { geo: box(W, 3.0, D, 0, 5.1, 0), colour: PLASTERS[k] },
    { geo: gable(D + 1.6, 3.4, W + 1.4, 0, 6.6, 0, true), colour: TILE },
    { geo: box(W + 1.5, 0.3, 0.34, 0, 10.05, 0), colour: '#2e3136' },
    { geo: box(2.6, 1.0, 0.05, 0, 2.4, f + 0.35), colour: NOREN[k] },
  ];
  for (let i = 0; i < 5; i++) parts.push({ geo: box(2.2, 1.3, 0.1, -6.4 + i * 3.2, 5.1, f + 0.03), colour: DARK_GLASS, glow: 0.85 });
  for (const x of [-7.6, 7.6]) parts.push({ geo: post(0.24, 0.24, 2.5, 3.05, 8, x, f + 0.9, false), colour: '#f2e6d0', glow: 1 });
  return parts;
}

/** The five-storey pagoda: white walls framed in vermilion, dark tiled roofs with upturned
 *  corners, a bronze spire. 32 m. Faces +z. */
function pagoda(): Part[] {
  const parts: Part[] = [{ geo: box(12, 1.4, 12, 0, 0.7, 0), colour: '#a9a499' }];
  let y = 1.4;
  for (let k = 0; k < 5; k++) {
    const w = 7.4 - 0.55 * k, h = k === 0 ? 4.2 : 3.2;
    if (k > 0) {
      parts.push({ geo: box(w + 0.9, 0.25, w + 0.9, 0, y + 0.125, 0), colour: VERMILION });
      y += 0.25;
    }
    parts.push({ geo: box(w, h, w, 0, y + h / 2, 0), colour: '#e4ddcd' });
    for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) parts.push({ geo: box(0.42, h, 0.42, (cx * w) / 2, y + h / 2, (cz * w) / 2), colour: VERMILION });
    parts.push({ geo: box(w + 0.02, 0.32, w + 0.02, 0, y + h * 0.42, 0), colour: VERMILION });
    parts.push({ geo: box(w * 0.32, h * 0.55, w + 0.04, 0, y + h * 0.42, 0), colour: '#5a2a1e' });
    y += h;
    parts.push({ geo: box(w + 0.7, 0.5, w + 0.7, 0, y + 0.25, 0), colour: VERMILION });
    y += 0.5;
    const top = k === 4 ? 0.5 : (7.4 - 0.55 * (k + 1)) / 2 + 0.45;
    parts.push({ geo: hipRoof(w / 2 + 2.1, w / 2 + 2.1, top, top, k === 4 ? 2.4 : 1.4, 0.85, w / 2 + 0.3, w / 2 + 0.3).translate(0, y, 0), colour: '#34373d' });
    y += k === 4 ? 2.4 : 1.4;
  }
  // the spire: a mast with nine rings and a jewel
  parts.push({ geo: post(0.2, 0.15, y - 0.2, y + 6.2, 8), colour: BRONZE });
  for (let i = 0; i < 9; i++) parts.push({ geo: post(0.42, 0.42, y + 1.0 + i * 0.5, y + 1.1 + i * 0.5, 8, 0, 0, false), colour: BRONZE });
  parts.push({ geo: new THREE.SphereGeometry(0.32, 8, 6).translate(0, y + 6.4, 0), colour: GOLD });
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
    { geo: box(W - 5, 3.2, 0.1, 0, 3.4, (D - 3) / 2 - 0.24), colour: '#3a2a1e', glow: 0.55 },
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

/** The red arched bridge over the koi pond's waist, its span along z: a steep drum-bridge arch so
 *  it reads from a distance. */
function redBridge(): Part[] {
  const parts: Part[] = [];
  const L = 10, segs = 10;
  const deck = (z: number) => 0.8 + 2.6 * (1 - (z / L) ** 2);
  for (let k = 0; k < segs; k++) {
    const z0 = -L + (2 * L * k) / segs, z1 = -L + (2 * L * (k + 1)) / segs;
    parts.push({ geo: beam(new THREE.Vector3(0, deck(z0) - 0.2, z0), new THREE.Vector3(0, deck(z1) - 0.2, z1), 3.2, 0.4), colour: VERMILION });
    parts.push({ geo: beam(new THREE.Vector3(0, deck(z0) + 0.02, z0), new THREE.Vector3(0, deck(z1) + 0.02, z1), 2.9, 0.06), colour: '#7a5136' });
    for (const x of [-1.5, 1.5]) parts.push({ geo: beam(new THREE.Vector3(x, deck(z0) + 0.95, z0), new THREE.Vector3(x, deck(z1) + 0.95, z1), 0.13, 0.13), colour: VERMILION });
  }
  for (let k = 0; k <= segs; k++) {
    const z = -L + (2 * L * k) / segs;
    for (const x of [-1.5, 1.5]) parts.push({ geo: box(0.15, 1.0, 0.15, x, deck(z) + 0.5, z), colour: VERMILION });
  }
  for (const z of [-4.5, 4.5]) for (const x of [-1.1, 1.1]) parts.push({ geo: post(0.16, 0.16, -1.2, deck(z) - 0.3, 6, x, z), colour: '#3b2a20' });
  return parts;
}

function shapeOf(it: PropItem): Part[] {
  const s = it.scale ?? 1;
  switch (it.kind) {
    case 'torii': return torii((it.arch?.half ?? 10.5 * s) / s, it.variant === 1);
    case 'lantern_string': return lanternString(it.arch?.half ?? 11, it.variant);
    case 'stone_lantern': return stoneLantern();
    case 'banner': return banner(it.variant);
    case 'townhouse': return townhouse(it.variant);
    case 'townhouse_b': return shop(it.variant);
    case 'inn': return inn(it.variant);
    case 'pagoda': return pagoda();
    case 'hall': return hall();
    case 'red_bridge': return redBridge();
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
    c.set(parts[k].colour);
    for (let i = 0; i < p.count; i++, at++) {
      out.pos.set([p.getX(i), p.getY(i), p.getZ(i)], at * 3);
      out.nor.set([n.getX(i), n.getY(i), n.getZ(i)], at * 3);
      out.col.set([c.r, c.g, c.b], at * 3);
      out.glow[at] = parts[k].glow ?? 0;
    }
    g.dispose();
  });
  return out;
}

/** Shapes that don't depend on the item's size are baked once per kind and look. */
function cacheKey(it: PropItem) {
  switch (it.kind) {
    case 'torii': return `torii:${((it.arch?.half ?? 0) / (it.scale ?? 1)).toFixed(2)}:${it.variant === 1 ? 1 : 0}`;
    case 'lantern_string': return `string:${(it.arch?.half ?? 0).toFixed(2)}:${Math.floor(it.variant * 4)}`;
    case 'banner': case 'townhouse': case 'townhouse_b': case 'inn': return `${it.kind}:${Math.floor(it.variant * 4) % 4}`;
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
  // paper and lit windows: warm light from inside, after dark
  totalEmissiveRadiance += mix(diffuseColor.rgb, vec3(1.0, 0.62, 0.3), 0.45) * vGlow * uLights * 2.6;`);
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
