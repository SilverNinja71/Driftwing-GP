// The horizon ring (CITY.md 10.3, ATMOSPHERE 5.4): one open ring of 128 quads (256 triangles, one
// draw) at 0.94 of the far plane, centred on the camera every frame, that covers the terrain's edge
// with low land and, while the engine has no 'ridge' backdrop (E3), carries the snowy Sierra in the
// north-west to north-north-east. Its strip texture holds the land below the crest (alpha), snow,
// shading and the Sierra's mask; the shader mixes the ring's own colour with the fog colour seen
// in each direction, so the ring always sits in the air. Drawn after the sky (-10) and a backdrop
// (-9), depth test on, depth write off, no scene fog: anything nearer (terrain, buildings) hides it.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Atmosphere } from '../../../render/tod';
import { sunSideGLSL } from '../../../render/shaderChunks';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { RING_CREST, MADRID_ALPENGLOW } from '../sky';

/** quads round the ring */
export const RING_QUADS = 128;
/** the ring's radius as a share of the camera's far plane */
export const RING_FAR = 0.94;
const DEG = Math.PI / 180;

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const wrap = (b: number) => ((b % 360) + 360) % 360;

/** The Sierra's share at a bearing: 0 outside 299 -> 34, easing in over its first and last 9 deg. */
export function sierraMask(bearing: number): number {
  const s = RING_CREST.sierra;
  const span = wrap(s.to - s.from); // 95
  const f = wrap(bearing - s.from) / span;
  if (f > 1) return 0;
  return smooth(0, 0.1, f) * smooth(1, 0.9, f);
}

/** The Sierra's own crest at a bearing (deg): six or seven summits between 5.5 and 9 deg. */
function sierraCrest(bearing: number): number {
  const s = RING_CREST.sierra;
  const f = wrap(bearing - s.from) / wrap(s.to - s.from);
  const T = Math.PI * 2;
  let p = 0.5 + 0.5 * Math.sin(f * T * 3.3 + 1.3) * Math.cos(f * T * 1.2 + 0.4) + 0.15 * Math.sin(f * T * 11 + 0.7);
  // the high range sits a little west of the middle, as seen from the city
  p += 0.18 * Math.exp(-(((f - 0.42) / 0.16) ** 2)) - 0.1;
  p = Math.min(1, Math.max(0, p));
  const c = s.crest[0] + (s.crest[1] - s.crest[0]) * p;
  // jagged small summits and saddles, kept inside the 5.5-9 deg band
  const jag = 0.22 * Math.sin(f * T * 23 + 2.1) * Math.sin(f * T * 7 + 0.3) + 0.12 * Math.sin(f * T * 47 + 1.1);
  return Math.min(s.crest[1], Math.max(s.crest[0], c + jag));
}

/** The land's crest without the Sierra (deg above the camera's horizon), from RING_CREST's table. */
function landCrestRaw(bearing: number): number {
  const b = wrap(bearing);
  for (const seg of RING_CREST.segments) {
    const bb = b < seg.from ? b + 360 : b;
    if (bb < seg.from || bb >= seg.to) continue;
    const t = (bb - seg.from) / (seg.to - seg.from);
    let c = seg.a + (seg.b - seg.a) * t;
    if (seg.hill) c = Math.max(c, seg.hill.deg * Math.exp(-(((bb - seg.hill.at) / 7) ** 2)));
    // gentle undulation so the line is never ruled straight
    return c + 0.12 * Math.sin(b * 0.21 + 0.4) + 0.07 * Math.sin(b * 0.83 + 2.0);
  }
  return RING_CREST.segments[0].a;
}

/** The land's crest, its table steps softened over +-2.5 deg. */
export function landCrest(bearing: number): number {
  let s = 0;
  for (let k = -5; k <= 5; k++) s += landCrestRaw(bearing + k * 0.5);
  return s / 11;
}

/** The ring's crest at a bearing (deg from north, clockwise): the land, and the Sierra over it. */
export function ringCrest(bearing: number): number {
  const land = landCrest(bearing);
  const m = sierraMask(bearing);
  return m > 0 ? Math.max(land, land + (sierraCrest(bearing) - land) * m) : land;
}

/** A cheap hash of an integer cell, 0..1. */
const hash1 = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** How far the snow runs down a gully at a bearing (deg): narrow, irregular V-shaped fingers. */
function gullyAt(b: number): number {
  const w = 1.4, cell = Math.floor(b / w), f = b / w - cell;
  const at = 0.25 + 0.5 * hash1(cell), width = 0.08 + 0.14 * hash1(cell + 17);
  const v = Math.max(0, 1 - Math.abs(f - at) / width);
  return v * v * (0.3 + 0.7 * hash1(cell + 41));
}

