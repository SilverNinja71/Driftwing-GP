// The gameplay dress (CITY.md §12.2-12.4, D18, D23, D28, D35): the ranch gates, the kicker dress
// (M1-M4, M6) and the corner markers merged into one mesh per route, and the crowd figures as one
// instanced draw that bobs idly in the vertex shader (still on Low). 2 draws in all, plus the dress's
// shadow where shadows are on. Every position comes from fixed/gameplay.ts.
// Tier 1b adds the section gang's handcar beside R0 (M1): its own small extra, 1 draw within 900 m,
// moved by one matrix a frame and pumped by one uniform; it is set off the rails for the Mail
// (mailState(), art/rail.ts).
//
// The dress has its own small material (vertex colours, plus a per-vertex glow that lights the
// lanterns at night and keeps the gate board's cyan pictogram lit by day): the atlas has no cyan
// cell, and one material keeps it one draw. The ranch gate's board carries no letters (D35).

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { box, cyl, rod, sag, extrude, fbm3, V } from './geo';
import {
  GATE, HANDCAR, LANTERN_ARM, LANTERN_Y, HandcarDriver, dress, figures, gatePosts, gateSpots, handcarHome, pieceBase,
  type Dress, type Preset,
} from '../fixed/gameplay';
import { railAt, type RailPoint } from '../fixed/rail';
import { mailState } from './rail';

// ---------------------------------------------------------------- colours (LANDMARKS 11, 12)

const COL = {
  log: '#8f6d4b', // peeled log
  logDark: '#6e5039',
  board: '#3e3128',
  pictogram: '#33e1ff', // the game's gate cyan: a swept wing, no letters (D35)
  iron: '#2b2826',
  glass: '#ffa64d',
  tie: '#5a4433',
  tieFresh: '#6b5039',
  plank: '#9a7650',
  slick: '#c98a5e', // the slickrock ledges: warm sandstone (was R11's cream, which read as concrete in the low sun's shade)
  slickPale: '#d9a878',
  talus: '#d4ad80',
  stone: '#a8735a', // the culvert's dry stone: the Bends walls' red sandstone (fix2; R16's grey-tan read as concrete)
  dark: '#2a221c',
  wash: '#d9c59b',
  fence: '#8c8170', // weathered grey board
  marker: '#ece6d6',
  reflector: '#c8321f',
  rope: '#b49a72', // R21
};

/** Figures' coats and dresses: cream, oxblood, sage, ochre and faded blue (§12.4). */
const CLOTHES = ['#e6d8b8', '#76291f', '#7f8c69', '#c59a45', '#5d7590', '#d8c8a4', '#8d3a28', '#6b7a5c', '#a88a5a', '#4e6378'];

// ---------------------------------------------------------------- one merged, vertex-coloured mesh

const tmpC = new THREE.Color();

/** Parts in world space, each with a colour and an optional glow (rgb, plus how much shows by day). */
class Parts {
  geos: THREE.BufferGeometry[] = [];
  /** when set, every part added also carries aPump (the handcar's moving parts, §12.3 M1) */
  pump: number | null = null;
  add(g: THREE.BufferGeometry | THREE.BufferGeometry[], colour: string, m?: THREE.Matrix4, glow?: { c: string; day: number }) {
    for (const one of Array.isArray(g) ? g : [g]) {
      let geo = one.index ? one.toNonIndexed() : one;
      if (geo !== one) one.dispose();
      for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
      if (!geo.getAttribute('normal')) geo.computeVertexNormals();
      if (m) geo.applyMatrix4(m);
      const n = geo.getAttribute('position').count;
      tmpC.set(colour);
      const col = new Float32Array(n * 3), gl = new Float32Array(n * 4);
      const g4 = glow ? new THREE.Color(glow.c) : null;
      for (let k = 0; k < n; k++) {
        col[k * 3] = tmpC.r; col[k * 3 + 1] = tmpC.g; col[k * 3 + 2] = tmpC.b;
        if (g4) { gl[k * 4] = g4.r; gl[k * 4 + 1] = g4.g; gl[k * 4 + 2] = g4.b; gl[k * 4 + 3] = glow!.day; }
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('aGlow', new THREE.BufferAttribute(gl, 4));
      if (this.pump !== null) geo.setAttribute('aPump', new THREE.BufferAttribute(new Float32Array(n).fill(this.pump), 1));
      this.geos.push(geo);
    }
    return this;
  }
  bake(): THREE.BufferGeometry {
    const out = this.geos.length ? mergeGeometries(this.geos, false) : new THREE.BufferGeometry();
    for (const g of this.geos) g.dispose();
    this.geos = [];
    return out;
  }
}

const place = (x: number, y: number, z: number, yaw: number) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(1, 1, 1));

