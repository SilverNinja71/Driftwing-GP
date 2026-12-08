// The East Bay hills (CITY.md 10.2, ATMOSPHERE 5.4): a low blue-grey band of far hills across the
// bay, over bearings 20 to 165 degrees, as one camera-centred ring at 0.95 x the far plane (128
// segments, 256 triangles, 1 call). Its crest keeps the same angles on every preset; it writes depth
// so the sky never paints over it, and everything nearer covers it. At night it darkens and the far
// shore's lights twinkle along its foot, at the sea's horizon.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { smoothstep } from '../../../core/math';
import { nightOf } from './fog';

export const BAND = { from: 20, to: 165, segments: 128, foot: -0.3, radius: 0.95 } as const;
const DEG = Math.PI / 180;

/** The crest's height above the horizon (degrees) at a bearing (degrees clockwise from north). */
export function crest(b: number): number {
  return (1.9 + 0.45 * Math.sin((b - 20) * 0.061) + 0.2 * Math.sin((b - 20) * 0.173 + 1.3))
    * smoothstep(20, 30, b) * (1 - smoothstep(155, 165, b));
}

/** The band's radius for a far plane. */
export const bandRadius = (far: number) => BAND.radius * far;

/** The band around a camera at the origin: a foot row and a crest row, the crest at its angle. */
export function bandGeometry(far: number): THREE.BufferGeometry {
  const R = bandRadius(far), n = BAND.segments;
  const pos = new Float32Array((n + 1) * 2 * 3), be = new Float32Array((n + 1) * 2 * 2);
  for (let i = 0; i <= n; i++) {
    const b = BAND.from + ((BAND.to - BAND.from) * i) / n;
    const sx = Math.sin(b * DEG) * R, sz = -Math.cos(b * DEG) * R;
    const c = crest(b);
    // foot, then crest
    pos.set([sx, R * Math.tan(BAND.foot * DEG), sz, sx, R * Math.tan(c * DEG), sz], i * 6);
    be.set([b, 1, b, 0], i * 4);
  }
  const idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const f0 = i * 2, c0 = f0 + 1, f1 = f0 + 2, c1 = f0 + 3;
    // facing the camera at the centre
    idx.push(f0, f1, c0, f1, c1, c0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aBand', new THREE.BufferAttribute(be, 2));
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R * 1.01);
  return g;
}

const VERT_PARS = /* glsl */ `
attribute vec2 aBand; // bearing (deg), 1 on the foot
uniform float uHzFoot; // the foot's angle (deg): at the sea's horizon, never above -0.3
varying float vHzB;
varying vec3 vHzRel;`;

const VERT = /* glsl */ `
{
  if (aBand.y > 0.5) transformed.y = length(transformed.xz) * tan(radians(uHzFoot));
  vHzB = aBand.x;
  vHzRel = transformed;
}`;

const FRAG_PARS = /* glsl */ `
uniform vec3 uHzCol;
uniform vec3 uHzLight;   // the far shore's lights, already times night
uniform float uHzSea;    // the sea's horizon (deg)
uniform float uHzTime;
varying float vHzB;
varying vec3 vHzRel;
float hzHash(float n) { return fract(sin(n * 91.3458) * 47453.5453); }`;

const FRAG = /* glsl */ `
{
  float elev = degrees(atan(vHzRel.y, length(vHzRel.xz)));
  float above = elev - uHzSea;
  // a little haze toward the crest, a darker foot
  vec3 col = uHzCol * (0.93 + 0.1 * smoothstep(0.0, 2.2, above));
  float cell = floor(vHzB * 25.0);
  float h = hzHash(cell);
  // each light its own height above the waterline, so they read as a scattered shore, not a comb
  float tall = 0.06 + 0.19 * hzHash(cell + 41.0);
  float on = step(0.62, h) * (1.0 - smoothstep(0.0, tall, above)) * step(-0.02, above);
  col += uHzLight * on * (0.7 + 0.3 * sin(uHzTime * 3.0 + 6.28 * hzHash(cell + 17.0)));
  diffuseColor.rgb = col;
}`;

const DAY = new THREE.Color(0x5a6478), NIGHT = new THREE.Color(0x141526), LIGHT = new THREE.Color(0xffb870);

/** The camera's horizontal view: whether the band's bearings can be in it. */
export function bandInView(fwdX: number, fwdZ: number, halfFovDeg: number): boolean {
  const b = (((Math.atan2(fwdX, -fwdZ) / DEG) % 360) + 360) % 360;
  const reach = halfFovDeg + 4;
  if (b >= BAND.from - reach && b <= BAND.to + reach) return true;
  // wrapping past north
  return b - 360 >= BAND.from - reach;
}

export function horizonExtras(_track: Track, ctx: ExtrasContext): CityExtra[] {
  const far = ctx.preset.far;
  const geo = bandGeometry(far);
  const R = bandRadius(far);
  const uniforms = {
    uHzFoot: { value: BAND.foot as number },
    uHzCol: { value: new THREE.Color() },
    uHzLight: { value: new THREE.Color() },
    uHzSea: { value: 0 },
    uHzTime: { value: 0 },
  };
  const mat = new THREE.MeshBasicMaterial({ fog: false, depthWrite: true });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAG}`);
  };
  mat.customProgramCacheKey = () => 'bay-horizon-1';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'bay-east-hills';
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  const fwd = new THREE.Vector3();
  const day = new THREE.Color(), night = new THREE.Color();
  return [{
    object: mesh,
    update(time: number, atm: Atmosphere, camera: THREE.Camera) {
      camera.getWorldPosition(mesh.position);
      mesh.updateMatrix();
      camera.getWorldDirection(fwd);
      const cam = camera as THREE.PerspectiveCamera;
      const half = cam.isPerspectiveCamera ? Math.atan(Math.tan((cam.fov * DEG) / 2) * cam.aspect) / DEG : 90;
      mesh.visible = bandInView(fwd.x, fwd.z, half);
      if (!mesh.visible) return;
      const n = nightOf(atm.lights);
      day.copy(atm.fogColor).lerp(DAY, 0.45);
      night.copy(atm.fogColor).lerp(NIGHT, 0.6);
      uniforms.uHzCol.value.copy(day).lerp(night, n);
      uniforms.uHzLight.value.copy(LIGHT).multiplyScalar(1.4 * n);
      // the sea's horizon dips as the camera climbs: the foot follows it so the band never floats
      const sea = -Math.atan(Math.max(0, mesh.position.y) / R) / DEG;
      uniforms.uHzSea.value = sea;
      uniforms.uHzFoot.value = Math.min(BAND.foot, sea - 0.3);
      uniforms.uHzTime.value = time;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  }];
}
