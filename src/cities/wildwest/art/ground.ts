// The ground's extra pieces (CITY.md §11.1-11.3): the Sundown River's ribbon in the gorge, the far
// horizon ring with its alpenglow, and the cliff skirts that keep the mesas red.
//
// - River (`wildwest-river`, sprint only, built after the first frame): a ribbon along GORGE.pts at
//   y 78, as wide as the water there plus 2 m under each bank, drawn by the engine's Water as Japan's
//   pond is. 1 draw.
// - Horizon ring (`wildwest-ring`): a strip through HORIZON_RIDGE's 45 points (7-8.5 km), from 60 m
//   to each ridge point, drawn like render/backdrop.ts at the far plane after the sky, never in the
//   env map. Rock #8a4a34 at the foot to #c86a44 at the crest, lit on the face the race sees, hazed
//   0.85 at the foot and 0.6 at the crest, and blushing #ff7a4a on the sun's side when the sun is
//   within a few degrees of the horizon. 1 draw.
// - Cliff skirts (`wildwest-skirts`): each mesa's rim outline (mesaHeight's superellipse and noise),
//   a wall just outside the cliff's foot from the cap down into the talus, painted with the strata by
//   world height at full strength, so the mesas read red even without E1. Cut where the route's road
//   or the railway runs through a mesa. 1 draw (+1 shadow).

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { Water } from '../../../render/water';
import { Simplex } from '../../../core/rng';
import { sunSideGLSL } from '../../../render/shaderChunks';
import { corridorDistance } from '../../../world/sceneryLayout';
import { GORGE, MESAS, HORIZON_RIDGE, naturalHeight, railDist, type Mesa } from '../terrain';
import { WATERS } from '../land';
import { deferBuild } from './defer';
import { presetIndex } from './zone';

// ---------------------------------------------------------------- the river (§11.1)

const RIVER_LEVEL = 78;
const RIVER_STEP = 10;

/** The river's outline in the xz plane at y 0: a ribbon along the gorge's centre line, out to where
 *  the land rises past the water on each side, plus 2 m under the banks. */