/** A log along x (centred at x0..x1, height y, depth z). */
const logX = (x0: number, x1: number, y: number, z: number, r: number, seg = 7) =>
  cyl(r, r, x1 - x0, seg, 0, 0, 0, true).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, y, z);

/** A lantern: iron frame, glowing glass and a cap, its glass centred at (x, y, z) (local). */
function lantern(p: Parts, m: THREE.Matrix4, x: number, y: number, z: number, s = 1) {
  p.add([box(0.22 * s, 0.05, 0.22 * s, x, y - 0.17 * s, z), cyl(0.02, 0.16 * s, 0.14 * s, 4, x, y + 0.2 * s, z)], COL.iron, m);
  p.add(box(0.17 * s, 0.28 * s, 0.17 * s, x, y, z), COL.glass, m, { c: COL.glass, day: 0.12 });
}

// ---------------------------------------------------------------- the ranch gate (§12.2)

const WING: [number, number][] = [[-1.55, -0.3], [-1.2, -0.3], [0, 0.04], [1.2, -0.3], [1.55, -0.3], [0.12, 0.36], [-0.12, 0.36]];

function ranchGate(p: Parts, track: Track, g: ReturnType<typeof gateSpots>[number]) {
  const m = place(g.x, g.y, g.z, g.rot);
  const H = g.half;
  // the posts, sunk to the ground under each
  gatePosts(g).forEach(([x, z], k) => {
    const lx = k === 0 ? H : -H;
    const foot = Math.min(0, track.terrainHeight(x, z) - g.y) - 0.6;
    p.add(cyl(GATE.post * 0.92, GATE.post, GATE.postH - foot, 8, lx, (GATE.postH + foot) / 2, 0), COL.log, m);
    p.add(cyl(GATE.post * 0.75, GATE.post * 0.92, 0.12, 8, lx, GATE.postH + 0.06, 0), COL.logDark, m);
    // knee braces from the post up to the lintel
    const inX = lx - Math.sign(lx) * 1.7;
    p.add(rod(V(lx - Math.sign(lx) * 0.2, 6.9, 0), V(inX, GATE.lintel + 0.05, 0), 0.13, 5), COL.log, m);
    // the lantern on the post's road side
    const lan = lx - Math.sign(lx) * 0.48;
    p.add(beam3(V(lx - Math.sign(lx) * 0.25, GATE.lantern + 0.45, 0), V(lan, GATE.lantern + 0.45, 0)), COL.iron, m);
    lantern(p, m, lan, GATE.lantern, 0, 1.15);
  });
  // the lintel, its king post and two braces
  const ly = GATE.lintel + 0.3;
  p.add(logX(-H - 0.55, H + 0.55, ly, 0, 0.3, 8), COL.log, m);
  p.add(cyl(0.2, 0.22, GATE.king - ly, 6, 0, (GATE.king + ly) / 2, 0), COL.log, m);
  for (const sx of [-1, 1]) p.add(rod(V(0, GATE.king - 0.35, 0), V(sx * (H - 2.6), ly + 0.25, 0), 0.16, 6), COL.log, m);
  // the iron horseshoe on the king post's face, opening upward
  p.add(new THREE.TorusGeometry(0.3, 0.055, 4, 10, Math.PI * 1.5).rotateZ(-1.25 * Math.PI).translate(0, ly + 1.0, 0.24), COL.iron, m);
  // the board on chains: dark timber, a cyan swept-wing pictogram on each face, no letters (D35)
  const by = GATE.board + GATE.boardH / 2;
  p.add(box(GATE.boardW, GATE.boardH, 0.1, 0, by, 0), COL.board, m);
  p.add(box(GATE.boardW + 0.12, 0.08, 0.14, 0, GATE.board + GATE.boardH - 0.04, 0), COL.logDark, m);
  for (const face of [1, -1]) {
    p.add(extrude(WING, 0.02).scale(1, 1.1, 1).rotateY(face > 0 ? 0 : Math.PI).translate(0, by, face * 0.06), COL.pictogram, m, { c: COL.pictogram, day: 0.55 });
  }
  for (const sx of [-1, 1]) p.add(rod(V(sx * 1.7, GATE.board + GATE.boardH, 0), V(sx * 1.7, GATE.lintel + 0.02, 0), 0.03, 4), COL.iron, m);
}

