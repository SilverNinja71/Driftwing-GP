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
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { Water } from '../../../render/water';
import { Simplex } from '../../../core/rng';
import { sunSideGLSL } from '../../../render/shaderChunks';
import { corridorDistance, glideDistance } from '../../../world/sceneryLayout';
import { GORGE, MESAS, HORIZON_RIDGE, PLAYA, gorgeAt, naturalHeight, railDist, type Mesa } from '../terrain';
import { WATERS } from '../land';
import { deferBuild } from './defer';
import { presetIndex } from './zone';
import { fbm3 } from './geo';
import { isSprint } from '../fixed/rail';
import { PORTAL, PORTAL_TOP, frameAt } from '../fixed/mine';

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

// ---------------------------------------------------------------- the dry lake's low-sun glow (fix1)

/** The playa's warm glow (`wildwest-playa-glow`, sprint only): with the sun on the horizon at the
 *  Sundown Run's finish, the flat lake bed gets no sun at all (lambert ~0.01) and only the sky's
 *  blue-violet irradiance, so its pale clay read as a slate-blue sea. A transparent, unlit sheet over
 *  the playa (ATMOSPHERE 4.3's mirage mesh, on a 50 m grid, 10 m by the road, so it can fade out there) lays the
 *  clay's colour in the low sun's light over it: a pale cream lake bed glowing warm. Its strength
 *  follows the sun: full from sunI 2.9 down to 1.2, gone by noon light (3.8) and at night. 1 draw. */
export const GLOW = { cell: 50, fine: 10, lift: 0.05, clay: '#ecd6b2', gain: 0.95, alpha: 0.62, roadIn: 5, roadOut: 14, rail: 40, flat: 0.25, levelIn: 0.3, levelOut: 1.2, bedIn: 10, bedOut: 20 };

/** The glow sheet: a 50 m grid over PLAYA's ellipse (10 m within a cell of the road, and within 40 m of
 *  the railway where the ground is not flat), its alpha fading at the rim (ell 0.75-1), toward the road (corridor distance 5-14 m)
 *  and where the ground within a lattice step rises 0.5-2 m over the lake bed (the railway's fill), each vertex GLOW.lift over the carved ground (the road stands
 *  0.25 m over the ground it carves, so the road hides the sheet). RGBA vertex colours: white, alpha. */
