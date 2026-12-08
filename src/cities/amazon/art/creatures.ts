// The river's creatures (CITY.md 9.3; LANDMARKS 15): caimans basking on the sandbars below the
// bridges, Lily Lagoon's giant pads and their flowers, and three macaw flocks. Five draws at most:
// the caimans' bodies, their eyeshine (night only), the pads, and the birds.
//
// The caimans are drawn to read at a glance from a bridge deck 5 m up and 15–20 m away: a long flat
// dark body on pale sand, a ridged tail, raised eye bumps, the head lifted in the basking gape that
// shows the pale mouth and a row of teeth. On Medium and up the head slowly opens and closes and the
// tail sweeps (in the vertex shader); Low keeps them still. At night their eyes shine red-orange.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { worldUniforms } from '../../../world/terrainMesh';
import { tubeGeo } from './core';
import { caimans, lilyPads, FLOCKS, hashN, type Caiman } from '../riverside';

const CAIMAN = { back: '#2f3326', flank: '#4a4f34', band: '#23261c', belly: '#9a8f62', mouth: '#d9b48c', teeth: '#f2ead8', eye: '#c8b040' };
export const EYESHINE = '#e05a20', GLINT = '#ffb040';
const LILY = { top: '#4f7a2a', vein: '#6a9a3a', rim: '#7a2a2a', flower: '#f6efe6', pink: '#e89ab0', heart: '#f2c230' };
const MACAW = { red: '#d8302a', yellow: '#f2c230', blue: '#2a5ad0', blue2: '#2a6ad8', yellow2: '#f0c030', beak: '#e8e0d0' };

