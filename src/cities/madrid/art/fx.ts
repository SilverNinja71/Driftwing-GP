// Madrid's effects (CITY.md 10.6), one draw each: every fountain's jets merged into one mesh whose
// vertex shader sets each jet's height (frozen on Low), drawn over just the fountains within the
// scenery distance, and the night billboards: one instanced
// quad per lamp head, bollard cap, aviation beacon and the Puente's globes, hidden by day. Both
// are visual only: they are in no prop or check list, so nothing can hit them. Spray, flares,
// confetti and the light dome are Tier 2.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Atmosphere } from '../../../render/tod';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { FixedProp } from '../../types';
import { LM, PROMENADE, PUENTE, UNDERPASS } from '../places';
import { BASINS, furnitureFixed } from '../furniture';
import { BASIN_BOWL, BASIN_WATER } from './props';

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------- jets

/** One jet: a nozzle, how high it plays, and its arc (reach 0: straight up). */
export interface Jet {
  site: 'curtain' | 'beach' | 'diosa' | 'jinetes' | 'glorieta' | 'columna' | 'paseo';
  x: number; y: number; z: number;
  /** height h0 + amp sin(freq t + phase) (m) */
  h0: number; amp: number; freq: number; phase: number;
  /** horizontal direction of an arc and how far it lands (m); 0 reach for a vertical jet */
  dx: number; dz: number; reach: number;
  /** tube radius at the nozzle (m) */
  r: number;
  /** night colour lit from the nozzle (sRGB) and its strength */
  glow: string; power: number;
}

/** sides round a jet's tube and rings along it (4 segments: 48 triangles) */
export const JET_SIDES = 6;
export const JET_RINGS = 5;
export const JET_TRIS = JET_SIDES * (JET_RINGS - 1) * 2;

const TEAL = '#2fd6c8', AMBER = '#ffb347', GOLD = '#ffd59e';

