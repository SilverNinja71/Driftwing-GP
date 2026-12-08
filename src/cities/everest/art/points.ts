// The points system (CITY.md 7.8, ATMOSPHERE 8): one additive points draw holding the Blue
// Cathedral's ice crystals and the climbers' headlamps on the icefall. The glints, drips and birds
// are Tier 2.
//   ice crystals  0 / 300 / 500 / 800, drifting 0.2 m/s in the cathedral, lit turquoise; shown only
//                 near the cave (they are inside it), so this extra stays visible while the cave hides
//                 the outside, and the headlamps go dark instead
//   headlamps     8 / 14 / 14 / 20 in a chain up the icefall at (-40, -2230), r 160: #e8f2ff at
//                 radiance 3 x lights, climbing 0.15 m/s, each blinking off for 0.4 s now and then

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { CAVE_VIEW, shellHalfWidth, shellHeight } from '../tunnel';
import { groundHeight } from '../terrain';
import { LM, TUNNEL } from '../places';
import { sprintPoint } from './weather';

const presetIndex = (name: string) => (name === 'low' ? 0 : name === 'medium' ? 1 : name === 'high' ? 2 : 3);

export const CRYSTAL_COUNTS = [0, 300, 500, 800];
export const HEADLAMP_COUNTS = [8, 14, 14, 20];
/** The icefall the climbers are on (ATMOSPHERE 8). */
export const ICEFALL = { x: -40, z: -2230, r: 160 } as const;
/** The climbers' line up the icefall (x, z), from its foot to its top. */
const ROUTE: [number, number][] = [[10, -2095], [-25, -2150], [5, -2210], [-45, -2265], [-20, -2320], [-70, -2365]];
/** Show the crystals only with the camera this near the cathedral (m): they are inside the mountain. */
export const CRYSTAL_NEAR: [number, number] = [300, 450];

/** How many of each set a preset draws. */
export function pointCounts(preset: string) {
  const i = presetIndex(preset);
  return { crystals: CRYSTAL_COUNTS[i], headlamps: HEADLAMP_COUNTS[i] };
}

/** The headlamps' places along the climbers' line: (x, y, z) and the way up (dx, dy, dz). */
export function headlampSpots(n: number): number[][] {
  const seg: number[] = [0];
  for (let i = 1; i < ROUTE.length; i++) seg.push(seg[i - 1] + Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][1] - ROUTE[i - 1][1]));
  const total = seg[seg.length - 1];
  const out: number[][] = [];
  for (let k = 0; k < n; k++) {
    // climbers in ropes of two, the ropes spread up the line
    const rope = Math.floor(k / 2), u = Math.min(total - 1, ((rope + 0.5) / Math.ceil(n / 2)) * total + (k % 2) * 6);
    let i = 1;
    while (i < seg.length - 1 && seg[i] < u) i++;
    const f = (u - seg[i - 1]) / (seg[i] - seg[i - 1]);
    const [ax, az] = ROUTE[i - 1], [bx, bz] = ROUTE[i];
    const x = ax + (bx - ax) * f, z = az + (bz - az) * f;
    const y = groundHeight(x, z) + 1.6;
    let dx = bx - ax, dz = bz - az;
    const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    const dy = (groundHeight(x + dx * 10, z + dz * 10) - groundHeight(x, z)) / 10;
    const m = Math.hypot(1, dy);
    out.push([x, y, z, dx / m, dy / m, dz / m]);
  }
  return out;
}