/** Triangles with a colour each and any number of float attributes per vertex. */
class Tris {
  pos: number[] = []; col: number[] = []; attrs: Record<string, number[]> = {};
  private c = new THREE.Color();
  constructor(readonly sizes: Record<string, number>) { for (const k in sizes) this.attrs[k] = []; }
  /** Every triangle of `g` (consumed), its colour by its centre and face normal, its attributes by vertex. */
  add(g: THREE.BufferGeometry, colour: string | ((x: number, y: number, z: number, ny: number, nx: number) => string), attr: (x: number, y: number, z: number) => Record<string, number[]>) {
    const ng = g.index ? g.toNonIndexed() : g;
    const p = ng.getAttribute('position');
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    for (let t = 0; t + 2 < p.count; t += 3) {
      a.fromBufferAttribute(p, t); b.fromBufferAttribute(p, t + 1); c.fromBufferAttribute(p, t + 2);
      n.subVectors(b, a).cross(c.clone().sub(a)).normalize();
      const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3, cz = (a.z + b.z + c.z) / 3;
      this.c.set(typeof colour === 'string' ? colour : colour(cx, cy, cz, n.y, n.x));
      for (const v of [a, b, c]) {
        this.pos.push(v.x, v.y, v.z);
        this.col.push(this.c.r, this.c.g, this.c.b);
        const at = attr(v.x, v.y, v.z);
        for (const k in this.sizes) this.attrs[k].push(...at[k]);
      }
    }
    if (ng !== g) ng.dispose();
    g.dispose();
  }
  get triangles() { return this.pos.length / 9; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    for (const k in this.sizes) g.setAttribute(k, new THREE.Float32BufferAttribute(this.attrs[k], this.sizes[k]));
    g.computeVertexNormals();
    return g;
  }
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------------------------------------
// Caimans

/** The head's hinge (local z, y) and how a vertex follows the head and the tail. */
const HINGE = { z: 1.05, y: 0.2 };
const headW = (z: number) => smooth(0.95, 1.2, z);
const tailW = (z: number) => smooth(-0.3, -1.9, z);
const caimanAttr = (_x: number, _y: number, z: number) => ({ aHead: [headW(z)], aTail: [tailW(z)] });

/** A basking caiman, 3.4 m, +z forward, lying on y 0. `lod` 0 has the ridge, the teeth and the
 *  eye bumps; 1 is the body, the jaw and the legs. */
export function caimanGeometry(lod: 0 | 1) {
  const T = new Tris({ aHead: 1, aTail: 1 });
  const prof = [[-1.9, 0.04], [-1.4, 0.09], [-0.9, 0.16], [-0.4, 0.24], [0.1, 0.3], [0.6, 0.3], [0.95, 0.22], [1.15, 0.16], [1.45, 0.1], [1.75, 0.07]];
  const pts: THREE.Vector3[] = [], rad: number[] = [];
  for (const [z, r] of lod === 0 ? prof : prof.filter((_, i) => i % 2 === 0 || i === prof.length - 1)) { pts.push(V(0, 0.18 + r * 0.5, z)); rad.push(r); }
  const body = tubeGeo(pts, rad, lod === 0 ? 7 : 5, true);
  const p = body.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) * 1.55); if (p.getY(i) < 0.12) p.setY(i, 0.12); }
  T.add(body, (x, y, z, ny, nx) => {
    if (z > 1.1 && ny < -0.2) return CAIMAN.mouth; // the head's underside: the open mouth
    if (ny < -0.2) return CAIMAN.belly;
    // dark crossbands down the back and tail, an olive flank
    const band = Math.sin(z * 9.0) > 0.55;
    if (Math.abs(nx) > 0.65 && y < 0.3) return band ? CAIMAN.band : CAIMAN.flank;
    return band && z < 0.9 ? CAIMAN.band : CAIMAN.back;
  }, caimanAttr);
  // the lower jaw on the ground, its top the pale mouth
  T.add(new THREE.BoxGeometry(0.4, 0.07, 0.66).translate(0, 0.155, 1.43), (_x, _y, _z, ny) => (ny > 0.5 ? CAIMAN.mouth : CAIMAN.belly), () => ({ aHead: [0], aTail: [0] }));
  // splayed legs and feet
  for (const s of [-1, 1]) for (const z of [-0.25, 0.75]) {
    const g = new THREE.BoxGeometry(0.14, 0.14, 0.5).rotateY(s * (z > 0 ? 0.7 : -0.7)).translate(s * 0.5, 0.1, z);
    T.add(g, CAIMAN.flank, caimanAttr);
  }
  if (lod === 0) {
    // a double row of scutes along the tail: a saw edge each side of the spine
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) {
      const z0 = -0.35 - k * 0.17, z1 = z0 - 0.17, zr = (z0 + z1) / 2;
      const prf = (z: number) => { let r = 0.04; for (let i = 0; i < prof.length - 1; i++) if (z >= prof[i][0] && z <= prof[i + 1][0]) r = prof[i][1] + (prof[i + 1][1] - prof[i][1]) * ((z - prof[i][0]) / (prof[i + 1][0] - prof[i][0])); return r; };
      const top = (z: number) => 0.18 + prf(z) * 1.5;
      const x = s * 0.06;
      const tri = new THREE.BufferGeometry().setFromPoints([V(x, top(z0), z0), V(x, top(z1), z1), V(x + s * 0.02, top(zr) + 0.1 * (1 - k / 11), zr)]);
      const tri2 = new THREE.BufferGeometry().setFromPoints([V(x, top(z0), z0), V(x + s * 0.02, top(zr) + 0.1 * (1 - k / 11), zr), V(x, top(z1), z1)]);
      T.add(tri, CAIMAN.back, caimanAttr); T.add(tri2, CAIMAN.back, caimanAttr);
    }
    // raised eye bumps with yellow eyes, and the nostril knob
    for (const s of [-1, 1]) {
      T.add(new THREE.BoxGeometry(0.1, 0.1, 0.13).translate(s * 0.12, 0.37, 1.2), (_x, _y, _z, ny) => (ny > 0.5 ? CAIMAN.back : CAIMAN.eye), caimanAttr);
    }
    T.add(new THREE.BoxGeometry(0.12, 0.05, 0.08).translate(0, 0.26, 1.7), CAIMAN.back, caimanAttr);
    // teeth along both jaws' edges
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
      const z = 1.22 + k * 0.1, x = s * 0.17;
      T.add(new THREE.BufferGeometry().setFromPoints([V(x, 0.19, z), V(x, 0.19, z + 0.05), V(x, 0.26, z + 0.025)]), CAIMAN.teeth, () => ({ aHead: [0], aTail: [0] }));
      T.add(new THREE.BufferGeometry().setFromPoints([V(x, 0.19, z), V(x, 0.26, z + 0.025), V(x, 0.19, z + 0.05)]), CAIMAN.teeth, () => ({ aHead: [0], aTail: [0] }));
    }
  }
  return T;
}