export function riverGeometry(): THREE.BufferGeometry {
  const P = GORGE.pts;
  const pos: number[] = [], idx: number[] = [];
  const edge = (x: number, z: number, nx: number, nz: number) => {
    let d = 0;
    while (d < 90 && naturalHeight(x + nx * d, z + nz * d) < RIVER_LEVEL) d += 0.5;
    return d + 2;
  };
  let rows = 0;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i];
    const len = Math.hypot(bx - ax, bz - az), steps = Math.max(1, Math.round(len / RIVER_STEP));
    const tx = (bx - ax) / len, tz = (bz - az) / len, rx = -tz, rz = tx;
    for (let k = i === 1 ? 0 : 1; k <= steps; k++) {
      const x = ax + ((bx - ax) * k) / steps, z = az + ((bz - az) * k) / steps;
      const l = edge(x, z, -rx, -rz), r = edge(x, z, rx, rz);
      pos.push(x - rx * l, 0, z - rz * l, x + rx * r, 0, z + rz * r);
      if (rows > 0) {
        const a = (rows - 1) * 2, b = rows * 2;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
      rows++;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  // every triangle faces up
  const p = g.getAttribute('position'), I = g.index!;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let k = 0; k < I.count; k += 3) {
    a.fromBufferAttribute(p, I.getX(k)); b.fromBufferAttribute(p, I.getX(k + 1)); c.fromBufferAttribute(p, I.getX(k + 2));
    if (b.sub(a).cross(c.sub(a)).y < 0) { const t = I.getX(k + 1); I.setX(k + 1, I.getX(k + 2)); I.setX(k + 2, t); }
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

function river(): CityExtra {
  const group = new THREE.Group();
  group.name = 'wildwest-river';
  let water: Water | null = null;
  const cancel = deferBuild(group, [() => {
    const w = WATERS[0];
    water = new Water({ colour: w.colour, ripple: w.calm }, riverGeometry());
    water.mesh.position.y = RIVER_LEVEL;
    water.mesh.name = 'wildwest-river-water';
    group.add(water.mesh);
  }]);
  return { object: group, dispose: () => { cancel(); water?.dispose(); group.clear(); } };
}

// ---------------------------------------------------------------- the horizon ring (§11.2)

const RING_BASE = 60;
/** Subdivisions per span by preset (Low, Medium, High, Ultra). */
const RING_SUBDIV = [4, 8, 8, 12];
const crestNoise = new Simplex(7341);

/** The ring's strip: three rows (foot, 55 % up, crest) per column, in world coordinates, with `aT`
 *  (0 at the foot, 1 at the crest) and normals facing the middle of the map, tipped up a little. */
export function ringGeometry(subdiv: number): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], t: number[] = [], idx: number[] = [];
  const R = HORIZON_RIDGE, n = R.length;
  let along = 0, cols = 0;
  for (let i = 0; i < n; i++) {
    const [ax, az, ah] = R[i], [bx, bz, bh] = R[(i + 1) % n];
    const len = Math.hypot(bx - ax, bz - az);
    for (let k = 0; k < subdiv; k++) {
      const u = k / subdiv, x = ax + (bx - ax) * u, z = az + (bz - az) * u;
      const s = along + len * u;
      const h0 = ah + (bh - ah) * u;
      // crest noise: broad shoulders and small notches, never down to the foot
      const crest = Math.max(RING_BASE + 20, h0 + (h0 - RING_BASE) * 0.1 * crestNoise.noise(s * 0.0011, 3.1) + 7 * crestNoise.noise(s * 0.006, 8.7));
      const l = Math.hypot(x, z) || 1, nx = -x / l, nz = -z / l;
      const nn = Math.hypot(nx, 0.35, nz);
      for (const [y, tt] of [[RING_BASE, 0], [RING_BASE + (crest - RING_BASE) * 0.55, 0.55], [crest, 1]] as [number, number][]) {
        pos.push(x, y, z);
        nor.push(nx / nn, 0.35 / nn, nz / nn);
        t.push(tt);
      }
      cols++;
    }
    along += len;
  }
  for (let c = 0; c < cols; c++) {
    const a = c * 3, b = ((c + 1) % cols) * 3;
    for (let r = 0; r < 2; r++) idx.push(a + r, b + r, a + r + 1, a + r + 1, b + r, b + r + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

const ringVert = /* glsl */ `
attribute float aT;
varying vec3 vN;
varying vec3 vDir;
varying float vT;
void main() {
  vT = aT;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vDir = wp.xyz - cameraPosition;
  vec4 p = projectionMatrix * viewMatrix * wp;
  p.z = p.w; // at the far plane: never clipped, behind everything in front
  gl_Position = p;
}`;

const ringFrag = /* glsl */ `
uniform vec3 uSunDir, uSunColor, uZenith, uHorizon, uAway, uFog, uFogSun, uGlowColor, uBase, uCrest;
uniform float uSunI, uEnv, uHaze, uVis, uMoon;
varying vec3 vN;
varying vec3 vDir;
varying float vT;
${sunSideGLSL}
void main() {
  vec3 L = normalize(uSunDir);
  vec3 n = normalize(vN);
  vec3 dir = normalize(vDir);
  float day = smoothstep(-0.02, 0.06, L.y);
  float ndl = max(dot(n, L), 0.0);
  vec3 albedo = mix(uBase, uCrest, vT);
  vec3 sky = mix(mix(uAway, uHorizon, 0.5), uZenith, 0.4) * uEnv;
  vec3 col = albedo * (uSunColor * uSunI * ndl * day * 0.3183 + sky * 0.6);
  col += albedo * vec3(0.55, 0.65, 1.0) * uMoon * 0.04;
  // its own haze, thick at the foot: the fog's colour on its side of the sky
  vec3 fogc = mix(uFog, uFogSun, dwSunSide(dir, L));
  col = mix(col, fogc, clamp(mix(0.85, 0.6, vT) * uHaze, 0.0, 1.0));
  // alpenglow on the faces toward a sun within a few degrees of the horizon
  float elev = asin(clamp(L.y, -1.0, 1.0));
  float k = (1.0 - smoothstep(radians(1.0), radians(6.0), elev)) * smoothstep(radians(-3.0), 0.0, elev);
  float lam = max(dot(normalize(n.xz + vec2(1e-5, 0.0)), normalize(L.xz + vec2(1e-5, 0.0))), 0.0);
  col = mix(col, uGlowColor * 1.4, 0.6 * k * lam);
  gl_FragColor = vec4(col, uVis);
}`;

export interface RingExtra extends CityExtra { mesh: THREE.Mesh; material: THREE.ShaderMaterial }

export function ring(ctx: ExtrasContext): RingExtra {
  const geo = ringGeometry(RING_SUBDIV[Math.max(0, presetIndex(ctx.preset))]);
  const material = new THREE.ShaderMaterial({
    vertexShader: ringVert, fragmentShader: ringFrag, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color() },
      uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uAway: { value: new THREE.Color() },
      uFog: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() },
      uGlowColor: { value: new THREE.Color('#ff7a4a') }, uBase: { value: new THREE.Color('#8a4a34') }, uCrest: { value: new THREE.Color('#c86a44') },
      uSunI: { value: 1 }, uEnv: { value: 1 }, uHaze: { value: 1 }, uVis: { value: 1 }, uMoon: { value: 0 },
    },
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'wildwest-ring';
  mesh.frustumCulled = false;
  mesh.renderOrder = -9;
  return {
    object: mesh, mesh, material,
    update(_time: number, a: Atmosphere) {
      const u = material.uniforms;
      u.uSunDir.value.copy(a.sunDir);
      u.uSunColor.value.copy(a.sunColor);
      u.uZenith.value.copy(a.zenith);
      u.uHorizon.value.copy(a.horizon);
      u.uAway.value.copy(a.away);
      u.uFog.value.copy(a.fogColor);
      u.uFogSun.value.copy(a.fogSun);
      u.uSunI.value = a.sunIntensity;
      u.uEnv.value = a.envIntensity;
      u.uMoon.value = a.stars;
      u.uHaze.value = THREE.MathUtils.clamp(Math.pow(Math.max(a.fogDensity, 1e-5) / 0.00045, 0.35), 0.8, 1.15);
      const clouds = 1 - THREE.MathUtils.smoothstep(a.cloudCover, 0.5, 0.95);
      u.uVis.value = clouds * THREE.MathUtils.smoothstep(a.visibility, 0.5, 0.82);
      mesh.visible = u.uVis.value > 0.004;
    },
    dispose() { geo.dispose(); material.dispose(); },
  };
}

// ---------------------------------------------------------------- the cliff skirts (§11.3)

const nB = new Simplex(1869); // terrain.ts's outline noise
/** mesaHeight's ragged outline factor at a world point. */
const rag = (m: Mesa, x: number, z: number) => 1 + 0.06 * nB.noise(x * 0.009 + m.x, z * 0.009) + 0.025 * nB.noise(x * 0.035, z * 0.035 + m.z);
/** The skirt's target segment length (m). */
const SKIRT_SEG = 16;
/** Keep the skirt this far from the route's corridor (the carved cut) and from the railway (m). */
const SKIRT_ROAD = 30, SKIRT_RAIL = 14;

/** A point `outM` metres beyond the mesa's rim (mesaHeight's `out`) in the direction of local angle th:
 *  marched out in 4 m steps from the nearest the noise allows to where r x rag passes the target, then bisected. */
export function rimPoint(m: Mesa, th: number, outM: number): [number, number] {
  const p = m.p ?? 3, c = Math.cos(m.rot), s = Math.sin(m.rot);
  const ct = Math.cos(th), st = Math.sin(th);
  const ux = m.rx * Math.sign(ct) * Math.pow(Math.abs(ct), 2 / p), uz = m.rz * Math.sign(st) * Math.pow(Math.abs(st), 2 / p);
  const target = 1 + outM / Math.min(m.rx, m.rz);
  const at = (rho: number): [number, number] => [m.x + ux * rho * c + uz * rho * s, m.z - ux * rho * s + uz * rho * c];
  const f = (rho: number) => { const [x, z] = at(rho); return rho * rag(m, x, z) - target; };
  const step = 4 / Math.hypot(ux, uz);
  let lo = target / 1.09, hi = lo; // rag stays within 1 +- 0.085
  while (f(hi) < 0 && hi < target * 1.1) { lo = hi; hi += step; }
  for (let k = 0; k < 10; k++) { const mid = (lo + hi) / 2; if (f(mid) < 0) lo = mid; else hi = mid; }
  return at((lo + hi) / 2);
}

/** Every mesa's skirt, merged: a quad per segment, with outward normals. Segments where the route's
 *  corridor, the railway or higher ground meets the wall are left out. */
export function skirtGeometry(track: Track | null): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [];
  // the route's box, padded: only segments inside it can be near the road
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  if (track) for (let i = 0; i < track.n; i++) {
    x0 = Math.min(x0, track.x[i]); x1 = Math.max(x1, track.x[i]); z0 = Math.min(z0, track.z[i]); z1 = Math.max(z1, track.z[i]);
  }
  const nearRoad = (x: number, z: number) => !!track && x > x0 - 60 && x < x1 + 60 && z > z0 - 60 && z < z1 + 60 && corridorDistance(track, x, z) < SKIRT_ROAD;
  for (const m of MESAS) {
    const outW = 7 + m.cliff * 0.06 + 0.5; // just past the cliff's foot
    let perim = 0, prev = rimPoint(m, 0, outW);
    for (let k = 1; k <= 48; k++) { const q = rimPoint(m, (k / 48) * Math.PI * 2, outW); perim += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; }
    const N = Math.max(48, Math.min(720, Math.ceil(perim / SKIRT_SEG)));
    const rim: [number, number][] = [];
    for (let k = 0; k < N; k++) rim.push(rimPoint(m, (k / N) * Math.PI * 2, outW));
    const top = m.top + 0.3, foot = m.top - m.cliff - 10;
    for (let k = 0; k < N; k++) {
      const [ax, az] = rim[k], [bx, bz] = rim[(k + 1) % N];
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const ex = bx - ax, ez = bz - az;
      let nx = ez, nz = -ex;
      const l = Math.hypot(nx, nz) || 1;
      nx /= l; nz /= l;
      if (nx * (mx - m.x) + nz * (mz - m.z) < 0) { nx = -nx; nz = -nz; } // away from the mesa
      if (nearRoad(mx, mz)) continue;
      if (railDist(mx, mz) < SKIRT_RAIL) continue;
      if (naturalHeight(mx + nx * 3, mz + nz * 3) > m.top - 4) continue; // inside other high ground
      const quad: [number, number, number][] = [[ax, foot, az], [bx, foot, bz], [bx, top, bz], [ax, top, az]];
      // (b - a) x up = (-ez, 0, ex): counter-clockwise from outside when it points out
      const tri = -ez * nx + ex * nz > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const t of tri) { pos.push(...quad[t]); nor.push(nx, 0, nz); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

/** The strata by world height (§5.2): band tops and colours (sRGB). */
const STRATA: [number, string][] = [[100, '#7d3b2a'], [150, '#a8482c'], [170, '#e9c89a'], [200, '#c4552d'], [215, '#de8c63'], [1e9, '#ecd9b0']];

export function skirtMaterial(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  const uniforms = {
    uStrata: { value: STRATA.map(([, c]) => new THREE.Color(c)) },
    uTops: { value: STRATA.slice(0, 5).map(([t]) => t) },
    uVarnish: { value: new THREE.Color('#4a2e24') },
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uStrata[6]; uniform float uTops[5]; uniform vec3 uVarnish;
varying vec3 vWPos;
float wwHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wwNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wwHash(i), wwHash(i + vec2(1.0, 0.0)), f.x), mix(wwHash(i + vec2(0.0, 1.0)), wwHash(i + vec2(1.0, 1.0)), f.x), f.y);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  float wwAlong = vWPos.x + vWPos.z;
  // band edges wander +-1.5 m; the top 1.2 m of each band is 10 % darker
  float wwY = vWPos.y + (wwNoise(vec2(wwAlong * 0.02, 0.5)) - 0.5) * 3.0;
  vec3 wwC = uStrata[5]; float wwTop = 1e9;
  for (int i = 4; i >= 0; i--) if (wwY < uTops[i]) { wwC = uStrata[i]; wwTop = uTops[i]; }
  wwC *= 1.0 - 0.1 * step(wwTop - 1.2, wwY);
  // desert varnish: dark vertical streaks at a third; a little mottle
  wwC = mix(wwC, uVarnish, 0.33 * smoothstep(0.62, 0.9, wwNoise(vec2(wwAlong * 0.35, vWPos.y * 0.012))));
  wwC *= 0.9 + 0.2 * wwNoise(vec2(wwAlong * 0.11, vWPos.y * 0.11));
  diffuseColor.rgb = wwC;`);
  };
  return mat;
}

export function skirts(track: Track | null, ctx: ExtrasContext): CityExtra & { mesh: THREE.Mesh } {
  const geo = skirtGeometry(track);
  const mat = skirtMaterial();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'wildwest-skirts';
  mesh.castShadow = ctx.shadows;
  mesh.receiveShadow = true;
  return {
    object: mesh, mesh,
    setShadows(on: boolean) { mesh.castShadow = on; },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

export function extras(track: Track, ctx: ExtrasContext): CityExtra[] {
  const out: CityExtra[] = [ring(ctx), skirts(track, ctx)];
  if (track.def.id === 'wildwest-sundown') out.push(river());
  return out;
}
