// The bay city's glow batch (`bay-glow`, CITY.md section 3.2): one InstancedMesh of quads for every
// light in the city, shared by every module through glowFor(track). Halos face the camera; pools
// lie on the road's plane, 3 cm up; blinking halos flash on their own period and phase. Additive,
// depth-tested, no depth write, fogged, faded by uNight and hidden while uNight < 0.01, so it costs
// nothing by day. The lights are uploaded on the batch's first update, so the order in which
// modules add them doesn't matter.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { LOOK } from './materials';

export const GLOW_CAPACITY = 4096;
/** kinds (instance attribute iB.w) */
export const GLOW_HALO = 0, GLOW_POOL = 1, GLOW_BLINK = 2;

const _c = new THREE.Color();

/**
 * The pool quad's world position for a corner (u, v in -1..1: u across, v along): the CPU replica
 * of the vertex shader. Along = (sin yaw, cos yaw) tilted up by pitch; across = the horizontal
 * right, (-cos yaw, sin yaw) (the track's right), tilted up by roll and squared to along; the
 * pool sits 3 cm up the plane's normal.
 */
export function poolCorner(x: number, y: number, z: number, radius: number, yaw: number, stretch: number, pitch: number, roll: number, u: number, v: number, out: THREE.Vector3): THREE.Vector3 {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), sr = Math.sin(roll), cr = Math.cos(roll);
  const ax = sy * cp, ay = sp, az = cy * cp;
  let rx = -cy * cr, ry = sr, rz = sy * cr;
  const d = rx * ax + ry * ay + rz * az;
  rx -= d * ax; ry -= d * ay; rz -= d * az;
  const rl = Math.hypot(rx, ry, rz); rx /= rl; ry /= rl; rz /= rl;
  // normal = across x along (points up when both are near horizontal)
  let nx = ry * az - rz * ay, ny = rz * ax - rx * az, nz = rx * ay - ry * ax;
  if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
  const lu = u * radius, lv = v * radius * stretch;
  return out.set(x + rx * lu + ax * lv + nx * 0.03, y + ry * lu + ay * lv + ny * 0.03, z + rz * lu + az * lv + nz * 0.03);
}

const VERT = /* glsl */ `
attribute vec4 iA; // xyz position, w size (halo) or radius (pool)
attribute vec4 iB; // rgb colour (linear), w kind
attribute vec4 iC; // blink period, on-time, phase
attribute vec4 iD; // pool yaw, stretch, pitch, roll
uniform float uTime;
varying vec2 vQ;
varying vec3 vCol;
varying float vFogDepth;
varying float vFade;
varying float vPool;
void main() {
  vQ = position.xy * 2.0;
  vPool = step(0.5, iB.w) * step(iB.w, 1.5);
  vCol = iB.rgb;
  float kind = iB.w;
  float on = 1.0;
  if (kind > 1.5) on = step(mod(uTime + iC.z, iC.x), iC.y);
  vec4 mv;
  if (kind > 0.5 && kind < 1.5) {
    float sy = sin(iD.x), cy = cos(iD.x), sp = sin(iD.z), cp = cos(iD.z), sr = sin(iD.w), cr = cos(iD.w);
    vec3 a = vec3(sy * cp, sp, cy * cp);
    vec3 r = vec3(-cy * cr, sr, sy * cr);
    r = normalize(r - dot(r, a) * a);
    vec3 n = cross(r, a);
    n *= sign(n.y + 1e-6);
    vec3 wp = iA.xyz + r * vQ.x * iA.w + a * vQ.y * iA.w * iD.y + n * 0.03;
    mv = viewMatrix * vec4(wp, 1.0);
    vFade = 1.0 - smoothstep(200.0, 250.0, -mv.z);
  } else {
    mv = viewMatrix * vec4(iA.xyz, 1.0);
    mv.xy += vQ * iA.w * 0.5;
    vFade = 1.0;
  }
  vFade *= on;
  vFogDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
  if (vFade < 0.001) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}
`;

const FRAG = /* glsl */ `
uniform float uNight;
varying vec2 vQ;
varying vec3 vCol;
varying float vFogDepth;
varying float vFade;
varying float vPool;
#ifdef USE_FOG
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif
void main() {
  float r2 = dot(vQ, vQ);
  if (r2 > 1.0) discard;
  float core = exp(-r2 * 7.0);
  float soft = (1.0 - r2) * (1.0 - r2);
  // pools: a soft wash on the road; halos: a bright core in a soft glow
  float a = mix(core * 0.9 + soft * 0.35, soft * 0.28, vPool) * vFade * uNight;
  float ff = 0.0;
#ifdef USE_FOG
  #ifdef FOG_EXP2
    ff = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth * 0.6);
  #else
    ff = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
#endif
  gl_FragColor = vec4(vCol * a * (1.0 - ff * 0.85), 1.0);
}
`;