/** The eyes that catch the light at night, at the eye bumps (and following the head). */
function eyeshineGeometry(glints: boolean) {
  const T = new Tris({ aHead: 1, aTail: 1 });
  for (const s of [-1, 1]) {
    T.add(new THREE.BoxGeometry(0.09, 0.07, 0.06).translate(s * 0.13, 0.38, 1.27), EYESHINE, () => ({ aHead: [1], aTail: [0] }));
    if (glints) T.add(new THREE.BoxGeometry(0.28, 0.2, 0.04).translate(s * 0.13, 0.4, 1.31), GLINT, () => ({ aHead: [1], aTail: [0] }));
  }
  return T.geometry();
}

/** The head's gape and the tail's sweep, on Medium and up (`aPhase` per instance). */
const CAIMAN_MOTION = `
#ifdef AMZ_ANIM
  {
    float ph = aPhase * 6.2831;
    // the head lifts and lowers over 20 s: a basking gape between 0.18 and 0.5 rad
    float gape = (0.34 + 0.16 * sin(uTime * 0.314 + ph)) * aHead;
    vec2 d = transformed.zy - vec2(${HINGE.z.toFixed(2)}, ${HINGE.y.toFixed(2)});
    transformed.zy = vec2(${HINGE.z.toFixed(2)}, ${HINGE.y.toFixed(2)}) + vec2(d.x * cos(gape) - d.y * sin(gape), d.x * sin(gape) + d.y * cos(gape));
    // the tail sweeps ±0.3 m every 9–14 s
    transformed.x += 0.3 * aTail * aTail * sin(uTime * (0.45 + 0.25 * aPhase) + ph);
  }
#else
  {
    float gape = 0.34 * aHead;
    vec2 d = transformed.zy - vec2(${HINGE.z.toFixed(2)}, ${HINGE.y.toFixed(2)});
    transformed.zy = vec2(${HINGE.z.toFixed(2)}, ${HINGE.y.toFixed(2)}) + vec2(d.x * cos(gape) - d.y * sin(gape), d.x * sin(gape) + d.y * cos(gape));
  }
#endif`;

function caimanMaterial<M extends THREE.Material>(mat: M, anim: boolean, key: string) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = worldUniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `${anim ? '#define AMZ_ANIM\n' : ''}#include <common>\nuniform float uTime;\nattribute float aHead;\nattribute float aTail;\nattribute float aPhase;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${CAIMAN_MOTION}`);
  };
  mat.customProgramCacheKey = () => key + (anim ? '-anim' : '');
  return mat;
}

function caimanMeshes(list: Caiman[], anim: boolean, lod: 0 | 1, shadows: boolean) {
  const n = list.length;
  const body = caimanGeometry(lod).geometry();
  const eyes = eyeshineGeometry(anim);
  const phase = new Float32Array(n);
  list.forEach((c, i) => { phase[i] = hashN(c.x, c.z); });
  body.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
  eyes.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
  const bodyMat = caimanMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }), anim, 'amz-caiman');
  bodyMat.name = 'amz-caiman';
  const eyeMat = caimanMaterial(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), anim, 'amz-eyeshine');
  eyeMat.name = 'amz-eyeshine';
  const bodies = new THREE.InstancedMesh(body, bodyMat, n);
  bodies.name = 'amz-caimans';
  const glow = new THREE.InstancedMesh(eyes, eyeMat, n);
  glow.name = 'amz-eyeshine';
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), s = new THREE.Vector3();
  list.forEach((c, i) => {
    q.setFromAxisAngle(up, c.rot);
    m.compose(at.set(c.x, c.y, c.z), q, s.set(c.scale, c.scale, c.scale));
    bodies.setMatrixAt(i, m);
    glow.setMatrixAt(i, m);
  });
  bodies.instanceMatrix.needsUpdate = true;
  glow.instanceMatrix.needsUpdate = true;
  bodies.computeBoundingSphere();
  glow.computeBoundingSphere();
  bodies.castShadow = shadows;
  bodies.receiveShadow = shadows;
  glow.visible = false;
  return { bodies, glow, bodyMat, eyeMat, geos: [body, eyes] };
}