/** Where the Sierra's snow starts (deg): its top quarter, ragged, lower down the gullies. */
function snowLine(bearing: number, crest: number): number {
  const rag = 0.22 * Math.sin(bearing * 0.9 + 1) * Math.sin(bearing * 0.37) + 0.12 * Math.sin(bearing * 2.3 + 0.4) + 0.06 * Math.sin(bearing * 5.7);
  return crest * 0.75 + rag - 1.1 * gullyAt(bearing);
}

/** The highest crest over the bearings a column's two quads span, plus the margin above it. */
function columnTop(j: number): number {
  const step = 360 / RING_QUADS;
  let top = -90;
  for (let b = (j - 1) * step; b <= (j + 1) * step; b += 0.25) top = Math.max(top, ringCrest(b));
  return top + RING_CREST.over;
}

/** tan of the strip's lowest and highest angles (the strip's v runs linearly in tan between them) */
export function stripRange(): [number, number] {
  let top = -90;
  for (let j = 0; j <= RING_QUADS; j++) top = Math.max(top, columnTop(j));
  return [Math.tan(RING_CREST.under * DEG), Math.tan(top * DEG)];
}

/** The ring at unit radius round the origin: 129 columns of two vertices (bearing b at
 *  (sin b, y, -cos b)), each top at tan(crest + 2.5 deg), each foot at tan(-3 deg). */