/** The glow batch of one track. */
export class Glow {
  count = 0;
  readonly a = new Float32Array(GLOW_CAPACITY * 4);
  readonly b = new Float32Array(GLOW_CAPACITY * 4);
  readonly c = new Float32Array(GLOW_CAPACITY * 4);
  readonly d = new Float32Array(GLOW_CAPACITY * 4);
  /** lights refused once the batch was full */
  dropped = 0;
  private mesh: THREE.InstancedMesh | null = null;
  private uploaded = -1;

  private slot(x: number, y: number, z: number, size: number, colour: THREE.ColorRepresentation, kind: number): number {
    if (this.count >= GLOW_CAPACITY) { this.dropped++; return -1; }
    const i = this.count++;
    _c.set(colour);
    this.a.set([x, y, z, size], i * 4);
    this.b.set([_c.r, _c.g, _c.b, kind], i * 4);
    return i;
  }

  /** A camera-facing halo, `size` metres across; with `blink`, it flashes `on` seconds in every
   *  `period`, offset by `phase` seconds. */
  halo(x: number, y: number, z: number, size: number, colour: THREE.ColorRepresentation, blink?: { period: number; on: number; phase: number }): void {
    const i = this.slot(x, y, z, size, colour, blink ? GLOW_BLINK : GLOW_HALO);
    if (i < 0) return;
    if (blink) this.c.set([blink.period, blink.on, blink.phase, 0], i * 4);
  }

  /** A pool of light on the road's plane, 3 cm up: `radius` across, `stretch` times that along
   *  yaw's heading (sin yaw, cos yaw); pitch tilts the along axis up, roll the across axis. */
  pool(x: number, y: number, z: number, radius: number, colour: THREE.ColorRepresentation, yaw: number, stretch: number, pitch = 0, roll = 0): void {
    const i = this.slot(x, y, z, radius, colour, GLOW_POOL);
    if (i < 0) return;
    this.d.set([yaw, stretch, pitch, roll], i * 4);
  }

  /** The batch's extra: one InstancedMesh, uploaded on its first update, hidden by day. */
  extra(ctx: ExtrasContext): CityExtra {
    void ctx;
    const geo = new THREE.InstancedBufferGeometry();
    const q = new THREE.PlaneGeometry(1, 1);
    geo.setAttribute('position', q.getAttribute('position'));
    geo.setIndex(q.getIndex());
    const attrs = [
      new THREE.InstancedBufferAttribute(this.a, 4), new THREE.InstancedBufferAttribute(this.b, 4),
      new THREE.InstancedBufferAttribute(this.c, 4), new THREE.InstancedBufferAttribute(this.d, 4),
    ];
    geo.setAttribute('iA', attrs[0]); geo.setAttribute('iB', attrs[1]); geo.setAttribute('iC', attrs[2]); geo.setAttribute('iD', attrs[3]);
    const mat = new THREE.ShaderMaterial({
      name: 'bay-glow',
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uNight: { value: 0 } }]),
      vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, fog: true,
      side: THREE.DoubleSide,
    });
    // share the look's uniforms (merge copied them)
    mat.uniforms.uTime = LOOK.uTime;
    mat.uniforms.uNight = LOOK.uNight;
    const mesh = new THREE.InstancedMesh(geo, mat, GLOW_CAPACITY);
    mesh.name = 'bay-glow';
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.castShadow = false; mesh.receiveShadow = false;
    mesh.renderOrder = 5;
    this.mesh = mesh;
    return {
      object: mesh,
      update: () => {
        if (this.uploaded !== this.count) {
          this.uploaded = this.count;
          mesh.count = this.count;
          for (const at of attrs) { at.needsUpdate = true; at.addUpdateRange(0, this.count * 4); }
        }
        mesh.visible = this.count > 0 && LOOK.uNight.value >= 0.01;
      },
      dispose: () => {
        geo.dispose(); q.dispose(); mat.dispose();
        if (glows.get(this.track!) === this) glows.delete(this.track!);
        this.mesh = null;
      },
    };
  }

  /** the track this batch belongs to */
  track: Track | null = null;
}

const glows = new WeakMap<Track, Glow>();

/** The track's glow batch (made on first use). */
export function glowFor(track: Track): Glow {
  let g = glows.get(track);
  if (!g) { g = new Glow(); g.track = track; glows.set(track, g); }
  return g;
}

/** Start a fresh batch for the track (lookExtras calls it before any module adds lights). */
export function resetGlow(track: Track): Glow {
  const g = new Glow(); g.track = track; glows.set(track, g);
  return g;
}