// ---------------------------------------------------------------------------------------------
// Lily pads

/** One pad of radius 1 at the origin: a disc with one V-notch, an upturned maroon rim (21 triangles),
 *  and on flowering pads a 12-petal flower. */
function lilyGeometry(count: number, flowers: boolean) {
  const T = new Tris({ aPad: 4 });
  const pads = lilyPads(count);
  const seg = 8;
  for (const pd of pads) {
    const attr = () => ({ aPad: [pd.x, pd.z, pd.rot, 0] });
    const ang = (k: number) => pd.rot + (k / seg) * Math.PI * 2;
    const pt = (k: number, r: number, y: number) => V(pd.x + Math.cos(ang(k)) * r * pd.r, y, pd.z + Math.sin(ang(k)) * r * pd.r);
    for (let k = 1; k < seg; k++) {
      // the disc: a fan, every wedge but the notch, veins lighter toward the middle
      const g = new THREE.BufferGeometry().setFromPoints([V(pd.x, 0.1, pd.z), pt(k + 1, 1, 0.09), pt(k, 1, 0.09)]);
      T.add(g, k % 2 ? LILY.top : LILY.vein, attr);
      // the rim: a band rising outward
      const a = pt(k, 1, 0.09), b = pt(k + 1, 1, 0.09), c = pt(k, 1.06, 0.22), d = pt(k + 1, 1.06, 0.22);
      T.add(new THREE.BufferGeometry().setFromPoints([a, c, b]), LILY.rim, attr);
      T.add(new THREE.BufferGeometry().setFromPoints([b, c, d]), LILY.rim, attr);
    }
    if (flowers && pd.flower) {
      const fattr = () => ({ aPad: [pd.x, pd.z, pd.rot, 1] });
      const fx = pd.x + Math.cos(pd.rot + 2.5) * pd.r * 0.35, fz = pd.z + Math.sin(pd.rot + 2.5) * pd.r * 0.35;
      for (let k = 0; k < 12; k++) {
        const a = (k / 6) * Math.PI * 2 + (k >= 6 ? Math.PI / 6 : 0), r = k >= 6 ? 0.22 : 0.32, h = k >= 6 ? 0.42 : 0.3;
        const c = V(fx, 0.14, fz);
        const l = V(fx + Math.cos(a - 0.35) * 0.08, 0.16, fz + Math.sin(a - 0.35) * 0.08);
        const tip = V(fx + Math.cos(a) * r, h, fz + Math.sin(a) * r);
        T.add(new THREE.BufferGeometry().setFromPoints([c, tip, l]), LILY.flower, fattr);
      }
    }
  }
  return T;
}

// ---------------------------------------------------------------------------------------------
// Macaws

/** One bird, +z forward, 0.9 m long with 1.1 m wings: body, beak, tail streamer and two hinged
 *  wings (about 24 triangles). `aWing` is 0 on the body, ±0.5 at the hinge, ±1 at the tips. */
