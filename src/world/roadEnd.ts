// The end of an open route's run-off (RouteDef.runoff): the road is closed there, like a real road
// closed for works. A row of striped trestle boards across the road (or a pair of swing gates) with
// amber lamps, a ROAD CLOSED sign facing the arriving cars, a line of cones in front, and something
// past the barrier that says why the road stops: concrete blocks, a log stack and a gravel heap, or
// a grit heap, as the route's own `closure` or its theme asks (trestles and blocks otherwise).
// The ground carries on level past the asphalt and then falls or rises to the land (Track.terrainHeight).
//
// It is all one mesh with one material: the boards, the sign, the cones and the blocks take their
// colours from one small atlas drawn at run time, so the closure costs a single draw call.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Track, Theme } from './track';
import { canvasTexture } from '../render/textures';
import type { GantryBand } from './gantry';
import { worldUniforms } from './terrainMesh';

const FONT = "'Barlow Condensed', 'Arial Narrow', Impact, sans-serif";

export const ROAD_END = {
  /** asphalt left past the closure line (m): the barrier stands this far short of the road's end */
  beyond: 10,
  /** the first cone stands this far before the closure line (m) */
  taper: 26,
  /** the closure (its first cone) stays at least this far past the furthest parking spot (m): more
   *  than a stopping car's look-ahead (finishStop.ts: 42 m at most) plus a car's length */
  clearOfSpot: 50,
};

export type ClosureStyle = 'trestle' | 'gate';
export type ClosureExtra = 'blocks' | 'logs' | 'heap';

/** A part of the closure, placed by distance along the road (track.sAt scale) and offset across it. */
export interface ClosureSpot { s: number; lat: number }

export interface ClosurePlan {
  /** the closure line: its sample, and its distance along the road */
  index: number;
  s: number;
  style: ClosureStyle;
  /** the barrier reaches this far either side of the centre line (m), to just short of the walls */
  reach: number;
  cones: ClosureSpot[];
  extras: ClosureExtra[];
  /** the furthest spot a finished car parks on (track.sAt scale) */
  lastSpot: number;
}

/** The closure each theme gets when its route names none (RouteDef.closure): kept for the themes
 *  other cities' routes may use. */
const STYLE: Record<string, { style: ClosureStyle; extras: ClosureExtra[] }> = {
  cliff: { style: 'trestle', extras: ['blocks'] },
  headland: { style: 'trestle', extras: ['blocks'] },
  harbour: { style: 'trestle', extras: ['blocks'] },
  city: { style: 'trestle', extras: ['blocks'] },
  forest: { style: 'trestle', extras: ['logs', 'heap'] },
  mountain: { style: 'gate', extras: ['heap', 'blocks'] },
};

/** Where an open route's run-off is closed, or null for a route without one. */
export function closurePlan(track: Track): ClosurePlan | null {
  const ro = track.def.runoff;
  if (track.closed || !ro || track.raceEnd >= track.n - 1) return null;
  const end = track.n - 1;
  const index = end - Math.round(ROAD_END.beyond / track.ds);
  const s = track.sAt(index);
  const reach = track.wallOffset(index) - 0.35;
  const cones: ClosureSpot[] = [];
  // a row across the road in front of the boards
  const row = Math.max(3, Math.round((reach * 2) / 2.3));
  for (let k = 0; k <= row; k++) cones.push({ s: s - 2.6, lat: -reach + 0.4 + ((reach - 0.4) * 2 * k) / row });
  // and a line along each edge line leading up to it
  for (const side of [-1, 1]) {
    const hw = track.halfW[index];
    for (let d = ROAD_END.taper; d >= 8; d -= 6) cones.push({ s: s - d, lat: side * (hw - 0.45) });
  }
  const { style, extras } = track.def.closure ?? STYLE[track.def.theme] ?? { style: 'trestle', extras: ['blocks'] };
  return { index, s, style, reach, cones, extras, lastSpot: track.sAt(track.finishIndex) + ro.stopAt };
}

// ---------- the atlas ----------