export function ringGeometry(): THREE.BufferGeometry {
  const [t0, t1] = stripRange();
  const cols = RING_QUADS + 1;
  const pos = new Float32Array(cols * 2 * 3);
  const uv = new Float32Array(cols * 2 * 2);
  const idx: number[] = [];
  for (let j = 0; j < cols; j++) {
    const b = (j / RING_QUADS) * 360 * DEG;
    const sx = Math.sin(b), sz = -Math.cos(b);
    const top = Math.tan(columnTop(j) * DEG);
    pos.set([sx, t0, sz, sx, top, sz], j * 6);
    uv.set([j / RING_QUADS, 0, j / RING_QUADS, (top - t0) / (t1 - t0)], j * 4);
    if (j < RING_QUADS) {
      const a = j * 2, c = a + 2;
      idx.push(a, a + 1, c, c, a + 1, c + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Paints the skyline strip (Tier 1: the land only): per texel, alpha is land coverage under the
 *  crest (anti-aliased), red the Sierra's snow, green a 0..1 shade (ribs and gullies), blue the
 *  Sierra's mask. Columns run with bearing from north, rows up from -3 deg linearly in tan. */
export function paintStrip(w: number, h: number): Uint8Array {
  const [t0, t1] = stripRange();
  const data = new Uint8Array(w * h * 4);
  const rowAng = new Float32Array(h);
  for (let r = 0; r < h; r++) rowAng[r] = Math.atan(t0 + ((r + 0.5) / h) * (t1 - t0)) / DEG;
  const px = rowAng[1] - rowAng[0];
  for (let c = 0; c < w; c++) {
    const b = ((c + 0.5) / w) * 360;
    const crest = ringCrest(b);
    const m = sierraMask(b);
    const snow = snowLine(b, crest);
    const ribs = 0.5 + 0.5 * Math.sin(b * 0.8 + 1.7 * Math.sin(b * 0.23));
    const gully = gullyAt(b);
    for (let r = 0; r < h; r++) {
      const a = rowAng[r];
      const cover = Math.min(1, Math.max(0, (crest - a) / px + 0.5));
      const up = Math.min(1, Math.max(0, a / Math.max(crest, 0.5)));
      const sn = m * smooth(snow - 0.15, snow + 0.1, a);
      const shade = 0.42 + 0.38 * ribs * (0.4 + 0.6 * up) - 0.22 * gully * m + 0.12 * up;
      const o = (r * w + c) * 4;
      data[o] = Math.round(255 * sn);
      data[o + 1] = Math.round(255 * Math.min(1, Math.max(0, shade)));
      data[o + 2] = Math.round(255 * m);
      data[o + 3] = Math.round(255 * cover);
    }
  }
  return data;
}

/** The ring land's own colour and its share against the fog (CITY.md 10.3): #8a8070 at 0.25 by
 *  day, #4a3e5e at 0.35 at dusk, #141428 at 0.35 at night, eased by the sun's height (dusk from
 *  8 deg up to the horizon, night from 6 to 14 deg below it). Writes the colour, returns the share. */
const DAY = new THREE.Color(RING_CREST.day[0]), DUSK = new THREE.Color(RING_CREST.dusk[0]), NIGHT = new THREE.Color(RING_CREST.night[0]);
export function ringTone(sunY: number, out: THREE.Color): number {
  const e = Math.asin(Math.max(-1, Math.min(1, sunY))) / DEG;
  const dusk = smooth(8, 0, e), night = smooth(-6, -14, e);
  out.copy(DAY).lerp(DUSK, dusk).lerp(NIGHT, night);
  const k0 = RING_CREST.day[1], k1 = RING_CREST.dusk[1], k2 = RING_CREST.night[1];
  return k0 + (k1 - k0) * dusk + (k2 - k1) * night;
}

const vert = /* glsl */ `
varying vec2 vUv;
varying vec3 vDir;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vDir = wp.xyz - cameraPosition;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const frag = /* glsl */ `
uniform sampler2D uStrip;
uniform vec3 uFog, uFogSun, uSunDir, uGlowC, uBase, uRock, uSnow;
uniform float uK, uKRock, uKSnow;
varying vec2 vUv;
varying vec3 vDir;
${sunSideGLSL}
void main() {
  vec4 s = texture2D(uStrip, vUv);
  float fw = max(fwidth(s.a), 0.02);
  float a = smoothstep(0.5 - fw, 0.5 + fw, s.a);
  if (a < 0.01) discard;
  vec3 d = normalize(vDir);
  // the fog's colour in this direction, as the engine's height fog paints distant land
  vec3 fogc = mix(uFog, uFogSun, dwSunSide(d, uSunDir)) + uGlowC * pow(max(dot(d, uSunDir), 0.0), 8.0);
  vec3 land = mix(fogc, uBase * (0.85 + 0.3 * s.g), uK);
  vec3 rock = mix(fogc, uRock * (0.55 + 0.9 * s.g), uKRock);
  vec3 snow = mix(fogc, uSnow * (0.78 + 0.35 * s.g), uKSnow);
  vec3 col = mix(land, mix(rock, snow, s.r), s.b);
  gl_FragColor = vec4(col, a);
}`;

/** The horizon ring as a CityExtra (one mesh, one draw). */
export function horizon(track: Track, ctx: ExtrasContext): CityExtra[] {
  void track;
  const low = ctx.preset.name === 'low';
  const w = low ? 2048 : 4096, h = low ? 128 : 256;
  const tex = new THREE.DataTexture(paintStrip(w, h), w, h, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  const geo = ringGeometry();
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag,
    transparent: true, depthWrite: false, depthTest: true, fog: false, side: THREE.DoubleSide,
    uniforms: {
      uStrip: { value: tex },
      uFog: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uGlowC: { value: new THREE.Color() },
      uBase: { value: new THREE.Color() }, uRock: { value: new THREE.Color() }, uSnow: { value: new THREE.Color() },
      uK: { value: 0.25 }, uKRock: { value: 0.42 }, uKSnow: { value: 0.55 },
    },
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'madrid-horizon-ring';
  mesh.renderOrder = -8;
  mesh.frustumCulled = false;

  const u = mat.uniforms;
  const base = u.uBase.value as THREE.Color, rock = u.uRock.value as THREE.Color, snow = u.uSnow.value as THREE.Color;
  const glowC = u.uGlowC.value as THREE.Color;
  const ROCK = new THREE.Color('#46506a'), SNOW = new THREE.Color('#eef2fa'), ALPEN = new THREE.Color(MADRID_ALPENGLOW);
  const MOON = new THREE.Color('#2a3150');
  const fallbackFar = ctx.preset.far;

  return [{
    object: mesh,
    update(_time: number, atm: Atmosphere, camera: THREE.Camera) {
      const e = camera.matrixWorld.elements;
      mesh.position.set(e[12], e[13], e[14]);
      const cam = camera as THREE.PerspectiveCamera;
      mesh.scale.setScalar(RING_FAR * (cam.isPerspectiveCamera ? cam.far : fallbackFar));
      const sy = atm.sunDir.y;
      u.uFog.value.copy(atm.fogColor);
      u.uFogSun.value.copy(atm.fogSun);
      u.uSunDir.value.copy(atm.sunDir);
      // the world's own sun glow in the haze (World.update)
      glowC.copy(atm.sunColor).multiplyScalar(0.12 * atm.glow * smooth(-0.06, 0.04, sy));
      u.uK.value = ringTone(sy, base);
      // the Sierra: blue-grey rock and snow lit by the sun, pink as it sets, faint under the moon
      const day = smooth(-0.02, 0.12, sy) * (1 - 0.7 * atm.cloudCover);
      const alp = smooth(-0.07, -0.005, sy) * (1 - smooth(0.03, 0.12, sy));
      const dark = 1 - smooth(-0.12, -0.02, sy);
      rock.copy(ROCK).multiplyScalar(0.25 + 0.75 * day).lerp(base, dark);
      snow.copy(SNOW).lerp(atm.sunColor, 0.25 * day).multiplyScalar(0.3 + 0.95 * day).lerp(ALPEN, 0.6 * alp).lerp(MOON, dark);
      u.uKSnow.value = 0.5 + 0.12 * day;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  }];
}