/** A square bar from a to b. */
const beam3 = (a: THREE.Vector3, b: THREE.Vector3, w = 0.06) => {
  const len = a.distanceTo(b), g = new THREE.BoxGeometry(w, len, w);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()));
  const c = a.clone().add(b).multiplyScalar(0.5);
  return g.translate(c.x, c.y, c.z);
};

// ---------------------------------------------------------------- the kicker and corner dress (§12.3)

/** A lumpy rock: a box or an icosahedron pushed about by noise (deterministic). */
function rock(g: THREE.BufferGeometry, amp: number, seed: number) {
  const pos = g.getAttribute('position');
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k);
    const n = fbm3(x * 0.6 + seed, y * 0.6, z * 0.6 - seed);
    pos.setXYZ(k, x * (1 + n * amp), y * (1 + n * amp * 0.6), z * (1 + n * amp));
  }
  g.computeVertexNormals();
  return g;
}

function dressPiece(p: Parts, track: Track, d: Dress, k: number) {
  const out = -d.side; // the piece's local +x is the road's left: outward is -side
  const ground = track.terrainHeight(d.x, d.z);
  const m = place(d.x, ground, d.z, d.yaw);
  switch (d.kind) {
    case 'lantern-post': {
      // M6: a post with an arm over the verge and a kerosene lantern
      p.add(box(0.16, 3.4, 0.16, 0, 1.2, 0), COL.logDark, m);
      p.add(box(LANTERN_ARM + 0.2, 0.09, 0.09, -out * (LANTERN_ARM / 2), 2.82, 0), COL.logDark, m);
      p.add(rod(V(-out * LANTERN_ARM, 2.8, 0), V(-out * LANTERN_ARM, LANTERN_Y + 0.25, 0), 0.015, 3), COL.iron, m);
      lantern(p, m, -out * LANTERN_ARM, LANTERN_Y, 0);
      break;
    }
    case 'lamp': {
      // the Brightwick No. 2: a 4.2 m post, its glass at 3.9 m
      p.add(box(0.18, 4.6, 0.18, 0, 1.9, 0), COL.logDark, m);
      lantern(p, m, 0, 3.9, 0, 1.6);
      break;
    }
    case 'marker': {
      p.add(box(0.15, 1.6, 0.15, 0, 0.4, 0), COL.marker, m);
      p.add(box(0.17, 0.14, 0.17, 0, 1.0, 0), COL.reflector, m, { c: '#ff4a2a', day: 0 });
      break;
    }
    case 'tie-stack': {
      // M1: fresh ties stacked crosswise, a top course and two planks laid over, loose ties at the foot
      p.add(box(2.6, d.h - 0.18, 2 * d.hz, 0, (d.h - 0.18) / 2 - 0.05, 0), COL.tie, m);
      for (let t = 0; t < 7; t++) p.add(box(2.6, 0.18, 0.24, 0, d.h - 0.09, -d.hz + 0.25 + t * ((2 * d.hz - 0.5) / 6), 0.02 * (t % 3 - 1)), COL.tieFresh, m);
      for (const sx of [-0.6, 0.6]) p.add(box(0.3, 0.05, 2 * d.hz + 0.4, sx, d.h + 0.03, 0, 0.04 * sx), COL.plank, m);
      p.add(box(2.6, 0.18, 0.24, out * 2.4, 0.09, 1.1, 1.2), COL.tieFresh, m);
      p.add(box(2.6, 0.18, 0.24, out * 2.0, 0.09, -1.5, 1.45), COL.tie, m);
      break;
    }
    case 'slab': {
      // M2: a slickrock ledge, its flat top (where the crowd stands) at pieceBase + h, its sides battered
      // out and down past the lowest ground under it, so it sits in the slope instead of standing on it
      // like a cast block (fix1)
      const top = pieceBase(track, d) - ground + d.h;
      let low = Infinity;
      for (const a of [-1.3, 0, 1.3]) for (const b of [-1.2, 0, 1.2]) {
        const lx = a * d.hx, lz = b * d.hz; // local, then into the world through the piece's yaw
        const wx = d.x + lx * Math.cos(d.yaw) + lz * Math.sin(d.yaw), wz = d.z - lx * Math.sin(d.yaw) + lz * Math.cos(d.yaw);
        low = Math.min(low, track.terrainHeight(wx, wz) - ground);
      }
      const foot = low - 0.8, H = top - foot;
      // an elliptical ledge with a ragged outline: 14 sides, battered from 1.15x at the foot to 0.85x at
      // the flat top where the crowd stands
      const g = new THREE.CylinderGeometry(1, 1, 1, 14, 3, false).translate(0, 0.5, 0);
      const pos = g.getAttribute('position');
      for (let q = 0; q < pos.count; q++) {
        const x = pos.getX(q), y = pos.getY(q), z = pos.getZ(q);
        const a = Math.atan2(z, x);
        const rag = 1 + 0.16 * fbm3(Math.cos(a) * 1.7 + k * 3.7, Math.sin(a) * 1.7, y * 1.3);
        const spread = (1.15 - 0.3 * y) * rag;
        const yy = foot + y * H + (y > 0 && y < 0.99 ? 0.3 * fbm3(Math.cos(a) * 2, y * 4 + Math.sin(a) * 2, k) : 0);
        pos.setXYZ(q, x * spread * d.hx, yy, z * spread * d.hz);
      }
      g.computeVertexNormals();
      p.add(g, COL.slick, m);
      break;
    }
    case 'talus': {
      const g = rock(new THREE.IcosahedronGeometry(d.hx, 0).scale(1, 0.75, 1.15), 0.3, k * 5.1);
      p.add(g.translate(0, pieceBase(track, d) - ground + d.h * 0.4, 0), k % 2 ? COL.talus : COL.slickPale, m);
      break;
    }
    case 'headwall': {
      // M3: a dry-stone headwall along the road, the culvert's dark mouth facing out, two wing walls
      const base = pieceBase(track, d) - ground;
      p.add(rock(new THREE.BoxGeometry(2 * d.hx, d.h + 1, 2 * d.hz, 1, 2, 4), 0.04, k), COL.stone, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, base + (d.h - 1) / 2, 0)));
      p.add(box(0.1, 1.3, 1.7, out * (d.hx + 0.01), base + 0.55, 0), COL.dark, m);
      p.add(box(0.3, 0.25, 2.3, out * (d.hx + 0.05), base + 1.3, 0), COL.stone, m);
      for (const sz of [-1, 1]) {
        const wing = box(0.5, d.h * 0.7, 2.6, 0, 0, 0, sz * out * 0.5).translate(out * (d.hx + 1.0), base + d.h * 0.3, sz * (d.hz + 0.6));
        p.add(wing, COL.stone, m);
      }
      break;
    }
    case 'wash': {
      // M3: the dry wash bed running out from the culvert, laid over the ground
      const ux = Math.cos(d.yaw), uz = -Math.sin(d.yaw); // local +x in the world
      const vx = Math.sin(d.yaw), vz = Math.cos(d.yaw);
      const pos: number[] = [];
      const nA = Math.ceil((2 * d.hx) / 1.5);
      const pt = (a: number, b: number) => {
        const x = d.x + ux * a + vx * b, z = d.z + uz * a + vz * b;
        return [x, track.terrainHeight(x, z) + 0.1, z];
      };
      for (let a = 0; a < nA; a++) {
        const a0 = -d.hx + (2 * d.hx * a) / nA, a1 = -d.hx + (2 * d.hx * (a + 1)) / nA;
        const w0 = d.hz * (1 + 0.25 * Math.sin(a0 * 0.7 + k)), w1 = d.hz * (1 + 0.25 * Math.sin(a1 * 0.7 + k));
        const p00 = pt(a0, -w0), p01 = pt(a0, w0), p10 = pt(a1, -w1), p11 = pt(a1, w1);
        pos.push(...p00, ...p01, ...p10, ...p10, ...p01, ...p11);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals(); // (a0, -w), (a0, w), (a1, -w) winds counter-clockwise from above
      p.add(g, COL.wash);
      break;
    }
    case 'chute': {
      // M4: a slatted loading chute, two fences 1 m apart from the pens towards the kicker
      const a = V(d.x, 0, d.z), b = V(d.x2!, 0, d.z2!);
      const len = a.distanceTo(b), yaw = Math.atan2(b.x - a.x, b.z - a.z);
      const mm = place((a.x + b.x) / 2, track.terrainHeight((a.x + b.x) / 2, (a.z + b.z) / 2), (a.z + b.z) / 2, yaw);
      for (const sx of [-0.55, 0.55]) {
        for (let r = 0; r < 4; r++) p.add(box(0.05, 0.16, len, sx, 0.35 + r * 0.36, 0), COL.fence, mm);
        const posts = Math.max(2, Math.round(len / 2.4) + 1);
        for (let q = 0; q < posts; q++) {
          const zz = -len / 2 + (len * q) / (posts - 1);
          const gy = track.terrainHeight(a.x + ((b.x - a.x) * q) / (posts - 1), a.z + ((b.z - a.z) * q) / (posts - 1)) - mm.elements[13];
          p.add(box(0.14, d.h + 0.5 - gy, 0.14, sx, gy + (d.h + 0.5 - gy) / 2 - 0.5 + 0.0, zz), COL.logDark, mm);
        }
      }
      break;
    }
    case 'pen-gate': {
      // M4: a pen gate in the pens' rail, swung half open
      for (const sx of [-1, 1]) p.add(box(0.16, d.h + 0.5, 0.16, sx * d.hx, (d.h + 0.5) / 2 - 0.4, 0), COL.logDark, m);
      const gm = m.clone().multiply(place(-d.hx, 0, 0, 0.6)).multiply(place(d.hx, 0, 0, 0));
      for (let r = 0; r < 4; r++) p.add(box(2 * d.hx - 0.3, 0.14, 0.06, 0, 0.3 + r * 0.36, 0), COL.fence, gm);
      p.add(rod(V(-d.hx + 0.2, 0.3, 0), V(d.hx - 0.2, 1.4, 0), 0.05, 4), COL.fence, gm);
      break;
    }
    case 'rope': {
      // the gully box's rope line: posts 1.1 m every 3 m, the rope sagging between
      const a = V(d.x, 0, d.z), b = V(d.x2!, 0, d.z2!);
      const n = Math.round(a.distanceTo(b) / 3);
      let prev: THREE.Vector3 | null = null;
      for (let q = 0; q <= n; q++) {
        const x = a.x + ((b.x - a.x) * q) / n, z = a.z + ((b.z - a.z) * q) / n, y = track.terrainHeight(x, z);
        p.add(box(0.1, 1.4, 0.1, x, y + 0.4, z), COL.logDark);
        const top = V(x, y + 1.05, z);
        if (prev) p.add(sag(prev, top, 0.18, 0.025, 3), COL.rope);
        prev = top;
      }
      break;
    }
  }
}