const ATLAS = 512;
/** pixel rectangles in the atlas: [x0, y0, x1, y1], canvas coordinates (y down) */
type Rect = readonly [number, number, number, number];
const SIGN: Rect = [0, 0, 512, 256];
/** the sign's face in UV space, [u0, v0, u1, v1]: how a test finds which way it faces */
export const SIGN_UV = [SIGN[0] / ATLAS, 1 - SIGN[3] / ATLAS, SIGN[2] / ATLAS, 1 - SIGN[1] / ATLAS] as const;
const STRIPES: Rect = [0, 256, 512, 320];
/** the stripe band's right-hand edge in UV space: no face mapped to it may run past this */
export const STRIPES_U1 = STRIPES[2] / ATLAS;
/** the stripe band holds this many metres of board */
const STRIPE_M = 4;
const sw = (col: number, row: number): Rect => [col * 64 + 24, 320 + row * 64 + 24, col * 64 + 40, 320 + row * 64 + 40];
const ORANGE = sw(0, 0), WHITE = sw(1, 0), STEEL = sw(2, 0), RUBBER = sw(3, 0), CONCRETE = sw(4, 0), BARK = sw(5, 0), LOGEND = sw(6, 0), GRAVEL = sw(7, 0);
const LAMP = sw(0, 1), SIGNBACK = sw(1, 1), RED = sw(2, 1), EARTH = sw(3, 1), ASPHALT = sw(4, 1);
/** the lamps' whole 64 px cell in UV space, [u0, v0, u1, v1]: the shader makes only these blink and glow */
export const LAMP_CELL_UV = [0, 1 - 448 / ATLAS, 64 / ATLAS, 1 - 384 / ATLAS] as const;
// [rect, colour, emissive]: the emissive is what shows after dark (scaled by the world's lights, see
// nightGlow): the boards, the cones' bands and the discs are retroreflective, so they catch the light
const SWATCH: [Rect, string, string][] = [
  [ORANGE, '#f0641e', '#4a1a08'], [WHITE, '#eeeeea', '#6a6a66'], [STEEL, '#8d939b', '#000000'], [RUBBER, '#1a1b1e', '#000000'],
  [CONCRETE, '#b9b5ac', '#000000'], [BARK, '#5a4330', '#000000'], [LOGEND, '#c7a172', '#000000'], [GRAVEL, '#8a8274', '#000000'],
  [LAMP, '#ffb020', '#ffb020'], [SIGNBACK, '#5d636b', '#000000'], [RED, '#c4231b', '#5a0c08'], [EARTH, '#7a6248', '#000000'],
  [ASPHALT, '#33322f', '#000000'],
];

/** The ROAD CLOSED sign, in the gantries' style: ink, chequered edges, amber rules, cream type. */
function drawSign(g: CanvasRenderingContext2D, [x0, y0, x1, y1]: Rect, dim: number) {
  const w = x1 - x0, h = y1 - y0;
  g.save();
  g.translate(x0, y0);
  g.fillStyle = '#0e1116';
  g.fillRect(0, 0, w, h);
  const sq = Math.round(h / 16);
  for (const yy of [0, h - sq * 2]) {
    for (let x = 0; x * sq < w; x++) for (let y = 0; y < 2; y++) {
      g.fillStyle = (x + y) % 2 ? '#f4f1ea' : '#15171b';
      g.fillRect(x * sq, yy + y * sq, sq, sq);
    }
  }
  g.fillStyle = '#ffb020';
  const rule = Math.max(2, Math.round(h * 0.022));
  g.fillRect(0, sq * 2, w, rule);
  g.fillRect(0, h - sq * 2 - rule, w, rule);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#f4f1ea';
  g.font = `italic 800 ${Math.round(h * 0.4)}px ${FONT}`;
  g.fillText('ROAD CLOSED', w / 2, h * 0.44, w * 0.9);
  g.fillStyle = '#ffb020';
  g.font = `italic 700 ${Math.round(h * 0.15)}px ${FONT}`;
  g.fillText('NO THROUGH ROAD', w / 2, h * 0.7, w * 0.8);
  if (dim > 0) { g.fillStyle = `rgba(0,0,0,${dim})`; g.fillRect(0, 0, w, h); }
  g.restore();
}

