// Lake Kagami's extras: koi circling under the pond's surface, the green-gold haze inside the
// bamboo grove, the floating gate's reflection in Mirror Lake (the water's own reflection of the
// sky already holds the mountain, but a gate 30 m off is too near for it) and the hump bridge's
// stone arches.

import * as THREE from 'three';
import type { Atmosphere } from '../../render/tod';
import type { CityExtra } from '../artTypes';
import { smoothstep } from '../../core/math';
import type { Track } from '../../world/track';
import { AXIS_X, BAMBOO, CHANNEL, POND } from './land';
import { floatingTorii, TORII } from './kit';
import { propGeometry } from './props';

/** Koi under the pond's surface: flat fish (a lozenge body and a forked tail), big old ones of
 *  1-1.6 m that show from the road and the glide, circling slowly round the two big lobes (wide of
 *  the north lobe's island), orange, white, gold and red. One draw. */
export function koi(): CityExtra {
  const pos = new Float32Array([
    0.36, 0, 0, 0.04, 0, -0.12, 0.04, 0, 0.12, // the head half
    0.04, 0, -0.12, -0.22, 0, 0, 0.04, 0, 0.12, // the body to the tail's root
    -0.2, 0, 0, -0.4, 0, -0.12, -0.36, 0, 0, // the tail, forked
    -0.2, 0, 0, -0.36, 0, 0, -0.4, 0, 0.12,
  ]);
  const shade = [1, 1, 1, 0.92, 0.82, 0.92, 0.8, 0.72, 0.72, 0.8, 0.72, 0.72];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(shade.flatMap((v) => [v, v, v])), 3));
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide });
  const colours = ['#f07a2a', '#f2efe6', '#e2a93a', '#d8452a', '#f3e6cf', '#f07a2a'].map((c) => new THREE.Color(c));
  const fish: { cx: number; cz: number; a: number; b: number; w: number; p: number; s: number }[] = [];
  const lobes = [POND.lobes[0], POND.lobes[1]];
  for (let k = 0; k < 14; k++) {
    const l = lobes[k % 2];
    // the north lobe's fish keep out past its island, the south lobe's wherever it's deep enough
    const f = (k % 2 ? 0.45 : 0.62) + ((k * 0.37) % 1) * (k % 2 ? 0.2 : 0.12);
    fish.push({ cx: l.x, cz: l.z, a: l.rx * f, b: l.rz * f, w: (0.05 + ((k * 0.53) % 1) * 0.07) * (k % 3 ? 1 : -1), p: k * 1.7, s: 1.35 + ((k * 0.29) % 1) * 0.75 });
  }
  const mesh = new THREE.InstancedMesh(geo, material, fish.length);
  fish.forEach((_, k) => mesh.setColorAt(k, colours[k % colours.length]));
  mesh.name = 'koi';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  // they never leave the pond: one sphere round it is enough to cull them
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(POND.lobes[2].x, POND.water, POND.lobes[2].z), 60);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), at = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const pose = (time: number) => {
    fish.forEach((f, k) => {
      const t = time * f.w + f.p;
      // a loop round the lobe with a slow drift in and out
      const wob = 1 + 0.06 * Math.sin(t * 2.3 + k);
      at.set(f.cx + Math.cos(t) * f.a * wob, POND.water - 0.3 - 0.1 * (k % 3), f.cz + Math.sin(t) * f.b * wob);
      const vx = -Math.sin(t) * f.a * Math.sign(f.w), vz = Math.cos(t) * f.b * Math.sign(f.w);
      q.setFromAxisAngle(up, Math.atan2(-vz, vx) + 0.25 * Math.sin(time * 3 + k));
      m.compose(at, q, sc.setScalar(f.s));
      mesh.setMatrixAt(k, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  pose(0);
  return {
    object: mesh,
    update(time, _atm, camera) {
      if (Math.hypot(camera.position.x - POND.lobes[2].x, camera.position.z - POND.lobes[2].z) < 450) pose(time);
    },
    dispose() {
      geo.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}

/** Inside the bamboo grove the haze turns a faint green-gold. Nothing drawn: it tints the
 *  frame's fog colours (set afresh each frame; kept from drifting if they aren't). */
export function groveHaze(): CityExtra {
  const leaf = new THREE.Color('#9fae62');
  const base = { fog: new THREE.Color(), sun: new THREE.Color(), density: 0 };
  const wrote = { fog: new THREE.Color(-1, -1, -1), density: -1 };
  return {
    object: new THREE.Group(),
    update(_time, atm: Atmosphere, camera) {
      // the atmosphere wasn't evaluated again since the last tint: start from what it was
      if (!atm.fogColor.equals(wrote.fog) || atm.fogDensity !== wrote.density) {
        base.fog.copy(atm.fogColor); base.sun.copy(atm.fogSun); base.density = atm.fogDensity;
      }
      const d = Math.hypot((camera.position.x - BAMBOO.x) / BAMBOO.rx, (camera.position.z - BAMBOO.z) / BAMBOO.rz);
      const k = 0.3 * (1 - smoothstep(0.55, 0.95, d)) * Math.min(1, atm.sunIntensity + 0.2);
      atm.fogColor.copy(base.fog).lerp(leaf, k);
      atm.fogSun.copy(base.sun).lerp(leaf, k * 0.6);
      atm.fogDensity = base.density * (1 + 1.5 * k);
      wrote.fog.copy(atm.fogColor);
      wrote.density = atm.fogDensity;
    },
    dispose() {},
  };
}

const mirrorVert = /* glsl */ `
attribute float aGlow;
uniform float uLevel;
varying vec3 vCol;
varying float vGlow;
varying vec3 vW;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  wp.y = 2.0 * uLevel - wp.y; // mirrored about the water
  vec4 clip = projectionMatrix * viewMatrix * wp;
  // the depth of the water's surface along the same ray (a touch nearer, to pass over the water),
  // so the copy lies on the water: anything standing in front of the water hides it
  vec3 d = wp.xyz - cameraPosition;
  float t = (uLevel - cameraPosition.y) / min(d.y, -1e-4);
  vec4 cq = projectionMatrix * viewMatrix * vec4(cameraPosition + d * clamp(t, 0.0, 1.0) * 0.997, 1.0);
  clip.z = cq.z / cq.w * clip.w;
  gl_Position = clip;
  vCol = color;
  vGlow = aGlow;
  vW = wp.xyz;
}`;

const mirrorFrag = /* glsl */ `
uniform vec3 uLight, uFog;
uniform float uFogDensity, uLights, uOpacity, uLevel;
varying vec3 vCol;
varying float vGlow;
varying vec3 vW;
void main() {
  // only what stands above the water is mirrored: the posts' feet under it would rise out of the lake
  if (vW.y > uLevel) discard;
  vec3 col = vCol * uLight + mix(vCol, vec3(1.0, 0.62, 0.3), 0.45) * vGlow * uLights * 2.6;
  float dist = length(vW - cameraPosition);
  float fogF = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
  col = mix(col * 0.45, uFog, fogF);
  // fades with distance, and towards the gate's mirrored top, where the ripples break it up most
  float a = uOpacity * (1.0 - smoothstep(350.0, 1100.0, length(vW.xz - cameraPosition.xz)))
    * (1.0 - 0.5 * smoothstep(2.0, 26.0, uLevel - vW.y));
  gl_FragColor = vec4(col, a);
}`;

/** The floating gate's reflection in Mirror Lake: its own shape above the water flipped about it,
 *  drawn over the water at the water's depth, darker, fading with distance and towards its far end.
 *  One draw. */
export function lakeMirror(): CityExtra {
  const it = floatingTorii();
  const geo = propGeometry({ ...it, radius: it.radius!, height: it.height!, variant: it.variant!, water: true, y: 0 });
  const material = new THREE.ShaderMaterial({
    vertexShader: mirrorVert, fragmentShader: mirrorFrag, vertexColors: true, transparent: true, depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uLevel: { value: 0 }, uLight: { value: new THREE.Color() }, uFog: { value: new THREE.Color() },
      uFogDensity: { value: 0 }, uLights: { value: 0 }, uOpacity: { value: 0.85 },
    },
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'lake-mirror';
  mesh.position.set(it.x, 0, it.z);
  mesh.rotation.y = it.rot;
  mesh.scale.setScalar(it.scale ?? 1);
  // after the water (drawn at renderOrder 1); culled by a sphere round the gate and its mirror image
  // (the shader moves it below the water, so the box above it says nothing about where it shows)
  mesh.renderOrder = 2;
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), Math.hypot(it.arch!.half / (it.scale ?? 1) + 2.6, TORII.top + 1.5));
  const u = material.uniforms;
  const sky = new THREE.Color();
  return {
    object: mesh,
    update(_time, a: Atmosphere, camera) {
      mesh.visible = camera.position.y > 0.5 && Math.hypot(camera.position.x - it.x, camera.position.z - it.z) < 1200;
      if (!mesh.visible) return;
      // the gate's light: the sun on its face and the sky's fill, roughly as the props are lit
      sky.copy(a.away).lerp(a.horizon, 0.5).lerp(a.zenith, 0.35).multiplyScalar(0.75 * a.envIntensity);
      u.uLight.value.copy(a.sunColor).multiplyScalar(a.sunIntensity * 0.2).add(sky);
      u.uFog.value.copy(a.fogColor);
      u.uFogDensity.value = a.fogDensity;
      u.uLights.value = a.lights;
      // ripples break a reflection up: it shows fully only on still water
      u.uOpacity.value = 0.85 * (1 - 0.6 * a.rain);
    },
    dispose() {
      geo.dispose();
      material.dispose();
    },
  };
}

/** Where the hump bridge's arches stand: two openings either side of a pier in the middle of the
 *  boat channel (m along z), springing just above the water. */
export const ARCHES = { pier: 1.5, spring: 0.25, crown: 3.2, foot: -2.5 };

/** The hump bridge's twin stone arches over the boat channel (a "spectacles" bridge, doubled by
 *  the still water): stone faces flush with the road's stone parapet, a string course under it, a
 *  ring of voussoirs round each arch, the vault under the road and a pier between the two. The
 *  road draws no pillars there (the routes' dressedSpans). Built from the road's own edge heights;
 *  null if the route doesn't cross the channel. One draw. */
export function humpArches(t: Track): CityExtra | null {
  // the road's edge heights over the channel, west and east of the causeway's axis
  const rows: { z: number; w: number; out: number; west: number; east: number }[] = [];
  const end = t.closed ? t.n : t.raceEnd + 1;
  for (let i = 0; i < end; i++) {
    if (Math.abs(t.x[i] - AXIS_X) > 3 || t.z[i] < CHANNEL.z0 - 26 || t.z[i] > CHANNEL.z1 + 26) continue;
    const w = t.halfW[i] + t.shoulder;
    const a = t.pointAt(i, w), b = t.pointAt(i, -w);
    // the stone parapet stands 0.35-1.0 m beyond the shoulder (its profile in roadMesh), its
    // foot 0.4 m under the road: the face stands flush with its outside
    const out = t.barrierAt(i) === 'stone' ? t.wallOffset(i) + 0.62 : w + 0.06;
    rows.push({ z: t.z[i], w, out, west: a.x < b.x ? a.y : b.y, east: a.x < b.x ? b.y : a.y });
  }
  if (rows.length < 8) return null;
  rows.sort((p, q) => p.z - q.z);
  const W = Math.max(...rows.map((r) => r.out));
  // the face rises to just under the parapet's foot (or the road's edge with no parapet)
  const under = rows.every((r) => r.out > r.w + 0.5) ? 0.38 : 0.06;
  const inner = Math.min(...rows.map((r) => r.w)) - 0.02;
  const z0 = rows[0].z, z1 = rows[rows.length - 1].z;
  const edge = (side: 'west' | 'east', z: number) => {
    let k = 0;
    while (k < rows.length - 2 && rows[k + 1].z < z) k++;
    const p = rows[k], q = rows[k + 1];
    const f = Math.min(1, Math.max(0, (z - p.z) / (q.z - p.z)));
    return p[side] + (q[side] - p[side]) * f;
  };
  // the two openings: from the water's edge at each bank to the pier in the middle
  const mid = (CHANNEL.z0 + CHANNEL.z1) / 2;
  const open: [number, number][] = [[CHANNEL.z0 + 0.5, mid - ARCHES.pier], [mid + ARCHES.pier, CHANNEL.z1 - 0.5]];
  const arc = (o: [number, number]) => {
    const half = (o[1] - o[0]) / 2, rise = ARCHES.crown - ARCHES.spring;
    const R = (half * half + rise * rise) / (2 * rise);
    return { c: (o[0] + o[1]) / 2, half, R, cy: ARCHES.crown - R };
  };
  const arcs = open.map(arc);
  const archY = (a: (typeof arcs)[number], z: number) => a.cy + Math.sqrt(Math.max(0, a.R * a.R - (z - a.c) ** 2));
  // the face in stretches: solid down to the foot, then over each opening down to its arch
  const stretches: { from: number; to: number; bottom: (z: number) => number }[] = [];
  let at = z0;
  for (const a of arcs) {
    stretches.push({ from: at, to: a.c - a.half, bottom: () => ARCHES.foot });
    stretches.push({ from: a.c - a.half, to: a.c + a.half, bottom: (z) => archY(a, z) });
    at = a.c + a.half;
  }
  stretches.push({ from: at, to: z1, bottom: () => ARCHES.foot });
  const pos: number[] = [], col: number[] = [];
  const FACE = new THREE.Color('#8e887b'), WETC = new THREE.Color('#5a554c'), VAULT = new THREE.Color('#58534b');
  const RING = [new THREE.Color('#a59f90'), new THREE.Color('#978f80')], KEY = new THREE.Color('#b4ac99');
  const c = new THREE.Color();
  const quad = (a: number[], b: number[], d: number[], e: number[], ca: THREE.Color, cb = ca, cd = cb, ce = ca) => {
    pos.push(...a, ...b, ...d, ...a, ...d, ...e);
    for (const k of [ca, cb, cd, ca, cd, ce]) col.push(k.r, k.g, k.b);
  };
  // stone darkens where the water wets it
  const tone = (y: number) => c.copy(FACE).lerp(WETC, 1 - Math.min(1, Math.max(0, (y - 0.1) / 0.9))).clone();
  const step = 0.5;
  for (const side of [-1, 1]) {
    const x = AXIS_X + side * W, key = side < 0 ? 'west' : 'east';
    for (const st of stretches) {
      const n = Math.max(1, Math.ceil((st.to - st.from) / step));
      for (let k = 0; k < n; k++) {
        const za = st.from + ((st.to - st.from) * k) / n, zb = st.from + ((st.to - st.from) * (k + 1)) / n;
        const ba = st.bottom(za), bb = st.bottom(zb), ta = edge(key, za) - under, tb = edge(key, zb) - under;
        if (ta <= ba && tb <= bb) continue;
        quad([x, ba, za], [x, bb, zb], [x, tb, zb], [x, ta, za], tone(ba), tone(bb), FACE, FACE);
      }
    }
    // the coping: stone from the road's edge out to the face, closing the gap under the parapet
    // (seen from above) and its hollow foot (seen from below)
    const xi = AXIS_X + side * inner;
    for (let k = 0, n = Math.ceil((z1 - z0) / step); k < n; k++) {
      const za = z0 + ((z1 - z0) * k) / n, zb = z0 + ((z1 - z0) * (k + 1)) / n;
      const ya = edge(key, za) - 0.03, yb = edge(key, zb) - 0.03;
      quad([xi, ya, za], [x, ya, za], [x, yb, zb], [xi, yb, zb], FACE);
      // the string course: a band standing proud along the parapet's foot
      if (under > 0.1) {
        const xo = x + side * 0.07, la = ya - 0.37, lb = yb - 0.37, ha = ya - 0.5, hb = yb - 0.5;
        quad([xo, ha, za], [xo, hb, zb], [xo, lb, zb], [xo, la, za], RING[0]);
        quad([x, la, za], [x, lb, zb], [xo, lb, zb], [xo, la, za], RING[0]);
        quad([x, ha, za], [x, hb, zb], [xo, hb, zb], [xo, ha, za], RING[1]);
      }
    }
    // the voussoirs: a ring of blocks 0.6 m deep standing a little proud of the face
    const xr = x + side * 0.08;
    for (const a of arcs) {
      const t0 = Math.asin(Math.min(1, a.half / a.R)), n = 13;
      for (let k = 0; k < n; k++) {
        const u0 = -t0 + (2 * t0 * k) / n, u1 = -t0 + (2 * t0 * (k + 1)) / n;
        const p = (u: number, r: number) => [xr, a.cy + Math.cos(u) * r, a.c + Math.sin(u) * r];
        const ring = k === (n - 1) / 2 ? KEY : RING[k % 2];
        quad(p(u0, a.R), p(u1, a.R), p(u1, a.R + 0.6), p(u0, a.R + 0.6), ring);
        // the ring's underside edge, back to the face
        quad([x, ...p(u0, a.R).slice(1)], [x, ...p(u1, a.R).slice(1)], p(u1, a.R), p(u0, a.R), ring);
      }
    }
  }
  // the vault under the road, and the pier's and banks' faces into each opening
  for (const a of arcs) {
    const za = a.c - a.half, zb = a.c + a.half, n = Math.ceil((zb - za) / step);
    for (let k = 0; k < n; k++) {
      const z = za + ((zb - za) * k) / n, z2 = za + ((zb - za) * (k + 1)) / n, ya = archY(a, z), yb = archY(a, z2);
      quad([AXIS_X - W, ya, z], [AXIS_X + W, ya, z], [AXIS_X + W, yb, z2], [AXIS_X - W, yb, z2], VAULT);
    }
    for (const z of [za, zb]) quad([AXIS_X - W, ARCHES.foot, z], [AXIS_X + W, ARCHES.foot, z], [AXIS_X + W, ARCHES.spring, z], [AXIS_X - W, ARCHES.spring, z], WETC, WETC, VAULT, VAULT);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'hump-arches';
  mesh.receiveShadow = true;
  return {
    object: mesh,
    dispose() {
      geo.dispose();
      material.dispose();
    },
  };
}