/** Every fountain's jets (CITY.md 10.6): about 155, the Glorieta's and the Columna's from Medium up. */
export function jetList(height: (x: number, z: number) => number, low: boolean): Jet[] {
  const out: Jet[] = [];
  const v = (site: Jet['site'], x: number, y: number, z: number, h0: number, amp: number, freq: number, phase: number, r: number, glow: string, power: number): Jet =>
    ({ site, x, y, z, h0, amp, freq, phase, dx: 0, dz: 0, reach: 0, r, glow, power });
  // the curtain beside the promenade: a wave running south with the cars, 11 + 3 sin(0.35 i - 2.2 t)
  const c = PROMENADE.curtain;
  for (let i = 0; i < c.n; i++) {
    const z = c.z0 + ((c.z1 - c.z0) * i) / (c.n - 1);
    out.push(v('curtain', c.x, height(c.x, z), z, 11, 3, -2.2, 0.35 * i, 0.13, i % 2 ? AMBER : TEAL, 2));
  }
  // the beach: three fields of 7 (along z) by 4 (across) nozzles, 1.5-3 m, pulsing in rows
  const b = PROMENADE.beach, fx = (b.x0 + b.x1) / 2 + 12;
  const fields = [b.z0 + 80, (b.z0 + b.z1) / 2, b.z1 - 80];
  fields.forEach((fz, f) => {
    for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) {
      const x = fx + (k - 1.5) * 2.6, z = fz + (i - 3) * 2.6;
      // a wave down the field, a breathing pulse, a chase round it
      const phase = f === 0 ? -0.9 * i : f === 1 ? 0.15 * k : -0.55 * (k % 2 ? 6 - i : i) - 3.9 * k;
      out.push(v('beach', x, height(x, z), z, 2.25, 0.75, f === 1 ? 1.4 : 2.4, phase, 0.09, TEAL, 2));
    }
  });
  // the Fuente de la Diosa: 8 arcs from the rim towards the goddess, and a 4 m plume behind her
  const d = LM.diosa;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const j = v('diosa', d.x + Math.cos(a) * 17.2, d.y, d.z + Math.sin(a) * 17.2, 3, 0.15, 1.1, k, 0.11, GOLD, 1.2);
    j.dx = -Math.cos(a); j.dz = -Math.sin(a); j.reach = 8;
    out.push(j);
  }
  out.push(v('diosa', d.x - 9, d.y, d.z, 4, 0.25, 0.9, 0, 0.22, GOLD, 1.2));
  // the Plaza de los Jinetes: 6 low jets down its pool, in front of the riders (west)
  const p = LM.jinetes;
  for (let k = 0; k < 6; k++) out.push(v('jinetes', p.x - 24, p.y, p.z + (k - 2.5) * 6, 1.5, 0.1, 1.3, k * 0.8, 0.1, GOLD, 0.9));
  if (!low) {
    // the Glorieta del Globo: 12 low jets in the r 14 basin, arcing in towards the plinth
    const g = LM.globo;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const j = v('glorieta', g.x + Math.cos(a) * 12.5, g.y, g.z + Math.sin(a) * 12.5, 1.5, 0.1, 1.2, k * 0.5, 0.08, TEAL, 2);
      j.dx = -Math.cos(a); j.dz = -Math.sin(a); j.reach = 2.6;
      out.push(j);
    }
    // the Plaza de la Columna: four small fountains round the column on the lid
    // the track smooths the road under the lid, so civic.ts lays the plaza 0.3 m over plazaY: start the jets on it
    const y = UNDERPASS.lid.plazaY + 0.3;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) out.push(v('columna', LM.columna.x + sx * 10, y, LM.columna.z + sz * 30, 2.4, 0.2, 1.0, sx + sz, 0.12, GOLD, 0.9));
    // the boulevard's two fountains on the tower plazas: a plume from the bowl and six arcs from the
    // kerb falling short of the pedestal (the basins are fixed props, drawn by art/props.ts)
    BASINS.forEach(([bx, bz], f) => {
      const g = height(bx, bz) - 0.12;
      out.push(v('paseo', bx, g + BASIN_BOWL - 0.1, bz, 2.6, 0.25, 0.8, f * 1.7, 0.1, GOLD, 1));
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + f * 0.5;
        const j = v('paseo', bx + Math.cos(a) * 3.7, g + BASIN_WATER + 0.2, bz + Math.sin(a) * 3.7, 1.3, 0.12, 1.2, k * 0.9 + f, 0.07, GOLD, 1);
        j.dx = -Math.cos(a); j.dz = -Math.sin(a); j.reach = 2.1;
        out.push(j);
      }
    });
  }
  return out;
}