/** Red and white bands at 45 degrees: the boards and the gate booms. */
function drawStripes(g: CanvasRenderingContext2D, [x0, y0, x1, y1]: Rect, white: string, red: string) {
  const h = y1 - y0, period = (x1 - x0) / STRIPE_M / 2; // two bands a metre
  g.save();
  g.beginPath();
  g.rect(x0, y0, x1 - x0, h);
  g.clip();
  g.fillStyle = white;
  g.fillRect(x0, y0, x1 - x0, h);
  g.fillStyle = red;
  for (let x = x0 - h; x < x1 + h; x += period) {
    g.beginPath();
    g.moveTo(x, y1); g.lineTo(x + period / 2, y1); g.lineTo(x + period / 2 + h, y0); g.lineTo(x + h, y0);
    g.closePath();
    g.fill();
  }
  g.restore();
}

function drawAtlas(g: CanvasRenderingContext2D, emissive: boolean) {
  g.fillStyle = '#000000';
  g.fillRect(0, 0, ATLAS, ATLAS);
  drawSign(g, SIGN, emissive ? 0.7 : 0);
  // the boards are retroreflective: after dark their bands still read, white and red
  drawStripes(g, STRIPES, emissive ? '#8a8a84' : '#eeeeea', emissive ? '#5a0c08' : '#c4231b');
  for (const [[a, b, c, d], col, em] of SWATCH) {
    g.fillStyle = emissive ? em : col;
    // swatches fill their whole 64 px cell, so mipmaps never bleed into their centres
    g.fillRect(a - 24, b - 24, c - a + 48, d - b + 48);
  }
}

// ---------- the parts ----------

/** Point a part's UVs at a rectangle of the atlas: the whole rect, or its centre for a plain swatch. */
function mapUV(geo: THREE.BufferGeometry, r: Rect, uScale = 1, from = 0, count = Infinity) {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  const end = Math.min(uv.count, from + count);
  for (let i = from; i < end; i++) {
    const u = uv.getX(i) * uScale, v = uv.getY(i);
    uv.setXY(i, (r[0] + (r[2] - r[0]) * u) / ATLAS, 1 - (r[1] + (r[3] - r[1]) * (1 - v)) / ATLAS);
  }
}

/** A box (w across the road, h up, d along it) in a swatch; `front` maps its face towards the arriving
 *  cars (+z) to another rect, scaled along u by uScale. */
function box(w: number, h: number, d: number, r: Rect, front?: Rect, uScale = 1, back: Rect | undefined = front) {
  const g = new THREE.BoxGeometry(w, h, d);
  // BoxGeometry's faces come as +x, -x, +y, -y, +z, -z, four vertices each
  mapUV(g, r, 1, 0, 16);
  mapUV(g, front ?? r, front ? uScale : 1, 16, 4);
  mapUV(g, back ?? r, back ? uScale : 1, 20, 4);
  return g;
}

/** A cylinder in a swatch, its end caps (if it has them) in another. */
function cylinder(rTop: number, rBottom: number, h: number, r: Rect, segs = 10, caps: Rect = r) {
  const g = new THREE.CylinderGeometry(rTop, rBottom, h, segs);
  const side = (segs + 1) * 2;
  mapUV(g, r, 1, 0, side);
  mapUV(g, caps, 1, side);
  return g;
}

/** After dark (the world's lights, 0 by day and 1 at night) the retroreflective parts and the sign
 *  show; by day they hardly glow at all. The amber lamps blink, and at night glow bright enough to
 *  bloom. The lamps are told apart by their cell of the atlas. */