const vert = /* glsl */ `
attribute vec3 aDir;
attribute vec2 aSet; // kind (0 crystal, 1 headlamp), seed
uniform float uTime, uFocal, uLamp, uCrystal;
varying vec3 vCol;
varying float vA;
float hash(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  vec3 p = position;
  float seed = aSet.y;
  if (aSet.x < 0.5) {
    // a crystal: a slow wander, 0.2 m/s
    p += vec3(sin(uTime * 0.067 + seed * 6.3), 0.5 * sin(uTime * 0.05 + seed * 9.1), cos(uTime * 0.061 + seed * 4.7)) * 3.0;
    float tw = 0.55 + 0.45 * sin(uTime * (1.3 + seed * 2.0) + seed * 40.0);
    vCol = vec3(0.35, 0.9, 1.0) * (0.5 + 1.5 * tw);
    vA = uCrystal;
  } else {
    // a headlamp: climbing 0.15 m/s along its line, round again every 24 m
    float u = mod(uTime * 0.15 + seed * 24.0, 24.0);
    p += aDir * u;
    float slot = floor(uTime / 0.4 + seed * 17.0);
    float on = step(0.06, hash(slot * 1.7 + seed * 131.0));
    vCol = vec3(0.91, 0.95, 1.0) * 3.0;
    vA = uLamp * on * smoothstep(0.0, 1.5, u) * smoothstep(24.0, 22.5, u);
  }
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float d = max(-mv.z, 0.1);
  // crystals 6 cm, at least 1.2 px; headlamps 3 px, a little bigger near
  gl_PointSize = aSet.x < 0.5 ? clamp(0.06 * uFocal / d, 1.2, 4.0) : clamp(0.4 * uFocal / d, 3.5, 6.0);
}`;

const frag = /* glsl */ `
varying vec3 vCol;
varying float vA;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float a = (1.0 - smoothstep(0.2, 1.0, length(c))) * vA;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vCol * a, 1.0);
}`;

export function pointsExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  void track;
  const { crystals, headlamps } = pointCounts(ctx.preset.name);
  const n = crystals + headlamps;
  if (!n) return [];
  const pos = new Float32Array(n * 3), dir = new Float32Array(n * 3), set = new Float32Array(n * 2);
  let r = 4242;
  const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const [from, to] = [TUNNEL.sections[1].from, TUNNEL.sections[1].to];
  for (let i = 0; i < crystals; i++) {
    const s = from + rnd() * (to - from);
    const [x, y, z, tx, tz] = sprintPoint(s);
    // inside the shell when P2's section is known, else a conservative box
    const hw = shellHalfWidth(s) > 0 ? shellHalfWidth(s) * 0.8 : 28;
    const hh = shellHeight(s) > 0 ? shellHeight(s) * 0.8 : 30;
    const lat = (rnd() * 2 - 1) * hw;
    pos.set([x - tz * lat, y + 2 + rnd() * (hh - 2), z + tx * lat], i * 3);
    set.set([0, rnd()], i * 2);
  }
  headlampSpots(headlamps).forEach((h, k) => {
    const i = crystals + k;
    pos.set([h[0], h[1], h[2]], i * 3);
    dir.set([h[3], h[4], h[5]], i * 3);
    set.set([1, rnd()], i * 2);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
  geometry.setAttribute('aSet', new THREE.BufferAttribute(set, 2));
  geometry.computeBoundingSphere();
  const material = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uFocal: { value: 600 }, uLamp: { value: 0 }, uCrystal: { value: 0 } },
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'everest-points';
  points.frustumCulled = false;
  points.renderOrder = 4;
  const u = material.uniforms;
  const size = new THREE.Vector2();
  const cave = LM.cathedral;
  return [{
    object: points,
    update(time, a, camera) {
      u.uTime.value = time % 2000;
      // the headlamps belong to the outside: dark while the cave hides it, and by day
      u.uLamp.value = CAVE_VIEW.hideOutside ? 0 : a.lights;
      const p = camera.position;
      u.uCrystal.value = crystals ? 1 - THREE.MathUtils.smoothstep(Math.hypot(p.x - cave.x, p.z - cave.z), CRYSTAL_NEAR[0], CRYSTAL_NEAR[1]) : 0;
      points.visible = u.uLamp.value > 0.004 || u.uCrystal.value > 0.004;
      const cam = camera as THREE.PerspectiveCamera;
      if (ctx.renderer && cam.isPerspectiveCamera) {
        ctx.renderer.getDrawingBufferSize(size);
        u.uFocal.value = size.y / (2 * Math.tan((cam.fov * Math.PI) / 360));
      }
    },
    dispose() { geometry.dispose(); material.dispose(); },
  }];
}