// ---------------------------------------------------------------- the dress material

function dressMaterial(uLights: THREE.IUniform<number>) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.FrontSide });
  mat.name = 'ww.gp-dress';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uLights = uLights;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aGlow;\nvarying vec4 vWwGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWwGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLights;\nvarying vec4 vWwGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vWwGlow.rgb * (vWwGlow.a + uLights * 2.2);');
  };
  mat.customProgramCacheKey = () => 'ww.gp-dress';
  return mat;
}

/** The dress's merged geometry for a route (exported for the selftest: no WebGL needed). */
export function dressGeometry(track: Track): THREE.BufferGeometry {
  const p = new Parts();
  for (const g of gateSpots(track)) ranchGate(p, track, g);
  dress(track).forEach((d, k) => dressPiece(p, track, d, k));
  return p.bake();
}

// ---------------------------------------------------------------- the handcar (§12.3 M1, Tier 1b)

/** The pump's pivot over the rail top (m), and the beam's half length to the handle bars. */
export const PUMP_PIVOT = 1.55;
const PUMP_HALF = 1.0;

/** The handcar in its own frame: +x along the line, y up from the rail top, z across. Two men pump a
 *  walking beam on an A-frame; aPump tags what moves: 1 the beam and its handles (turned about the
 *  pivot), 2 and 3 the upper bodies of the men at the +x and -x ends (they bob with their handle). */