export const NIGHT_GLOW = { day: 0.15, lampDay: 0.6, lampNight: 3.2, blinkHz: 0.9 };
function nightGlow(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uLights = worldUniforms.uLights;
    sh.uniforms.uTime = worldUniforms.uTime;
    const [u0, v0, u1, v1] = LAMP_CELL_UV, f = (x: number) => x.toFixed(5);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLights; uniform float uTime;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  float dwLamp = step(${f(u0)}, vMapUv.x) * step(vMapUv.x, ${f(u1)}) * step(${f(v0)}, vMapUv.y) * step(vMapUv.y, ${f(v1)});
  float dwBlink = 0.45 + 0.55 * step(fract(uTime * ${f(NIGHT_GLOW.blinkHz)}), 0.55);
  float dwLampK = mix(${f(NIGHT_GLOW.lampDay)}, ${f(NIGHT_GLOW.lampNight)}, uLights) * dwBlink;
  totalEmissiveRadiance *= mix(mix(${f(NIGHT_GLOW.day)}, 1.0, uLights), dwLampK, dwLamp);`);
  };
  material.customProgramCacheKey = () => 'road-end-night';
}

export interface RoadEndBuild {
  mesh: THREE.Mesh;
  /** what blocks a replay camera's view (see tvCams.ts) */
  bands: GantryBand[];
  material: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
  /** draw the sign again once the game's type has loaded */
  redraw(): void;
}

/** Build the closure at the end of the track's run-off, or null for a route without one. */
export function buildRoadEnd(track: Track): RoadEndBuild | null {
  const plan = closurePlan(track);
  if (!plan) return null;
  const parts: THREE.BufferGeometry[] = [];
  const bands: GantryBand[] = [];
  const basis = new THREE.Matrix4(), m = new THREE.Matrix4(), tilt = new THREE.Matrix4();
  const right = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), toward = new THREE.Vector3();
  const box3 = new THREE.Box3();
  /** The frame at distance s along the road and lat across it, on the road surface (or the level ground
   *  past its end): x to the right, y up, z back towards the arriving cars. */
  const frame = (s: number, lat: number, rise = 0) => {
    // past the asphalt's end, carry straight on along its last heading
    const f = s / track.ds, i = Math.min(track.n - 2, Math.max(0, Math.floor(f))), t = f - i;
    const j = i + 1;
    const past = f > track.n - 1;
    const lerp = (a: ArrayLike<number>) => past ? a[j] : a[i] + (a[j] - a[i]) * t;
    const tx = lerp(track.tx), tz = lerp(track.tz), l = Math.hypot(tx, tz);
    right.set(-tz / l, 0, tx / l);
    toward.set(-tx / l, 0, -tz / l);
    const ahead = past ? (f - (track.n - 1)) * track.ds : 0;
    const x = lerp(track.x) + (tx / l) * ahead + right.x * lat, z = lerp(track.z) + (tz / l) * ahead + right.z * lat;
    // past the asphalt the ground is level with the road's end (terrainHeight's apron), 0.25 m lower
    const y = (past ? track.y[track.n - 1] - 0.25 : lerp(track.y) - Math.tan(lerp(track.bank)) * lat) + rise;
    basis.makeBasis(right, up, toward).setPosition(x, y, z);
    return basis;
  };
  /** add a part, centred at (cx, cy, cz) in the frame at (s, lat) */
  const put = (geo: THREE.BufferGeometry, s: number, lat: number, cx = 0, cy = 0, cz = 0, extra?: THREE.Matrix4, band = true) => {
    m.copy(frame(s, lat)).multiply(tilt.makeTranslation(cx, cy, cz));
    if (extra) m.multiply(extra);
    geo.applyMatrix4(m);
    parts.push(geo);
    if (band) {
      geo.computeBoundingBox();
      const b = box3.copy(geo.boundingBox!);
      bands.push({ x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, r: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 + 0.2, y0: b.min.y - 0.2, y1: b.max.y + 0.2 });
    }
  };
  const { s, reach } = plan;

  if (plan.style === 'trestle') {
    // sections of about 3 m, a hand's width apart, wall to wall
    const k = Math.max(2, Math.round((reach * 2) / 3.1));
    const len = (reach * 2) / k;
    for (let q = 0; q < k; q++) {
      const lat = -reach + len * (q + 0.5);
      const boardL = len - 0.16;
      put(box(boardL, 0.3, 0.035, WHITE, STRIPES, boardL / STRIPE_M), s, lat, 0, 1.02, 0.05);
      put(box(boardL, 0.2, 0.035, WHITE, STRIPES, boardL / STRIPE_M), s, lat, 0, 0.52, 0.05, undefined, false);
      // an A-frame at either end of the section
      for (const e of [-1, 1]) {
        const ex = e * (boardL / 2 - 0.12);
        for (const legZ of [-1, 1]) {
          const leg = box(0.05, 1.22, 0.05, WHITE);
          put(leg, s, lat, ex, 0.58, legZ * 0.17, new THREE.Matrix4().makeRotationX(-legZ * 0.3), false);
        }
        put(box(0.4, 0.05, 0.7, RUBBER), s, lat, ex, 0.025, 0, undefined, false);
      }
      // a lamp on every other section's left post
      if (q % 2 === 0) put(box(0.16, 0.2, 0.1, LAMP), s, lat, -(boardL / 2 - 0.12), 1.26, 0.04, undefined, false);
    }
  } else {
    // two swing gates, hinged on posts by the walls, meeting on a rest post in the middle
    for (const e of [-1, 1]) {
      const postLat = e * (reach - 0.6);
      put(box(0.24, 1.25, 0.24, STEEL), s, postLat, 0, 0.625, 0);
      put(box(0.5, 0.12, 0.5, CONCRETE), s, postLat, 0, 0.06, 0, undefined, false);
      // the counterweight behind the hinge
      put(box(0.4, 0.32, 0.3, RUBBER), s, postLat, e * 0.3, 1.05, 0, undefined, false);
      // the boom, in pieces no longer than the stripe band holds, so it is striped all the way out
      const boomL = reach - 0.85, pieces = Math.ceil(boomL / STRIPE_M), pieceL = boomL / pieces;
      for (let q = 0; q < pieces; q++) {
        put(box(pieceL, 0.13, 0.13, WHITE, STRIPES, pieceL / STRIPE_M), s, postLat, -e * (0.12 + pieceL * (q + 0.5)), 1.02, 0, undefined, false);
      }
      put(box(0.16, 0.2, 0.1, LAMP), s, postLat, 0, 1.36, 0.05, undefined, false);
      // a red "closed" disc on each boom
      const disc = new THREE.CircleGeometry(0.32, 20);
      mapUV(disc, RED);
      put(disc, s, e * reach * 0.5, 0, 1.02, 0.075, undefined, false);
    }
    put(box(0.12, 1.0, 0.12, STEEL), s, 0, 0, 0.5, -0.12);
    put(box(0.36, 0.08, 0.36, CONCRETE), s, 0, 0, 0.04, -0.12, undefined, false);
  }

  // the sign, on two posts behind the middle of the barrier
  const signW = 2.6, signH = 1.3, signBottom = 1.5;
  for (const e of [-1, 1]) put(box(0.08, signBottom + signH - 0.1, 0.08, STEEL), s, e * 0.95, 0, (signBottom + signH - 0.1) / 2, -0.25, undefined, false);
  const panel = box(signW, signH, 0.05, SIGNBACK, SIGN, 1, SIGNBACK);
  put(panel, s, 0, 0, signBottom + signH / 2, -0.2);

  // the cones: orange with a white band, on a black foot
  for (const c of plan.cones) {
    const foot = box(0.42, 0.04, 0.42, RUBBER);
    const geo = mergeGeometries([
      foot.translate(0, 0.02, 0),
      cylinder(0.14, 0.19, 0.3, ORANGE).translate(0, 0.19, 0),
      cylinder(0.095, 0.14, 0.2, WHITE).translate(0, 0.44, 0),
      cylinder(0.035, 0.095, 0.22, ORANGE).translate(0, 0.65, 0),
    ])!;
    put(geo, c.s, c.lat, 0, 0, 0, undefined, false);
  }

  // the end of the asphalt: its raw edge, dark like the road and just under its surface, down to the ground
  const end = track.sAt(track.n - 1);
  const hwEnd = track.halfW[track.n - 1] + track.shoulder;
  const lip = box(hwEnd * 2, 0.5, 0.1, ASPHALT);
  put(lip, end - 0.05, 0, 0, -0.3, 0, undefined, false);

  // what lies past the barrier
  for (const x of plan.extras) {
    if (x === 'blocks') {
      // a row of concrete blocks along the asphalt's end
      const n = Math.max(3, Math.round((hwEnd * 2) / 2.2));
      for (let q = 0; q < n; q++) {
        const lat = -hwEnd + 0.9 + ((hwEnd - 0.9) * 2 * q) / (n - 1);
        put(box(1.7, 0.85, 0.7, CONCRETE), end - 0.6, lat, 0, 0.425, 0, new THREE.Matrix4().makeRotationY((q % 3 - 1) * 0.04));
      }
    } else if (x === 'logs') {
      // a stack of logs on the level ground past the end of the asphalt, lying across the road
      const rows = [[-1.4, -0.7, 0, 0.7, 1.4], [-1.05, -0.35, 0.35, 1.05], [-0.7, 0, 0.7]];
      rows.forEach((row, ri) => row.forEach((z, k) => {
        const r = 0.33 - ((k + ri) % 3) * 0.03;
        // the cut ends show pale wood
        const log = cylinder(r, r, 5.2 - ((k * 7 + ri) % 4) * 0.35, BARK, 9, LOGEND);
        log.rotateZ(Math.PI / 2);
        put(log, end + 3.2, -hwEnd * 0.35, 0, 0.33 + ri * 0.57, z, undefined, ri === 0);
      }));
    } else {
      // a heap of grit (the pass) or tipped earth (the forest) by the closure, on the asphalt past it:
      // a cone whose middle bulges out a little unevenly, its foot just into the road
      const heap = (r: number, h: number, phase: number) => {
        const g = new THREE.ConeGeometry(r, h, 11, 2, true);
        const hp = g.getAttribute('position');
        for (let v = 0; v < hp.count; v++) {
          if (Math.abs(hp.getY(v)) > 0.1) continue;
          const k = 1.22 + 0.09 * Math.sin(Math.atan2(hp.getZ(v), hp.getX(v)) * 3 + phase);
          hp.setXYZ(v, hp.getX(v) * k, hp.getY(v) + 0.06 * h, hp.getZ(v) * k);
        }
        g.computeVertexNormals();
        mapUV(g, plan.style === 'gate' ? GRAVEL : EARTH);
        return g;
      };
      if (plan.style === 'gate') put(heap(2.2, 1.05, 1), s + 5.2, -reach * 0.45, 0, 0.47, 0);
      else {
        // a taller main heap and a smaller lump tipped beside it
        put(heap(1.6, 1.5, 1), s + 5.2, reach * 0.4, 0, 0.7, 0);
        put(heap(1.0, 0.85, 2.6), s + 6.4, reach * 0.4 - 2.0, 0, 0.39, 0);
      }
    }
  }

  const geo = mergeGeometries(parts)!;
  parts.forEach((g) => g.dispose());
  geo.computeBoundingSphere();
  const map = canvasTexture(ATLAS, ATLAS, (g) => drawAtlas(g, false));
  const emissiveMap = canvasTexture(ATLAS, ATLAS, (g) => drawAtlas(g, true));
  const material = new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap, emissiveIntensity: 1, roughness: 0.62, metalness: 0.05 });
  nightGlow(material);
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'road-end';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return {
    mesh, bands, material, textures: [map, emissiveMap],
    redraw() {
      for (const [t, em] of [[map, false], [emissiveMap, true]] as const) {
        const g = (t.image as HTMLCanvasElement).getContext('2d')!;
        drawSign(g, SIGN, em ? 0.7 : 0);
        t.needsUpdate = true;
      }
    },
  };
}