/** The jets' merged geometry: per vertex the unit tube (cos a, t, sin a) and its jet's numbers. */
export function jetGeometry(jets: Jet[]): THREE.BufferGeometry {
  const perJet = JET_RINGS * (JET_SIDES + 1);
  const n = jets.length * perJet;
  const pos = new Float32Array(n * 3);
  const a0 = new Float32Array(n * 4), a1 = new Float32Array(n * 4), a2 = new Float32Array(n * 4), a3 = new Float32Array(n * 4);
  const idx = new Uint16Array(jets.length * JET_TRIS * 3);
  const col = new THREE.Color();
  let vi = 0, ii = 0;
  for (const j of jets) {
    col.set(j.glow).multiplyScalar(j.power);
    const base = vi;
    for (let r = 0; r < JET_RINGS; r++) {
      const t = r / (JET_RINGS - 1);
      for (let s = 0; s <= JET_SIDES; s++) {
        const a = (s / JET_SIDES) * Math.PI * 2;
        pos.set([Math.cos(a), t, Math.sin(a)], vi * 3);
        a0.set([j.x, j.y, j.z, j.reach], vi * 4);
        a1.set([j.h0, j.amp, j.freq, j.phase], vi * 4);
        a2.set([j.dx, j.dz, j.r, s / JET_SIDES], vi * 4);
        a3.set([col.r, col.g, col.b, j.reach > 0 ? 1 : 0], vi * 4);
        vi++;
      }
    }
    for (let r = 0; r < JET_RINGS - 1; r++) for (let s = 0; s < JET_SIDES; s++) {
      const p = base + r * (JET_SIDES + 1) + s, q = p + JET_SIDES + 1;
      idx.set([p, q, p + 1, p + 1, q, q + 1], ii);
      ii += 6;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aJet0', new THREE.BufferAttribute(a0, 4));
  g.setAttribute('aJet1', new THREE.BufferAttribute(a1, 4));
  g.setAttribute('aJet2', new THREE.BufferAttribute(a2, 4));
  g.setAttribute('aGlow', new THREE.BufferAttribute(a3, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  // the shader raises the tubes: bound the nozzles and the tallest jet
  const box = new THREE.Box3();
  for (const j of jets) {
    box.expandByPoint(new THREE.Vector3(j.x - 10, j.y, j.z - 10));
    box.expandByPoint(new THREE.Vector3(j.x + 10, j.y + j.h0 + j.amp + 1, j.z + 10));
  }
  g.boundingBox = box;
  g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  return g;
}

const jetVert = /* glsl */ `
attribute vec4 aJet0, aJet1, aJet2, aGlow;
uniform float uTime;
varying float vT;
varying float vAlong;
varying float vSide;
varying vec3 vGlow;
varying float vFog;
uniform float uFogD;
void main() {
  float t = position.y;
  float h = max(0.3, aJet1.x + aJet1.y * sin(aJet1.z * uTime + aJet1.w));
  float reach = aJet0.w;
  vec2 dir = length(aJet2.xy) > 0.0 ? normalize(aJet2.xy) : vec2(1.0, 0.0);
  float arc = aGlow.w;
  // the jet's centre line: straight up, or a parabola landing 'reach' away
  float y = mix(h * t, 4.0 * h * t * (1.0 - t), arc);
  float dy = mix(h, 4.0 * h * (1.0 - 2.0 * t), arc);
  vec3 c = aJet0.xyz + vec3(dir.x * reach * t, y, dir.y * reach * t);
  vec3 T = normalize(vec3(dir.x * reach, dy, dir.y * reach));
  vec3 S = normalize(vec3(-dir.y, 0.0, dir.x));
  vec3 N = normalize(cross(S, T));
  // a vertical jet widens as it breaks up; an arc thins towards its landing
  float r = aJet2.z * mix(0.7 + 0.5 * t + 1.2 * t * t * t, 1.0 - 0.35 * t, arc);
  vec3 p = c + (S * position.x + N * position.z) * r;
  vT = t;
  vAlong = t * (h + reach);
  vSide = aJet2.w;
  vGlow = aGlow.rgb;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float dist = -mv.z;
  vFog = 1.0 - exp(-uFogD * uFogD * dist * dist);
  gl_Position = projectionMatrix * mv;
}`;

const jetFrag = /* glsl */ `
uniform float uTime, uAmb, uLights, uScroll;
uniform vec3 uWater, uFogC;
varying float vT;
varying float vAlong;
varying float vSide;
varying vec3 vGlow;
varying float vFog;
void main() {
  // falling water: streaks scrolling down the tube
  float y = vAlong * 1.3 + uTime * uScroll;
  float streak = 0.72 + 0.28 * sin(vSide * 37.7 + sin(y * 2.1) * 1.7 + y * 0.6) * sin(y * 3.3 + vSide * 18.8);
  float a = 0.55 * streak * (1.0 - 0.75 * smoothstep(0.45, 1.0, vT));
  vec3 col = uWater * uAmb + vGlow * uLights * (1.15 - 0.75 * vT);
  col = mix(col, uFogC, vFog);
  a *= 1.0 - 0.6 * vFog;
  // premultiplied, with 30 % of it added (bright water reads against bright sky)
  gl_FragColor = vec4(col * a, a * 0.7);
}`;

/** The jets' sites in the order jetList gives them (consecutive runs), each with its bounds and its
 *  range of indices in the merged geometry. */
export function jetRuns(jets: Jet[]) {
  const runs: { site: Jet['site']; box: THREE.Box3; start: number; count: number }[] = [];
  const p = new THREE.Vector3();
  jets.forEach((j, i) => {
    let r = runs[runs.length - 1];
    if (!r || r.site !== j.site) runs.push((r = { site: j.site, box: new THREE.Box3(), start: i * JET_TRIS * 3, count: 0 }));
    r.count += JET_TRIS * 3;
    r.box.expandByPoint(p.set(j.x - j.reach, j.y, j.z - j.reach)).expandByPoint(p.set(j.x + j.reach, j.y + j.h0 + j.amp, j.z + j.reach));
  });
  return runs;
}

/** A fountain's jets draw within this share of the scenery distance (650 m on Medium): beyond it
 *  the 0.1-0.2 m tubes are under a pixel wide. */
export const JET_SHOW = 1;

function jetsExtra(track: Track, low: boolean, sceneryDistance: number): CityExtra {
  const land = track.def.land;
  const jets = jetList((x, z) => land.height(x, z), low);
  const geo = jetGeometry(jets);
  const runs = jetRuns(jets);
  const show = JET_SHOW * sceneryDistance;
  const cam = new THREE.Vector3();
  const mat = new THREE.ShaderMaterial({
    vertexShader: jetVert, fragmentShader: jetFrag,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: {
      uTime: { value: 1.7 }, uAmb: { value: 1 }, uLights: { value: 0 }, uScroll: { value: low ? 0 : 1.6 },
      uWater: { value: new THREE.Color('#eaf6ff') }, uFogC: { value: new THREE.Color() }, uFogD: { value: 0 },
    },
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'madrid-jets';
  mesh.renderOrder = 2;
  const u = mat.uniforms;
  return {
    object: mesh,
    update(time: number, atm: Atmosphere, camera: THREE.Camera) {
      // one draw over the runs from the first to the last fountain in sight distance
      cam.setFromMatrixPosition(camera.matrixWorld);
      let a = Infinity, b = -Infinity;
      for (const r of runs) {
        if (r.box.distanceToPoint(cam) > show) continue;
        a = Math.min(a, r.start);
        b = Math.max(b, r.start + r.count);
      }
      mesh.visible = b > a;
      if (b > a) geo.setDrawRange(a, b - a);
      // Low freezes the jets: static heights, no scroll
      if (!low) u.uTime.value = time;
      // unlit water follows the daylight; the nozzles light it at night
      u.uAmb.value = 0.1 + 0.9 * smooth(-0.1, 0.25, atm.sunDir.y) * (1 - 0.35 * atm.cloudCover);
      u.uLights.value = atm.lights;
      u.uFogC.value.copy(atm.fogColor);
      u.uFogD.value = atm.fogDensity;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

// ---------------------------------------------------------------- night billboards

/** One glow: where, its half size (m), its colour (sRGB) and emissive strength, and whether it
 *  flashes (the aviation lights: 0.67 Hz, 30 % on). */
export interface Glow { x: number; y: number; z: number; size: number; colour: string; power: number; flash: boolean }

/** The lamp kinds' heads above their base, by kind (CITY.md 8.2): the Farol Villa's three lanterns
 *  round its post, the Báculo's head on its 0.6 m bracket (towards the post's front: +z turned by
 *  rot), the Baliza's cap. */
export const LAMP_HEADS: Record<string, { y: number; out: number; n: number; size: number; colour: string; power: number }> = {
  'lamp-villa': { y: 5.2, out: 0.55, n: 3, size: 0.9, colour: '#ffd9a0', power: 4 },
  'lamp-baculo': { y: 8.8, out: 0.6, n: 1, size: 1.1, colour: '#ffd9a0', power: 4 },
  'lamp-baliza': { y: 0.95, out: 0, n: 1, size: 0.45, colour: '#f2f4ff', power: 2.2 },
};

/** Every night glow for a route: the lamps P4's furniture places, the towers' aviation lights (a
 *  steady one at half height on those over 150 m) and the Puente's 18 globes. */
export function glowList(lamps: FixedProp[], height: (x: number, z: number) => number): Glow[] {
  const out: Glow[] = [];
  for (const f of lamps) {
    const k = LAMP_HEADS[f.kind];
    if (!k) continue;
    const s = f.scale ?? 1, y = (f.y ?? height(f.x, f.z)) + k.y * s;
    for (let i = 0; i < k.n; i++) {
      const a = f.rot + (i * Math.PI * 2) / k.n;
      out.push({ x: f.x + Math.sin(a) * k.out * s, y, z: f.z + Math.cos(a) * k.out * s, size: k.size * s, colour: k.colour, power: k.power, flash: false });
    }
  }
  for (const t of [LM.lumbre, LM.abanico, LM.celosia, LM.gnomon, LM.gemelasW, LM.gemelasE, LM.torrePlaza, LM.arcos]) {
    out.push({ x: t.x, y: t.y + t.h + 0.6, z: t.z, size: 3.2, colour: '#ff2a1a', power: 6, flash: true });
    if (t.h > 150) out.push({ x: t.x + t.w * 0.5 + 0.3, y: t.y + t.h * 0.5, z: t.z, size: 2.2, colour: '#ff2a1a', power: 3, flash: false });
  }
  const ends = [PUENTE.x0, ...PUENTE.piers.slice(0, 4), ...PUENTE.landPosts, ...PUENTE.piers.slice(4), PUENTE.x1].sort((a, b) => b - a);
  for (let i = 0; i < ends.length - 1; i++) for (const side of [-1, 1]) {
    out.push({ x: (ends[i] + ends[i + 1]) / 2, y: PUENTE.deckY + 2.6, z: PUENTE.z + side * (PUENTE.deckW / 2 - 0.3), size: 1.1, colour: '#e6ecff', power: 3, flash: false });
  }
  return out;
}

const glowVert = /* glsl */ `
attribute vec4 aAt;
attribute vec4 aCol;
uniform float uTime, uFogD;
varying vec2 vQ;
varying vec3 vCol;
void main() {
  vQ = position.xy;
  vec4 mv = viewMatrix * vec4(aAt.xyz, 1.0);
  // keep a far light at least a couple of pixels big
  float size = max(aAt.w, -mv.z * 0.0035);
  mv.xy += position.xy * size;
  float flash = aCol.w > 0.5 ? (fract(uTime * 0.67) < 0.3 ? 1.0 : 0.04) : 1.0;
  float dist = -mv.z;
  vCol = aCol.rgb * flash * exp(-uFogD * uFogD * dist * dist * 0.6);
  gl_Position = projectionMatrix * mv;
}`;

const glowFrag = /* glsl */ `
uniform float uLights;
varying vec2 vQ;
varying vec3 vCol;
void main() {
  float r2 = dot(vQ, vQ);
  if (r2 > 1.0) discard;
  float g = exp(-r2 * 5.0) * 0.85 + exp(-r2 * 40.0) * 0.6;
  gl_FragColor = vec4(vCol * g * uLights, 1.0);
}`;

function glowsExtra(track: Track): CityExtra {
  const land = track.def.land;
  const glows = glowList(furnitureFixed(track), (x, z) => land.height(x, z));
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const at = new Float32Array(glows.length * 4), cl = new Float32Array(glows.length * 4);
  const c = new THREE.Color();
  glows.forEach((g, i) => {
    at.set([g.x, g.y, g.z, g.size], i * 4);
    c.set(g.colour).multiplyScalar(g.power);
    cl.set([c.r, c.g, c.b, g.flash ? 1 : 0], i * 4);
  });
  geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(cl, 4));
  geo.instanceCount = glows.length;
  const mat = new THREE.ShaderMaterial({
    vertexShader: glowVert, fragmentShader: glowFrag,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: { value: 0 }, uLights: { value: 0 }, uFogD: { value: 0 } },
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'madrid-night-glows';
  mesh.frustumCulled = false; // the instances span the city; one cheap call
  mesh.renderOrder = 3;
  mesh.visible = false;
  const u = mat.uniforms;
  return {
    object: mesh,
    update(time: number, atm: Atmosphere) {
      // hidden by day
      mesh.visible = glows.length > 0 && atm.lights > 0.02;
      u.uTime.value = time;
      u.uLights.value = atm.lights;
      u.uFogD.value = atm.fogDensity;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

/** The effects for a route: the jets and the night billboards (one draw each). */
export function fx(track: Track, ctx: ExtrasContext): CityExtra[] {
  const low = ctx.preset.name === 'low';
  return [jetsExtra(track, low, ctx.preset.sceneryDistance), glowsExtra(track)];
}