export function handcarGeometry(): THREE.BufferGeometry {
  const p = new Parts();
  p.pump = 0;
  // four iron wheels on two axles, the frame's sills, the deck and the gear case
  for (const x of [-0.72, 0.72]) {
    for (const z of [-0.55, 0.55]) p.add(cyl(0.3, 0.3, 0.08, 10, 0, 0, 0, true).rotateX(Math.PI / 2).translate(x, 0.3, z), COL.iron);
    p.add(cyl(0.04, 0.04, 1.25, 4, 0, 0, 0, true).rotateX(Math.PI / 2).translate(x, 0.3, 0), COL.iron);
  }
  for (const z of [-0.66, 0.66]) p.add(box(2.3, 0.16, 0.12, 0, 0.42, z), COL.logDark);
  p.add(box(2.5, 0.06, 1.5, 0, 0.53, 0), COL.plank);
  p.add(box(0.36, 0.3, 0.42, 0, 0.36, 0), COL.iron);
  // the A-frame: two legs either side of the beam, a cap and the bearing
  for (const z of [-0.2, 0.2]) {
    p.add(rod(V(-0.45, 0.56, z), V(0, PUMP_PIVOT - 0.05, z * 0.6), 0.05, 4), COL.log);
    p.add(rod(V(0.45, 0.56, z), V(0, PUMP_PIVOT - 0.05, z * 0.6), 0.05, 4), COL.log);
  }
  p.add(box(0.16, 0.12, 0.34, 0, PUMP_PIVOT - 0.06, 0), COL.iron);
  p.add(rod(V(0, 0.5, 0), V(0, PUMP_PIVOT - 0.1, 0), 0.025, 4), COL.iron); // the connecting rod
  // the walking beam and its two handle bars
  p.pump = 1;
  p.add(box(2 * PUMP_HALF + 0.1, 0.09, 0.09, 0, PUMP_PIVOT, 0), COL.logDark);
  for (const x of [-PUMP_HALF, PUMP_HALF]) p.add(cyl(0.035, 0.035, 1.3, 5, 0, 0, 0, true).rotateX(Math.PI / 2).translate(x, PUMP_PIVOT, 0), COL.log);
  // the two men at the ends, each facing the beam (no guns, holsters or badges: §12.4)
  [1, -1].forEach((e, k) => {
    const x = e * (PUMP_HALF + 0.38), coat = k ? CLOTHES[1] : CLOTHES[4];
    p.pump = 0;
    p.add([cyl(0.09, 0.1, 0.5, 5, 0, 0, 0, true).translate(x, 0.8, -0.12), cyl(0.09, 0.1, 0.5, 5, 0, 0, 0, true).translate(x, 0.8, 0.12)], '#4a3f35');
    p.pump = k ? 3 : 2;
    p.add(cyl(0.17, 0.22, 0.62, 6, 0, 0, 0, true).translate(x, 1.35, 0), coat);
    // arms reaching forward to the handle bar
    for (const z of [-0.2, 0.2]) p.add(rod(V(x, 1.55, z * 1.1), V(e * PUMP_HALF, PUMP_PIVOT + 0.02, z * 1.6), 0.05, 4), coat);
    p.add(new THREE.IcosahedronGeometry(0.12, 0).translate(x, 1.8, 0), '#9a6446');
    p.add(new THREE.CircleGeometry(0.28, 8).rotateX(-Math.PI / 2).translate(x, 1.9, 0), '#3a2c20');
    p.add(new THREE.CylinderGeometry(0.1, 0.12, 0.15, 6, 1, true).translate(x, 1.97, 0), '#3a2c20');
  });
  p.pump = null;
  return p.bake();
}