function birdTris(T: Tris, blue: boolean, attr: (w: number) => Record<string, number[]>) {
  const body = new THREE.OctahedronGeometry(1, 0).scale(0.11, 0.1, 0.42);
  T.add(body, (_x, _y, _z, ny) => (blue ? (ny < -0.2 ? MACAW.yellow2 : MACAW.blue2) : MACAW.red), () => attr(0));
  T.add(new THREE.ConeGeometry(0.06, 0.16, 3).rotateX(Math.PI / 2).translate(0, -0.01, 0.48), MACAW.beak, () => attr(0));
  const tail = new THREE.BufferGeometry().setFromPoints([V(-0.05, 0, -0.35), V(0.05, 0, -0.35), V(0, 0.02, -1.05), V(-0.05, 0, -0.35), V(0, 0.02, -1.05), V(0.05, 0, -0.35)]);
  T.add(tail, blue ? MACAW.blue2 : MACAW.red, () => attr(0));
  for (const s of [-1, 1]) {
    // inner panel (body to hinge) and outer panel (hinge to tip), both faces
    const r0 = 0.08, r1 = 0.6, r2 = 1.15;
    const inner = [V(s * r0, 0, 0.18), V(s * r1, 0, 0.12), V(s * r1, 0, -0.18), V(s * r0, 0, -0.16)];
    const outer = [V(s * r1, 0, 0.12), V(s * r2, 0, -0.05), V(s * r2, 0, -0.22), V(s * r1, 0, -0.18)];
    for (const [quad, w0, w1, col] of [[inner, 0, 0.5, blue ? MACAW.blue2 : MACAW.yellow], [outer, 0.5, 1, blue ? MACAW.blue2 : MACAW.blue]] as const) {
      const [a, b, c, d] = quad;
      const wOf = (v: THREE.Vector3) => (Math.abs(v.x) < (r0 + r1) / 2 ? w0 : Math.abs(v.x) < (r1 + r2) / 2 ? (w0 === 0 ? w1 : w0) : w1) * s;
      for (const tri of [[a, b, c], [a, c, d], [a, c, b], [a, d, c]]) {
        T.add(new THREE.BufferGeometry().setFromPoints(tri), col, (x) => attr(wOf(V(x, 0, 0))));
      }
    }
  }
}

function macawGeometry(flocks: typeof FLOCKS) {
  const T = new Tris({ aPath: 4, aPath2: 4, aOff: 3, aWing: 1 });
  for (const f of flocks) {
    const omega = (Math.PI * 2) / f.lap;
    const meanR = Math.sqrt((f.rx * f.rx + f.rz * f.rz) / 2);
    for (let b = 0; b < f.birds; b++) {
      const pair = Math.floor(b / 2), mate = b % 2;
      // pairs strung along the path, 7 m apart; mates 1.2 m side by side
      const phase = f.phase - (pair * 7) / meanR;
      const lat = (pair % 2 ? 3 : -3) + (mate ? 1.2 : 0);
      const up = (pair % 3) * 1.5 - 1.5 + (mate ? 0.3 : 0);
      const blue = f.blue;
      birdTris(T, blue, (w) => ({ aPath: [f.x, f.y, f.z, f.rot], aPath2: [f.rx, f.rz, omega, phase], aOff: [lat, up, hashN(b, f.x) * 6], aWing: [w] }));
    }
  }
  return T;
}

const MACAW_MOTION = `
  {
    float a = aPath2.w + aPath2.z * uTime;
    vec2 e = vec2(cos(a) * aPath2.x, sin(a) * aPath2.y);
    vec2 de = normalize(vec2(-sin(a) * aPath2.x, cos(a) * aPath2.y));
    float cr = cos(aPath.w), sr = sin(aPath.w);
    vec2 p = vec2(e.x * cr - e.y * sr, e.x * sr + e.y * cr);
    vec2 t = vec2(de.x * cr - de.y * sr, de.x * sr + de.y * cr);
    // flapping at 3.8 Hz, gliding 2 s in every 6
    float cyc = mod(uTime + aOff.z, 6.0);
    float flapK = 1.0 - smoothstep(3.6, 4.0, cyc) * (1.0 - smoothstep(5.6, 6.0, cyc));
    float flap = sin((uTime + aOff.z) * 23.9) * flapK;
    vec3 lp = position;
    lp.y += flap * 0.42 * aWing * aWing;
    lp.y -= 0.12 * abs(aWing) * (1.0 - flapK);
    vec3 side = vec3(t.y, 0.0, -t.x);
    transformed = vec3(p.x, aPath.y + aOff.y + 0.6 * sin(uTime * 0.7 + aOff.z), p.y) + side * aOff.x
      + vec3(lp.x * t.y + lp.z * t.x, lp.y, -lp.x * t.x + lp.z * t.y);
  }`;

// ---------------------------------------------------------------------------------------------