export function playaGlowGeometry(track: Track): THREE.BufferGeometry {
  const P = PLAYA, U = GLOW.fine, K = Math.round(GLOW.cell / U); // vertices on a U-metre lattice; K units a cell
  const nx = Math.ceil((2 * P.rx) / GLOW.cell) * K, nz = Math.ceil((2 * P.rz) / GLOW.cell) * K;
  const ell = (x: number, z: number) => ((x - P.x) / P.rx) ** 2 + ((z - P.z) / P.rz) ** 2;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const vid = new Map<number, number>();
  const vert = (i: number, j: number) => {
    const key = j * (nx + 1) + i, have = vid.get(key);
    if (have !== undefined) return have;
    const x = P.x - P.rx + i * U, z = P.z - P.rz + j * U;
    const rim = 1 - THREE.MathUtils.smoothstep(ell(x, z), 0.75, 1);
    const road = THREE.MathUtils.smoothstep(corridorDistance(track, x, z), GLOW.roadIn, GLOW.roadOut);
    const h = track.terrainHeight(x, z);
    // off the lake bed's level (the railway's fill, a bank) the sheet would only be a pale ramp (L6): it
    // fades out by the highest ground on the lattice round the vertex, so a triangle reaching up a bank
    // is clear at both ends
    let hi = h;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (a || b) hi = Math.max(hi, track.terrainHeight(x + a * U, z + b * U));
    const level = (1 - THREE.MathUtils.smoothstep(hi, P.y + GLOW.levelIn, P.y + GLOW.levelOut))
      // and off the railway's bed and ditches, which are not lake clay
      * THREE.MathUtils.smoothstep(railDist(x, z), GLOW.bedIn, GLOW.bedOut);
    pos.push(x, h + GLOW.lift, z);
    col.push(1, 1, 1, rim * road * level);
    vid.set(key, pos.length / 3 - 1);
    return pos.length / 3 - 1;
  };
  const quad = (i: number, j: number, n: number) => {
    const a = vert(i, j), b = vert(i + n, j), c = vert(i + n, j + n), d = vert(i, j + n);
    idx.push(a, d, b, b, d, c); // counter-clockwise from above
  };
  // a cell is flat when the ground on its U-metre lattice stays within GLOW.flat of its two triangles
  const flat = (i: number, j: number) => {
    const h = (a: number, b: number) => track.terrainHeight(P.x - P.rx + (i + a) * U, P.z - P.rz + (j + b) * U);
    const h00 = h(0, 0), h10 = h(K, 0), h01 = h(0, K), h11 = h(K, K);
    for (let b = 0; b <= K; b++) for (let a = 0; a <= K; a++) {
      const u = a / K, v = b / K;
      // the quad's diagonal runs from (K, 0) to (0, K): which triangle the point is in
      const plane = u + v <= 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
      if (Math.abs(h(a, b) - plane) > GLOW.flat) return false;
    }
    return true;
  };
  for (let j = 0; j < nz; j += K) for (let i = 0; i < nx; i += K) {
    const x = P.x - P.rx + (i + K / 2) * U, z = P.z - P.rz + (j + K / 2) * U;
    if (ell(x, z) > 1.08) continue;
    // cells by the road, and those by the railway that are not flat, are split into U-metre quads, so the
    // fade to the road is short and no big triangle spans the road or the railway's fill (its corners' heights would lift it over
    // the ground between them: a cream ramp floating over the flats)
    if (corridorDistance(track, x, z) < GLOW.cell || (railDist(x, z) < GLOW.rail && !flat(i, j))) for (let b = 0; b < K; b++) for (let a = 0; a < K; a++) quad(i + a, j + b, 1);
    else quad(i, j, K);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

/** How strongly the glow shows for the sun's intensity (the shared keys' sunI). */
export const glowStrength = (sunI: number) =>
  (1 - THREE.MathUtils.smoothstep(sunI, 2.9, 3.8)) * THREE.MathUtils.smoothstep(sunI, 0.6, 1.2);

function playaGlow(track: Track): CityExtra {
  const geo = playaGlowGeometry(track);
  const clay = new THREE.Color(GLOW.clay);
  const material = new THREE.MeshBasicMaterial({
    color: clay.clone(), vertexColors: true, transparent: true, depthWrite: false, fog: true,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
  material.name = 'ww.playa-glow';
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'wildwest-playa-glow';
  mesh.renderOrder = -1;
  const sun = new THREE.Color(), white = new THREE.Color(1, 1, 1);
  return {
    object: mesh,
    update(_time: number, a: Atmosphere) {
      const k = glowStrength(a.sunIntensity);
      mesh.visible = k > 0.004;
      if (!mesh.visible) return;
      // the clay in the low sun's light: its colour, normalised so the brightest channel is 1
      sun.copy(a.sunColor);
      const m = Math.max(sun.r, sun.g, sun.b, 1e-4);
      sun.multiplyScalar(1 / m);
      material.color.copy(clay).multiply(sun.lerp(white, 0.45)).multiplyScalar(GLOW.gain);
      material.opacity = GLOW.alpha * k;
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

/** The band tops the wall steps in at (m): a ledge row 0.5-1.5 m back from the face below (L2). */
const SKIRT_LEDGES = [170, 200];
/** A wall's end column by a road or rail cut sinks to this fraction of its height over the foot (L2). */
const SKIRT_TAPER = 0.35;

/** Every mesa's skirt, merged: per segment a column of quads from below the cliff's foot to the cap,
 *  stepping in at the 170 and 200 band tops, with smooth normals. Segments where the route's corridor,
 *  the railway or higher ground meets the wall are left out; a wall's last column by a road or rail cut
 *  slopes down to it. `aFoot` is the mesa's cliff foot and `aCap` its top, for the shader's talus and
 *  varnish. Non-indexed. */
export function skirtGeometry(track: Track | null): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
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
    // rows: the foot, a ledge at each band top well inside the wall, the cap
    const rows = [foot, ...SKIRT_LEDGES.filter((y) => y > foot + 4 && y < top - 4), top];
    const R = rows.length;
    // each segment's outward normal (the vertex grid's own normals are worked out from its faces)
    const sn: [number, number][] = rim.map(([ax, az], k) => {
      const [bx, bz] = rim[(k + 1) % N];
      let nx = bz - az, nz = -(bx - ax);
      const l = Math.hypot(nx, nz) || 1;
      nx /= l; nz /= l;
      if (nx * ((ax + bx) / 2 - m.x) + nz * ((az + bz) / 2 - m.z) < 0) { nx = -nx; nz = -nz; } // away from the mesa
      return [nx, nz];
    });
    // 0 kept, 1 cut by the road or the railway, 2 buried in other high ground
    const cut = rim.map(([ax, az], k) => {
      const [bx, bz] = rim[(k + 1) % N];
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const [nx, nz] = sn[k];
      if (nearRoad(mx, mz) || railDist(mx, mz) < SKIRT_RAIL) return 1;
      if (naturalHeight(mx + nx * 3, mz + nz * 3) > m.top - 4) return 2; // inside other high ground
      return 0;
    });
    if (cut.every((c) => c !== 0)) continue;
    const pos = new Float32Array(N * R * 3), nor = new Float32Array(N * R * 3), foots = new Float32Array(N * R).fill(m.top - m.cliff), caps = new Float32Array(N * R).fill(m.top);
    for (let k = 0; k < N; k++) {
      const [x, z] = rim[k];
      // the vertex's outward direction: the mean of its two segments' (fix2: no planks)
      const [ax, az] = sn[(k + N - 1) % N], [bx, bz] = sn[k];
      const l = Math.hypot(ax + bx, az + bz) || 1, nx = (ax + bx) / l, nz = (az + bz) / l;
      // a wall's end by a road or rail cut slopes down into it instead of ending in a sheer board
      const end = (cut[k] === 0) !== (cut[(k + N - 1) % N] === 0) && (cut[k] === 1 || cut[(k + N - 1) % N] === 1);
      const ys: number[] = [], ins: number[] = [];
      for (let r = 0; r < R; r++) {
        let y = rows[r], inset = 0;
        if (r === R - 1) y += 0.5 * nB.noise(x * 0.11, z * 0.11 + 5.3); // a ragged top edge
        else if (r > 0) inset = 1 + 0.5 * nB.noise(x * 0.03 + r * 7.1, z * 0.03);
        if (end) y = foot + (y - foot) * SKIRT_TAPER;
        ys.push(y); ins.push(inset);
        const v = (k * R + r) * 3;
        pos[v] = x - nx * inset; pos[v + 1] = y; pos[v + 2] = z - nz * inset;
      }
      // the normal: out along the outline, tipped up where the wall leans back (the mean of the spans it joins)
      for (let r = 0; r < R; r++) {
        const lean = (q: number) => (ins[q + 1] - ins[q]) / Math.max(1, ys[q + 1] - ys[q]);
        const ny = r === 0 ? lean(0) : r === R - 1 ? lean(R - 2) : (lean(r - 1) + lean(r)) / 2;
        const nl = Math.hypot(1, ny), v = (k * R + r) * 3;
        nor[v] = nx / nl; nor[v + 1] = ny / nl; nor[v + 2] = nz / nl;
      }
    }
    const idx: number[] = [];
    for (let k = 0; k < N; k++) {
      if (cut[k] !== 0) continue;
      const [ax, az] = rim[k], [bx, bz] = rim[(k + 1) % N], [nx, nz] = sn[k];
      // (b - a) x up = (-ez, 0, ex): counter-clockwise from outside when it points out
      const ccw = -(bz - az) * nx + (bx - ax) * nz > 0;
      const k1 = (k + 1) % N;
      for (let r = 0; r + 1 < R; r++) {
        const a = k * R + r, b = k1 * R + r, c = k1 * R + r + 1, d = k * R + r + 1;
        if (ccw) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aFoot', new THREE.BufferAttribute(foots, 1));
    g.setAttribute('aCap', new THREE.BufferAttribute(caps, 1));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(idx);
    parts.push(g.toNonIndexed());
    g.dispose();
  }
  const g = parts.length ? mergeGeometries(parts, false) : new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

/** Last Chance Tunnel's rock headwalls (fix1, L8): the engine carves the road through the Reef as an
 *  open cut, so each portal stood free in it with sky over its lagging. A ragged rock face just behind the
 *  portal's plane (across ±HW.half m) fills the cut from the lagging's top up to the hill it was carved
 *  from (its natural height, so the crest runs on into the cut's walls), with about ±HW.crest/2 m of low crest
 *  noise and shelves where the crest crosses a band top; over the last HW.taper m of each end it slopes
 *  down into the cut's walls. A top runs HW.depth m back into the hill, then a back face: the portal
 *  reads as set into the hillside. Painted by the skirts' strata shader (no extra draw); its lowest 5 m
 *  over the cut's ground, and anything under HW.foot, fade to the talus, so the cream band never
 *  rings the lagging. */
/** The face's rows: [height fraction from the foot to the crest, how far it bulges out (× the column's bulge)]. */
const FACE_ROWS: [number, number][] = [[0, 0], [0.3, 1], [0.65, 0.75], [1, 0.4]];

export const HW = { half: 34, col: 2, behind: 0.9, brow: 2.6, fall: 0.85, depth: 9, opening: 13.8, crest: 10, taper: 14, foot: 167 };
/** The band tops the headwall's crest shelves at (m). */
const HW_SHELVES = [170, 200, 215];

/** The headwall's crest at a column: the hill's natural height with low noise, flattened onto a band
 *  top just over it (a shelf), and sloped down to the cut's ground over the last HW.taper m of each end. */
export function headwallCrest(nat: number, ground: number, al: number, noise: number) {
  let c = nat - 0.5 + HW.crest * noise;
  for (const b of HW_SHELVES) { const d = c - b; if (d > 0 && d < 4) c = b + d * 0.4; }
  const k = THREE.MathUtils.smoothstep(HW.half - al, 0, HW.taper);
  return ground + (c - ground) * k;
}

export function portalHeadwalls(track: Track): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], feet: number[] = [], caps: number[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  // a column's shader attributes: [talus foot, cap]
  type Attr = [number, number];
  const tri = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3, ap: Attr, aq: Attr, ar: Attr) => {
    a.subVectors(q, p); b.subVectors(r, p); c.crossVectors(a, b);
    if (c.lengthSq() < 1e-8) return;
    c.normalize();
    pos.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
    for (let k = 0; k < 3; k++) nor.push(c.x, c.y, c.z);
    feet.push(ap[0], aq[0], ar[0]); caps.push(ap[1], aq[1], ar[1]);
  };
  // wind a quad (p0, q0 on column A; p1, q1 on column B) so its normal faces `want` (out of the hill, up, or into it)
  const quad = (p0: THREE.Vector3, p1: THREE.Vector3, q1: THREE.Vector3, q0: THREE.Vector3, want: THREE.Vector3, A: Attr, B: Attr) => {
    a.subVectors(p1, p0); b.subVectors(q0, p0); c.crossVectors(a, b);
    if (c.dot(want) >= 0) { tri(p0, p1, q1, A, B, B); tri(p0, q1, q0, A, B, A); } else { tri(p0, q1, p1, A, B, B); tri(p0, q0, q1, A, A, B); }
  };
  PORTAL.at.forEach((s, k) => {
    const f = frameAt(track, s);
    const into = k === 0 ? 1 : -1; // the east portal's gallery lies ahead (+t), the west one's behind
    const ix = f.tx * into, iz = f.tz * into; // into the hill
    const lx = iz, lz = -ix; // across, as the portal's local +x (Y x Z)
    const top0 = f.y + PORTAL_TOP[k];
    const cols = Math.round((2 * HW.half) / HW.col);
    const P = (l: number, d: number, y: number) => new THREE.Vector3(f.x + lx * l + ix * d, y, f.z + lz * l + iz * d);
    const rows: { buried: boolean; face: THREE.Vector3[]; back: THREE.Vector3; backFoot: THREE.Vector3; attr: Attr }[] = [];
    for (let j = 0; j <= cols; j++) {
      const l = -HW.half + j * HW.col, al = Math.abs(l);
      const edge = j === 0 || j === cols;
      const fx = f.x + lx * l + ix * HW.behind, fz = f.z + lz * l + iz * HW.behind;
      const ground = track.terrainHeight(fx, fz);
      const brow = top0 + HW.brow - Math.max(0, al - HW.opening) * HW.fall;
      const n = fbm3(l * 0.21 + s, k * 7.1, 0.3);
      // up to the hill the cut was carved from, so the face closes the cut's notch like a real headwall
      const hill = headwallCrest(naturalHeight(fx, fz), ground, al, fbm3(l * 0.045 + s * 0.01, 11 + k * 3.7, 0.9, 2));
      let crest = Math.max(ground + 0.6, hill + n * 0.8, al < HW.half - HW.taper ? brow + n * 1.4 : -Infinity);
      // where it would stand less than 1.5 m proud of the cut's wall, bury the column: a low shelf of rock
      // on the slope reads as a slab (and keeps off the railway's notch, and meets the walls at the ends)
      const buried = edge || railDist(fx, fz) < 8 || (al >= HW.opening && crest < ground + 1.5);
      if (buried) crest = ground - 0.5;
      const foot = al < HW.opening ? top0 - 0.4 : ground - 2.5;
      // the face bulges out of the hill a little: only a hand's breadth over the lagging and the opening
      const bulge = al < HW.opening + 2.5 ? 0.25 : 0.4 + 0.9 * (0.5 + 0.5 * fbm3(l * 0.3, 2.1 + k, s * 0.01));
      const bx = f.x + lx * l + ix * (HW.behind + HW.depth), bz = f.z + lz * l + iz * (HW.behind + HW.depth);
      const backGround = track.terrainHeight(bx, bz);
      const backTop = buried ? backGround - 0.5 : Math.max(crest + 0.8 + fbm3(l * 0.17, 5 + k, 1.7), backGround + 0.3);
      const base = buried ? ground - 3 : foot;
      // the face: foot, two ragged middle rows and the crest, bulging out and back as rock does
      // (high up, clear of the lagging, it may bulge further)
      const bulgeHi = 0.5 + 1.1 * (0.5 + 0.5 * fbm3(l * 0.23, 7.7 + k, 0.5));
      const face = FACE_ROWS.map(([frac, out], r) => {
        if (r === 0) return P(l, HW.behind, base);
        const b = (r >= 2 ? Math.max(bulge, bulgeHi) : bulge) * out;
        if (r === FACE_ROWS.length - 1) return P(l, HW.behind - b, crest);
        const y = buried ? ground - 1 : Math.min(base + (crest - base) * frac + n * 0.8 * (r % 2 ? 1 : -1), crest - 0.2);
        return P(l, HW.behind - b * (1 + 0.6 * fbm3(l * 0.5, r * 3.3, k)), y);
      });
      rows.push({
        buried, face,
        back: P(l, HW.behind + HW.depth, backTop),
        backFoot: P(l, HW.behind + HW.depth, al < HW.opening ? top0 - 0.4 : backGround - 2.5),
        attr: [Math.max(ground, HW.foot), crest],
      });
    }
    const out = new THREE.Vector3(-ix, 0, -iz), up = new THREE.Vector3(0, 1, 0), inn = new THREE.Vector3(ix, 0, iz);
    for (let j = 0; j < cols; j++) {
      const A = rows[j], B = rows[j + 1];
      if (A.buried && B.buried) continue;
      for (let r = 0; r + 1 < A.face.length; r++) quad(A.face[r], B.face[r], B.face[r + 1], A.face[r + 1], out, A.attr, B.attr);
      const ca = A.face[A.face.length - 1], cb = B.face[B.face.length - 1];
      quad(ca, cb, B.back, A.back, up, A.attr, B.attr);
      quad(A.back, B.back, B.backFoot, A.backFoot, inn, A.attr, B.attr);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  // the skirts' shader attributes: the talus under the cream band's top, streaks from the crest
  g.setAttribute('aFoot', new THREE.Float32BufferAttribute(feet, 1));
  g.setAttribute('aCap', new THREE.Float32BufferAttribute(caps, 1));
  return g;
}

/** Sundown Gorge's strata walls (L7): the terrain's gorge is a smooth curve from the rim to the river,
 *  so its walls read as orange curtains. A wall at GW.at × the gorge's half width (wander included) on
 *  each side, from just under the rim down into the slope, stepping in at the 100, 150 and 200 band tops,
 *  with a cap back to the rim, painted by the skirts' strata shader (merged into wildwest-skirts: no
 *  new draw). Cut within GW.road m of the road and the glide (the lip, the landing, the Narrows), of
 *  the railway, and GW.end m from the gorge's ends; a wall's end column by a cut slopes down. */
export const GW = { step: 8, at: 0.9, back: 1.03, road: 30, rail: 14, end: 40, bury: 3, min: 10, spike: 6, run: 6 };
const GORGE_LEDGES = [100, 150, 200];

export function gorgeWalls(track: Track): THREE.BufferGeometry {
  const P = GORGE.pts;
  const segLen = P.slice(1).map(([x, z], i) => Math.hypot(x - P[i][0], z - P[i][1]));
  const total = segLen.reduce((a, b) => a + b, 0);
  /** the centre line at arclength s */
  const at = (s: number): [number, number] => {
    s = Math.max(0, Math.min(total, s));
    for (let i = 0; i < segLen.length; i++) {
      if (s <= segLen[i] || i === segLen.length - 1) {
        const t = Math.min(1, s / segLen[i]);
        return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t];
      }
      s -= segLen[i];
    }
    return P[P.length - 1];
  };
  const pos: number[] = [], nor: number[] = [], feet: number[] = [], caps: number[] = [];
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), cr = new THREE.Vector3();
  const push = (p: THREE.Vector3, n: THREE.Vector3, foot: number, cap: number) => {
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); feet.push(foot); caps.push(cap);
  };
  type Col = { face: THREE.Vector3[]; n: THREE.Vector3[]; back: THREE.Vector3; foot: number; cap: number; keep: boolean };
  // a quad between columns A and B, rows ra/rb, wound so its face normal agrees with `want`
  const quad = (a0: THREE.Vector3, b0: THREE.Vector3, b1: THREE.Vector3, a1: THREE.Vector3,
    na0: THREE.Vector3, nb0: THREE.Vector3, nb1: THREE.Vector3, na1: THREE.Vector3, want: THREE.Vector3, A: Col, B: Col) => {
    v0.subVectors(b0, a0); v1.subVectors(a1, a0); cr.crossVectors(v0, v1);
    const t: [THREE.Vector3, THREE.Vector3, Col][] = [[a0, na0, A], [b0, nb0, B], [b1, nb1, B], [a1, na1, A]];
    const order = cr.dot(want) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const k of order) push(t[k][0], t[k][1], t[k][2].foot, t[k][2].cap);
  };
  const up = new THREE.Vector3(0, 1, 0);
  for (const side of [-1, 1]) {
    // first the line: the wall's foot and the rim behind it, every GW.step m
    const line: { px: number; pz: number; qx: number; qz: number; ox: number; oz: number; rim: number; ground: number }[] = [];
    for (let s = GW.end; s <= total - GW.end; s += GW.step) {
      const [cx, cz] = at(s), [ax, az] = at(s - GW.step), [bx, bz] = at(s + GW.step);
      const tl = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / tl, tz = (bz - az) / tl;
      const ox = -tz * side, oz = tx * side; // out of the gorge, toward this side's rim
      let w = gorgeAt(cx, cz)?.w ?? 50;
      for (let k = 0; k < 2; k++) w = gorgeAt(cx + ox * GW.at * w, cz + oz * GW.at * w)?.w ?? w;
      const px = cx + ox * GW.at * w, pz = cz + oz * GW.at * w;
      const qx = cx + ox * GW.back * w, qz = cz + oz * GW.back * w;
      line.push({ px, pz, qx, qz, ox, oz, rim: naturalHeight(qx, qz), ground: naturalHeight(px, pz) });
    }
    const cols: Col[] = line.map(({ px, pz, qx, qz, ox, oz, rim, ground }, k) => {
      // the top follows the lowest rim within two columns, so a talus cone or a mesa's cliff at the rim
      // does not pull it up into a spike; where the rim stands well over that, there is no wall
      let low = rim;
      for (let j = Math.max(0, k - 2); j <= Math.min(line.length - 1, k + 2); j++) low = Math.min(low, line[j].rim);
      const top = low - 1 + 0.4 * nB.noise(px * 0.09, pz * 0.09 + 2.1);
      const foot = ground - GW.bury;
      const keep = top - ground > GW.min && rim - low < GW.spike && corridorDistance(track, px, pz) >= GW.road
        && glideDistance(track, px, pz) >= GW.road && railDist(px, pz) >= GW.rail;
      // the rows: the foot, one per band top (where it lies inside the wall, set back 0.5-1.5 m; else a
      // plain row part of the way up), the top. The same rows in every column, so they line up
      const L = GORGE_LEDGES.length;
      const rows = [foot, ...GORGE_LEDGES.map((y, i) => (y > foot + 4 && y < top - 4 ? y : foot + ((top - foot) * (i + 1)) / (L + 1))), top];
      const ins = rows.map((y, r) => (r > 0 && r < rows.length - 1 && y === GORGE_LEDGES[r - 1] ? 1 + 0.5 * nB.noise(px * 0.03 + r * 5.3, pz * 0.03) : 0));
      // a plain row can land above a ledge row: keep them in height order
      const order = rows.map((_, r) => r).sort((a, b) => rows[a] - rows[b]);
      rows.splice(0, rows.length, ...order.map((r) => rows[r]));
      ins.splice(0, ins.length, ...order.map((r) => ins[r]));
      const face = rows.map((y, r) => new THREE.Vector3(px + ox * ins[r], y, pz + oz * ins[r]));
      const n = rows.map((_, r) => {
        const lean = (q: number) => (ins[q + 1] - ins[q]) / Math.max(1, rows[q + 1] - rows[q]);
        const ny = r === 0 ? lean(0) : r === rows.length - 1 ? lean(rows.length - 2) : (lean(r - 1) + lean(r)) / 2;
        return new THREE.Vector3(-ox, ny, -oz).normalize();
      });
      return { face, n, back: new THREE.Vector3(qx, Math.min(rim - 0.3, top + 3), qz), foot: ground, cap: top, keep };
    });
    // no stubs: a run of fewer than GW.run columns between cuts would stand alone on the slope
    for (let k = 0; k < cols.length;) {
      if (!cols[k].keep) { k++; continue; }
      let e = k;
      while (e < cols.length && cols[e].keep) e++;
      if (e - k < GW.run) for (let j = k; j < e; j++) cols[j].keep = false;
      k = e;
    }
    // a wall's end column slopes down into the cut
    cols.forEach((c, k) => {
      const end = c.keep && (!cols[k - 1]?.keep || !cols[k + 1]?.keep);
      if (!end) return;
      const f0 = c.face[0].y;
      for (const p of c.face) p.y = f0 + (p.y - f0) * SKIRT_TAPER;
      c.back.y = Math.min(c.back.y, c.face[c.face.length - 1].y);
    });
    for (let k = 0; k + 1 < cols.length; k++) {
      const A = cols[k], B = cols[k + 1];
      if (!A.keep || !B.keep) continue;
      const want = new THREE.Vector3(A.n[0].x + B.n[0].x, 0, A.n[0].z + B.n[0].z); // into the gorge
      for (let r = 0; r + 1 < A.face.length; r++) quad(A.face[r], B.face[r], B.face[r + 1], A.face[r + 1], A.n[r], B.n[r], B.n[r + 1], A.n[r + 1], want, A, B);
      const ta = A.face[A.face.length - 1], tb = B.face[B.face.length - 1];
      quad(ta, tb, B.back, A.back, up, up, up, up, up, A, B);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aFoot', new THREE.Float32BufferAttribute(feet, 1));
  g.setAttribute('aCap', new THREE.Float32BufferAttribute(caps, 1));
  return g;
}

/** The strata by world height (§5.2): band tops and colours (sRGB). */
const STRATA: [number, string][] = [[100, '#74412f'], [150, '#98553a'], [170, '#e9c89a'], [200, '#ad6440'], [215, '#cf9670'], [1e9, '#e8d7b2']];

/** The skirts' talus colour at the cliff's foot (sRGB): a darker, dustier red than the lowest band. */
const SKIRT_TALUS = '#6e4231';

export function skirtMaterial(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  const uniforms = {
    uStrata: { value: STRATA.map(([, c]) => new THREE.Color(c)) },
    uTops: { value: STRATA.slice(0, 5).map(([t]) => t) },
    uVarnish: { value: new THREE.Color('#4a2e24') },
    uTalus: { value: new THREE.Color(SKIRT_TALUS) },
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aFoot; attribute float aCap;\nvarying vec3 vWPos; varying float vFoot; varying float vCap;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vFoot = aFoot; vCap = aCap;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uStrata[6]; uniform float uTops[5]; uniform vec3 uVarnish; uniform vec3 uTalus;
varying vec3 vWPos; varying float vFoot; varying float vCap;
float wwHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wwNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wwHash(i), wwHash(i + vec2(1.0, 0.0)), f.x), mix(wwHash(i + vec2(0.0, 1.0)), wwHash(i + vec2(1.0, 1.0)), f.x), f.y);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec2 wwXZ = vWPos.xz;
  // band edges wander +-2.5 m on the ground plan (two octaves), so a wall runs through them whichever way it faces
  float wwY = vWPos.y + (wwNoise(wwXZ * 0.02) - 0.5) * 3.4 + (wwNoise(wwXZ * 0.08 + 31.0) - 0.5) * 1.6;
  // each band blends into the next over ~1.8 m; its top 1.2 m darkens toward the ledge
  vec3 wwC = uStrata[0]; float wwLedge = 0.0;
  for (int i = 0; i < 5; i++) {
    wwC = mix(wwC, uStrata[i + 1], smoothstep(uTops[i] - 0.9, uTops[i] + 0.9, wwY));
    wwLedge = max(wwLedge, smoothstep(uTops[i] - 1.4, uTops[i] - 0.1, wwY) * (1.0 - smoothstep(uTops[i] - 0.1, uTops[i] + 0.8, wwY)));
  }
  wwC *= 1.0 - 0.1 * wwLedge;
  // desert varnish: streaks hanging from the cap and the 215 and 170 edges, fading over 18 m; two widths
  float wwV = smoothstep(0.55, 0.75, 0.62 * wwNoise(wwXZ * 0.35 + 913.0) + 0.38 * wwNoise(wwXZ * 0.9 + 71.0));
  float wwHang = 0.0;
  float wwB = vCap - vWPos.y; if (wwB > 0.0 && wwB < 18.0) wwHang = max(wwHang, 1.0 - wwB / 18.0);
  wwB = 215.0 - wwY; if (wwB > 0.0 && wwB < 18.0) wwHang = max(wwHang, 1.0 - wwB / 18.0);
  wwB = 170.0 - wwY; if (wwB > 0.0 && wwB < 18.0) wwHang = max(wwHang, 1.0 - wwB / 18.0);
  wwC = mix(wwC, uVarnish, 0.4 * wwV * wwHang);
  // a little mottle
  wwC *= 0.9 + 0.2 * wwNoise(vec2(wwXZ.x * 0.11 + vWPos.y * 0.07, wwXZ.y * 0.11 - vWPos.y * 0.07));
  // the foot: the lowest ~5 m over the cliff's foot fades into the talus
  wwC = mix(wwC, uTalus, 0.85 * (1.0 - smoothstep(vFoot, vFoot + 5.0, vWPos.y + (wwNoise(wwXZ * 0.05 + 3.0) - 0.5) * 2.0)));
  diffuseColor.rgb = wwC;`);
  };
  return mat;
}

export function skirts(track: Track | null, ctx: ExtrasContext): CityExtra & { mesh: THREE.Mesh } {
  let geo = skirtGeometry(track);
  if (track && isSprint(track)) {
    // the tunnel's headwalls and the gorge's walls share the skirts' strata (one draw)
    const hw = portalHeadwalls(track), gw = gorgeWalls(track), merged = mergeGeometries([geo, hw, gw], false);
    geo.dispose(); hw.dispose(); gw.dispose();
    geo = merged;
    geo.computeBoundingSphere();
  }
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
  if (track.def.id === 'wildwest-sundown') out.push(river(), playaGlow(track));
  return out;
}