function handcarMaterial(uPump: THREE.IUniform<number>) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  mat.name = 'ww.gp-handcar';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uPump = uPump;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPump;\nuniform float uPump;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  if (aPump > 0.5 && aPump < 1.5) {
    // the beam turns about its pivot, across the line (local z)
    float c = cos(uPump), s = sin(uPump);
    vec2 q = transformed.xy - vec2(0.0, ${PUMP_PIVOT.toFixed(2)});
    transformed.xy = vec2(c * q.x - s * q.y, s * q.x + c * q.y) + vec2(0.0, ${PUMP_PIVOT.toFixed(2)});
  } else if (aPump > 1.5) {
    // a man's upper body follows his end of the beam: down as it goes down, bending at the waist
    float e = aPump < 2.5 ? 1.0 : -1.0;
    float k = clamp((transformed.y - 1.05) / 0.9, 0.0, 1.0);
    transformed.y += e * sin(uPump) * ${PUMP_HALF.toFixed(2)} * k * 0.8;
    transformed.x -= e * abs(sin(uPump)) * 0.25 * k;
  }`);
  };
  mat.customProgramCacheKey = () => 'ww.gp-handcar';
  return mat;
}

/** The handcar extra: one mesh, moved by one matrix a frame, pumped by one uniform. */
function handcar(track: Track, ctx: ExtrasContext): CityExtra | null {
  const home = handcarHome(track);
  if (!home) return null;
  const uPump: THREE.IUniform<number> = { value: 0 };
  const mat = handcarMaterial(uPump);
  const geo = handcarGeometry();
  geo.computeBoundingSphere();
  geo.boundingSphere!.radius += 0.6; // the beam's swing and the men's bob
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'wildwest-handcar';
  mesh.matrixAutoUpdate = false;
  mesh.castShadow = ctx.shadows;
  mesh.receiveShadow = true;
  const driver = new HandcarDriver(home.m);
  const rp: RailPoint = { x: 0, y: 0, z: 0, dx: 0, dz: 0, seg: 0 };
  const X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(), eye = new THREE.Vector3();
  const place = () => {
    railAt(driver.m, rp);
    const o = driver.off, lat = home.toward * HANDCAR.side * (o * o * (3 - 2 * o));
    // the line's left normal is (dz, -dx); lifted over the rail and down onto the shoulder
    const x = rp.x + rp.dz * lat, z = rp.z - rp.dx * lat;
    const y = rp.y - HANDCAR.drop * o + 0.45 * Math.sin(Math.PI * o);
    X.set(rp.dx, 0, rp.dz);
    Z.crossVectors(X, Y);
    mesh.matrix.makeBasis(X, Y, Z).setPosition(x, y, z);
    mesh.matrixWorldNeedsUpdate = true;
    uPump.value = driver.angle();
  };
  place();
  return {
    object: mesh,
    update(time: number, _atm: Atmosphere, camera: THREE.Camera) {
      eye.setFromMatrixPosition(camera.matrixWorld);
      const st = mailState();
      driver.update(time, st.active, st.pos);
      place();
      mesh.visible = (eye.x - rp.x) ** 2 + (eye.z - rp.z) ** 2 < 900 * 900;
    },
    setShadows(on: boolean) { mesh.castShadow = on; },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

// ---------------------------------------------------------------- the crowd figures (§12.4)

/** One figure, about 60 triangles: body, head, a wide-brimmed hat (the material is two-sided, so the
 *  brim is one disc). aPart: 0 body, 1 head, 2 hat. */
export function figureGeometry(): THREE.BufferGeometry {
  const parts: [THREE.BufferGeometry, number][] = [
    [new THREE.CylinderGeometry(0.16, 0.25, 1.15, 6, 1, true).translate(0, 0.575, 0), 0],
    [new THREE.CircleGeometry(0.16, 6).rotateX(-Math.PI / 2).translate(0, 1.15, 0), 0],
    [new THREE.IcosahedronGeometry(0.12, 0).translate(0, 1.3, 0.01), 1],
    [new THREE.CircleGeometry(0.29, 8).rotateX(-Math.PI / 2).translate(0, 1.4, 0), 2],
    [new THREE.CylinderGeometry(0.1, 0.125, 0.15, 6, 1, true).translate(0, 1.47, 0), 2],
    [new THREE.CircleGeometry(0.1, 6).rotateX(-Math.PI / 2).translate(0, 1.545, 0), 2],
  ];
  const geos = parts.map(([g, part]) => {
    const n = g.index ? g.toNonIndexed() : g;
    if (n !== g) g.dispose();
    n.deleteAttribute('uv');
    n.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n.getAttribute('position').count).fill(part), 1));
    return n;
  });
  const out = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  return out;
}

function crowdMaterial(uTime: THREE.IUniform<number>, uBob: THREE.IUniform<number>) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  mat.name = 'ww.gp-crowd';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.uniforms.uBob = uBob;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPart;\nattribute vec3 aBody;\nattribute vec4 aInfo;\nuniform float uTime;\nuniform float uBob;')
      .replace('#include <color_vertex>', `#include <color_vertex>
  vec3 wwSkin = mix(vec3(0.62, 0.38, 0.25), vec3(0.25, 0.14, 0.09), aInfo.y);
  vec3 wwHat = mix(vec3(0.06, 0.045, 0.03), vec3(0.5, 0.4, 0.26), aInfo.x);
  vColor.rgb = aPart < 0.5 ? aBody : (aPart < 1.5 ? wwSkin : wwHat);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  float wwT = uTime * (1.2 + fract(aInfo.z * 7.0) * 0.9) + aInfo.z * 6.2832;
  transformed.x += uBob * sin(wwT) * 0.03 * transformed.y;
  transformed.y += uBob * step(0.5, aPart) * (0.5 + 0.5 * sin(wwT * 2.0)) * 0.035;`);
  };
  mat.customProgramCacheKey = () => 'ww.gp-crowd';
  return mat;
}

/** The crowd as one InstancedMesh (exported for the selftest). */
export function crowdMesh(track: Track, preset: Preset, mat: THREE.Material): THREE.InstancedMesh {
  const fs = figures(track, preset);
  const geo = figureGeometry();
  const body = new Float32Array(fs.length * 3), info = new Float32Array(fs.length * 4);
  const im = new THREE.InstancedMesh(geo, mat, fs.length);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), sc = V(1, 1, 1), at = V(0, 0, 0);
  fs.forEach((f, k) => {
    const s = 0.93 + f.seed * 0.14;
    sc.set(s, s * (0.96 + ((f.seed * 7.7) % 1) * 0.08), s);
    mtx.compose(at.set(f.x, f.y, f.z), q.setFromAxisAngle(up, f.yaw), sc);
    im.setMatrixAt(k, mtx);
    tmpC.set(CLOTHES[Math.floor(f.seed * 997) % CLOTHES.length]);
    body.set([tmpC.r, tmpC.g, tmpC.b], k * 3);
    info.set([(f.seed * 13.3) % 1, (f.seed * 29.1) % 1, (f.seed * 3.7) % 1, f.group], k * 4);
  });
  geo.setAttribute('aBody', new THREE.InstancedBufferAttribute(body, 3));
  geo.setAttribute('aInfo', new THREE.InstancedBufferAttribute(info, 4));
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  im.name = 'wildwest-crowd';
  im.castShadow = false;
  im.receiveShadow = true;
  return im;
}

// ---------------------------------------------------------------- the extra

export function extras(track: Track, ctx: ExtrasContext): CityExtra[] {
  const preset = ctx.preset.name as Preset;
  const uLights: THREE.IUniform<number> = { value: 0 };
  const uTime: THREE.IUniform<number> = { value: 0 };
  const uBob: THREE.IUniform<number> = { value: preset === 'low' ? 0 : 1 };
  const group = new THREE.Group();
  group.name = 'wildwest-gameplay-dress';

  const dmat = dressMaterial(uLights);
  const dmesh = new THREE.Mesh(dressGeometry(track), dmat);
  dmesh.name = 'wildwest-gp-dress';
  dmesh.castShadow = ctx.shadows;
  dmesh.receiveShadow = true;
  dmesh.geometry.computeBoundingSphere();
  group.add(dmesh);

  const cmat = crowdMaterial(uTime, uBob);
  const crowd = crowdMesh(track, preset, cmat);
  if (crowd.count > 0) group.add(crowd);

  const out: CityExtra[] = [{
    object: group,
    update(time: number, atm: Atmosphere) {
      uLights.value = atm.lights;
      uTime.value = time;
    },
    setShadows(on: boolean) { dmesh.castShadow = on; },
    dispose() {
      dmesh.geometry.dispose();
      crowd.geometry.dispose();
      crowd.dispose();
      dmat.dispose();
      cmat.dispose();
    },
  }];
  const car = handcar(track, ctx);
  if (car) out.push(car);
  return out;
}