/** The caimans, the eyeshine, the lily pads and the macaws for a route. */
export function creatures(track: Track, ctx: ExtrasContext): CityExtra[] {
  const low = ctx.preset.name === 'low';
  const object = new THREE.Group();
  object.name = 'amz-creatures';
  const disposers: (() => void)[] = [];

  // caimans
  const list = caimans(track);
  const cm = caimanMeshes(list, !low, low ? 1 : 0, ctx.shadows && !low);
  object.add(cm.bodies, cm.glow);
  disposers.push(() => { cm.geos.forEach((g) => g.dispose()); cm.bodyMat.dispose(); cm.eyeMat.dispose(); cm.bodies.dispose(); cm.glow.dispose(); });

  // lily pads: one draw; Low half the pads and no flowers
  const lilyT = lilyGeometry(low ? 150 : 300, !low);
  const lilyGeo = lilyT.geometry();
  const lilyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, side: THREE.DoubleSide });
  lilyMat.name = 'amz-lilies';
  const uPink = { value: 0 }, uMoon = { value: 0 };
  lilyMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = worldUniforms.uTime;
    sh.uniforms.uPink = uPink;
    sh.uniforms.uMoon = uMoon;
    // at night the pads keep a faint moonlit sheen of their own colour, so they read on black water
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uMoon;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * uMoon;');
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uPink;\nattribute vec4 aPad;')
      .replace('#include <color_vertex>', `#include <color_vertex>\n  if (aPad.w > 0.5) vColor.rgb = mix(vColor.rgb, vec3(${new THREE.Color(LILY.pink).toArray().map((v) => v.toFixed(4)).join(', ')}), uPink);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  {
    // each pad turns a little about its middle and drifts 0.1 m
    float a = 0.12 * sin(uTime * 0.05 + aPad.z * 3.0);
    vec2 d = transformed.xz - aPad.xy;
    transformed.xz = aPad.xy + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a))
      + 0.1 * vec2(sin(uTime * 0.11 + aPad.z), cos(uTime * 0.09 + aPad.z * 1.7));
    transformed.y += 0.015 * sin(uTime * 0.8 + aPad.z * 5.0);
  }`);
  };
  lilyMat.customProgramCacheKey = () => 'amz-lilies';
  const lilies = new THREE.Mesh(lilyGeo, lilyMat);
  lilies.name = 'amz-lilies';
  lilies.receiveShadow = ctx.shadows;
  object.add(lilies);
  disposers.push(() => { lilyGeo.dispose(); lilyMat.dispose(); });

  // macaws: Low flies only the start's flock
  const birdT = macawGeometry(low ? FLOCKS.slice(0, 1) : FLOCKS);
  const birdGeo = birdT.geometry();
  const birdMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  birdMat.name = 'amz-macaws';
  birdMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = worldUniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute vec4 aPath;\nattribute vec4 aPath2;\nattribute vec3 aOff;\nattribute float aWing;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${MACAW_MOTION}`);
  };
  birdMat.customProgramCacheKey = () => 'amz-macaws';
  const birds = new THREE.Mesh(birdGeo, birdMat);
  birds.name = 'amz-macaws';
  birds.frustumCulled = false; // they fly in the shader
  object.add(birds);
  disposers.push(() => { birdGeo.dispose(); birdMat.dispose(); });

  return [{
    object,
    update(_time: number, atm: Atmosphere) {
      const night = atm.lights;
      cm.glow.visible = night > 0.05 && list.length > 0;
      cm.eyeMat.opacity = Math.min(1, night * 1.4);
      const h = atm.hour;
      uMoon.value = 0.22 * Math.min(1, night);
      uPink.value = h >= 18.9 || h < 5 ? Math.min(1, h >= 18.9 ? (h - 18.9) * 4 : 1) : 0;
    },
    setShadows(on) { cm.bodies.castShadow = on && !low; cm.bodies.receiveShadow = on; lilies.receiveShadow = on; },
    dispose() { for (const d of disposers) d(); object.clear(); },
  }];
}

/** Triangle counts per model (for the tests and DECISIONS). */
export function creatureTris() {
  return {
    caiman: [caimanGeometry(0).triangles, caimanGeometry(1).triangles],
    lilies: lilyGeometry(300, true).triangles,
    macaws: macawGeometry(FLOCKS).triangles,
  };
}
