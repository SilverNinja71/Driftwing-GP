// Road surface, shoulders, barriers, wing gates, checkpoint flags and start/finish markers.

import * as THREE from 'three';
import { buildShadowProxies } from './shadowProxy';
import { viewCull } from './viewCull';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Track, BarrierKind, Theme } from './track';
import type { CityKit } from '../cities/types';
import { worldUniforms } from './terrainMesh';
import { worldNormalGLSL } from '../render/shaderChunks';
import { canvasTexture } from '../render/textures';
import { cityOf } from '../cities';
import { buildGantry, setStartLights, type GantryBand, type GantryKind } from './gantry';
import { buildRoadEnd } from './roadEnd';

export interface RoadBuild {
  group: THREE.Group;
  gateBarriers: THREE.Mesh[]; // one per wing gate (holographic barrier)
  gateUniforms: { uOpen: { value: number }; uRaise: { value: number }; uTime: { value: number } }[];
  /** checkpoint flags and gantries: each holder's userData.bands are what block replay cameras */
  checkpointMarkers: THREE.Object3D[];
  materials: THREE.Material[];
  /** Set the start lights from the race clock (negative during the countdown). */
  startLights(t: number): void;
  /** Per frame, before drawing: leave out the stretches of road and barrier off screen. */
  update?(camera: THREE.Camera): void;
  dispose(): void;
}

export const roadUniforms = {
  uLampSpacing: { value: 0 },
};

const tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1);
const tmpBox = new THREE.Box3();

/** The matrix three.js gives a mesh standing at (x, y, z) turned by rotY about the vertical, so a
 *  part baked into a merged mesh (and its replay band) matches the mesh it replaces. */
export function placeAt(x: number, y: number, z: number, rotY = 0) {
  return new THREE.Matrix4().compose(tmpP.set(x, y, z), tmpQ.setFromEuler(tmpE.set(0, rotY, 0)), ONE);
}

/** The band a part placed by m blocks replay cameras by: its box turned into the world, 0.2 m bigger
 *  all round, as makePlanner measures a mesh of its own. */
export function partBand(geo: THREE.BufferGeometry, m: THREE.Matrix4): GantryBand {
  if (!geo.boundingBox) geo.computeBoundingBox();
  const b = tmpBox.copy(geo.boundingBox!).applyMatrix4(m);
  const r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 + 0.2;
  return { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, r, y0: b.min.y - 0.2, y1: b.max.y + 0.2 };
}

/** One mesh for many static parts that share a material and shadow flags (a draw call for all). */
/**
 * A sheet that shows from both sides, built as a second set of faces turned the other way rather than
 * with a two-sided material: SSAO's normal pass draws every mesh one-sided, so a two-sided material's
 * back face would be missing there, and High would shade it with the ambient occlusion behind it.
 */
export function twoSided(geo: THREE.BufferGeometry) {
  const back = geo.clone();
  const n = back.getAttribute('normal');
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  const idx = back.getIndex()!;
  for (let i = 0; i < idx.count; i += 3) {
    const b = idx.getX(i + 1);
    idx.setX(i + 1, idx.getX(i + 2));
    idx.setX(i + 2, b);
  }
  const both = mergeGeometries([geo, back])!;
  geo.dispose();
  back.dispose();
  return both;
}

function mergedMesh(parts: THREE.BufferGeometry[], material: THREE.Material, name: string) {
  const mesh = new THREE.Mesh(mergeGeometries(parts)!, material);
  parts.forEach((g) => g.dispose());
  mesh.name = name;
  return mesh;
}

/** A city's road surface (CityKit.road) as the road shader's uniforms; absent, today's asphalt, lines and kerbs. */
export function roadLook(r?: CityKit['road']) {
  return {
    uRoadColour: { value: r ? new THREE.Color(r.colour) : new THREE.Color().setRGB(0.078, 0.078, 0.082) },
    uRoadLines: { value: r?.lines === false ? 0 : 1 },
    uRoadKerbs: { value: r?.kerbs === false ? 0 : 1 },
    uRoadRuts: { value: new THREE.Color(r?.ruts ?? 0) },
    uRoadRutK: { value: r?.ruts ? 1 : 0 },
    uRoadVerge: { value: r?.verge ? new THREE.Color(r.verge) : new THREE.Color().setRGB(0.3, 0.27, 0.23) },
  };
}

function roadMaterial(look = roadLook()) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, worldUniforms, roadUniforms, look);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aRoad;\nvarying vec4 vRoad;\nvarying vec3 vWPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRoad = aRoad;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uNoise; uniform sampler2D uDetail; uniform float uWet; uniform float uLights; uniform float uLampSpacing;
uniform vec3 uRoadColour; uniform float uRoadLines; uniform float uRoadKerbs; uniform vec3 uRoadRuts; uniform float uRoadRutK; uniform vec3 uRoadVerge;
varying vec4 vRoad; varying vec3 vWPos;
float dwPuddle; float dwPaint;
${worldNormalGLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  float lat = vRoad.x, hw = vRoad.y, curb = vRoad.z, dist = vRoad.w;
  float alat = abs(lat);
  vec4 rn1 = texture2D(uNoise, vWPos.xz * 0.045);
  vec4 rn2 = texture2D(uNoise, vWPos.xz * 0.55);
  vec3 asphalt = uRoadColour * (0.84 + rn1.r * 0.26 + rn2.a * 0.1);
  float patchK = smoothstep(0.63, 0.67, texture2D(uNoise, vWPos.xz * 0.011).g);
  asphalt = mix(asphalt, asphalt * 0.72, patchK);
  // polished racing groove
  float groove = exp(-pow((lat - sign(lat) * hw * 0.45) / (hw * 0.25), 2.0)) * 0.12;
  asphalt *= 1.0 - groove;
  vec3 rc = asphalt;
  // wheel ruts: two darker tracks per lane (only when the city asks for them)
  if (uRoadRutK > 0.0) rc = mix(rc, uRoadRuts * (0.84 + rn1.r * 0.26 + rn2.a * 0.1), exp(-pow((abs(alat - hw * 0.5) - 0.85) / 0.3, 2.0)) * 0.85);
  float sh = smoothstep(hw + 0.05, hw + 0.4, alat);
  vec3 gravel = uRoadVerge * (0.7 + rn2.r * 0.6);
  rc = mix(rc, gravel, sh);
  float edgeLine = smoothstep(hw - 0.78, hw - 0.66, alat) * (1.0 - smoothstep(hw - 0.42, hw - 0.3, alat));
  float dash = step(0.45, fract(dist / 10.0));
  float centre = (1.0 - smoothstep(0.1, 0.18, alat)) * dash;
  float curbZone = smoothstep(hw - 1.25, hw - 1.1, alat) * (1.0 - smoothstep(hw + 0.25, hw + 0.4, alat)) * curb * uRoadKerbs;
  dwPaint = max(edgeLine, centre) * (1.0 - curbZone) * uRoadLines;
  float wear = 0.75 + 0.25 * rn2.g;
  rc = mix(rc, vec3(0.86, 0.85, 0.8) * wear, dwPaint * 0.92);
  float stripe = step(0.5, fract(dist / 3.2));
  rc = mix(rc, mix(vec3(0.72, 0.07, 0.05), vec3(0.86, 0.86, 0.84), stripe), curbZone);
  dwPuddle = smoothstep(0.58, 0.7, texture2D(uNoise, vWPos.xz * 0.032).b + (1.0 - uWet) * 0.6) * uWet * (1.0 - sh);
  rc *= 1.0 - uWet * 0.42;
  rc = mix(rc, rc * 0.55, dwPuddle);
  diffuseColor.rgb = rc;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(0.86, 0.62, dwPaint);
  roughnessFactor = mix(roughnessFactor, 0.16, uWet * 0.8);
  roughnessFactor = mix(roughnessFactor, 0.03, dwPuddle);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  // fine aggregate plus a gentle larger-scale undulation; coarse gravel on the shoulders
  vec3 rdn = texture2D(uDetail, vWPos.xz * 2.2).xyz * 2.0 - 1.0;
  vec3 rdn2 = texture2D(uDetail, vWPos.xz * 0.31).xyz * 2.0 - 1.0;
  float onRoad = 1.0 - smoothstep(vRoad.y, vRoad.y + 0.4, abs(vRoad.x));
  normal = dwPerturb(normal, rdn.xy * mix(0.6, 0.22, onRoad) + rdn2.xy * mix(0.3, 0.1, onRoad), 1.0 - dwPuddle * 0.95);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  if (uLampSpacing > 0.0) {
    float lp = mod(vRoad.w, uLampSpacing) - uLampSpacing * 0.5;
    float side = vRoad.y - 1.2;
    float pool = exp(-lp * lp / 50.0) * exp(-pow(vRoad.x - side, 2.0) / 22.0);
    float streak = exp(-lp * lp / 300.0) * exp(-pow(vRoad.x - side, 2.0) / 0.7) * uWet;
    totalEmissiveRadiance += vec3(1.0, 0.62, 0.3) * (pool * 0.11 + streak * 0.5) * uLights;
  }`);
  };
  return mat;
}

function barrierMaterial(kind: BarrierKind, theme: Theme, colour?: string) {
  switch (kind) {
    case 'stone': {
      // granite up in the mountains, warm limestone on the coast (a city's kit may say otherwise)
      const m = new THREE.MeshStandardMaterial({ color: colour ?? (theme === 'mountain' ? 0xb9b6ae : 0xd8c8ad), roughness: 0.92 });
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, worldUniforms);
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec2 aWall;\nvarying vec2 vWall;\nvarying vec3 vWPos;')
          .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWall = aWall;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; uniform float uWet;\nvarying vec2 vWall; varying vec3 vWPos;')
          .replace('#include <color_fragment>', `#include <color_fragment>
  float row = floor(vWall.y / 0.3);
  float bx = fract(vWall.x / 0.85 + row * 0.5 + texture2D(uNoise, vec2(row * 0.13, 0.5)).r);
  float by = fract(vWall.y / 0.3);
  float mortar = (1.0 - smoothstep(0.0, 0.05, bx)) + (1.0 - smoothstep(0.0, 0.12, by));
  float tone = texture2D(uNoise, vec2(floor(vWall.x / 0.85 + row * 0.5) * 0.071, row * 0.31)).g;
  diffuseColor.rgb *= (0.78 + tone * 0.38) * (1.0 - clamp(mortar, 0.0, 1.0) * 0.45);
  diffuseColor.rgb *= 1.0 - uWet * 0.3;`);
      };
      return m;
    }
    case 'concrete': return new THREE.MeshStandardMaterial({ color: colour ?? 0xbdbab3, roughness: 0.85 });
    case 'wood': return new THREE.MeshStandardMaterial({ color: colour ?? 0x6b4a30, roughness: 0.9 });
    default: return new THREE.MeshStandardMaterial({ color: colour ?? 0xc9cdd2, roughness: 0.32, metalness: 0.85 });
  }
}

/** Cross-section profiles (lateral outward, height) for each barrier kind. */
const PROFILES: Record<Exclude<BarrierKind, 'none'>, [number, number][]> = {
  guardrail: [[-0.02, 0.42], [0.06, 0.5], [0.0, 0.6], [0.06, 0.7], [-0.02, 0.78], [0.1, 0.8], [0.12, 0.42]],
  stone: [[-0.05, -0.4], [-0.05, 0.88], [0.0, 0.98], [0.55, 0.98], [0.6, 0.88], [0.6, -0.4]],
  concrete: [[-0.02, -0.2], [0.0, 0.18], [0.16, 0.34], [0.22, 0.95], [0.38, 0.95], [0.44, 0.34], [0.6, 0.18], [0.62, -0.2]],
  wood: [[-0.02, 0.5], [-0.02, 0.72], [0.14, 0.72], [0.14, 0.5]],
};

/** How a guardrail or wooden rail ends at the far end of an open route's run-off: over its last
 *  `length` metres it sinks by `drop` (its top ends about 0.1 m above the ground) and moves `flare`
 *  metres out from the road. */
export const RAIL_END = { length: 4, flare: 0.6, drop: { guardrail: 0.7, wood: 0.62 } };

/** Snow poles on mountain walls: red and white, every 16 m along the road. */
export const SNOW_POLE = { every: 16, height: 1.6, radius: 0.04 };

/** Where a mountain route's snow poles stand: upright on the middle of the stone wall's top, on
 *  both sides, at every 16 m mark (none in a wing gate's gap). Each matrix places a pole's centre. */
export function snowPoles(track: Track): THREE.Matrix4[] {
  const out: THREE.Matrix4[] = [];
  if (!cityOf(track.def.city).kit.snowPoles?.includes(track.def.theme)) return out;
  // the wall's top in its profile: how high, and the middle of how wide
  const top = Math.max(...PROFILES.stone.map(([, h]) => h));
  const flat = PROFILES.stone.filter(([, h]) => h === top).map(([o]) => o);
  const mid = (Math.min(...flat) + Math.max(...flat)) / 2;
  const step = Math.max(1, Math.round(SNOW_POLE.every / track.ds));
  for (let i = 0; i < track.n; i += step) {
    if (track.barrierAt(i) !== 'stone') continue;
    for (const side of [1, -1] as const) {
      if (track.inGap(i, side)) continue;
      const w = track.wallOffset(i), q = track.pointAt(i, (w + mid) * side);
      // the wall stands on the road's height at its foot, as buildRoad builds it
      out.push(placeAt(q.x, track.pointAt(i, w * side).y + top + SNOW_POLE.height / 2, q.z));
    }
  }
  return out;
}

export function buildRoad(track: Track): RoadBuild {
  const group = new THREE.Group();
  group.name = 'road';
  const materials: THREE.Material[] = [];
  const n = track.n;
  const last = track.closed ? n : n - 1;

  // ---- road surface ----
  const sh = track.shoulder;
  const fracs = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1];
  const cols = fracs.length + 4; // + shoulders + skirts
  const pos: number[] = [], road: number[] = [], idx: number[] = [];
  let dist = 0;
  for (let i = 0; i < n; i++) {
    if (i > 0) dist += track.ds;
    const hw = track.halfW[i];
    const lats = [-(hw + sh), -(hw + sh), ...fracs.map((f) => f * hw), hw + sh, hw + sh];
    const curvSign = Math.sign(track.curv[i]);
    const curbAmt = THREE.MathUtils.smoothstep(Math.abs(track.curv[i]), 0.01, 0.022);
    lats.forEach((lat, c) => {
      const p = track.pointAt(i, lat);
      let y = p.y;
      if (c === 0 || c === cols - 1) y -= track.bridge[i] ? 1.3 : 3.5;
      else if (c === 1 || c === cols - 2) y -= 0.04;
      pos.push(p.x, y + 0.02, p.z);
      const inside = (lat > 0 ? 1 : -1) === curvSign ? curbAmt : 0;
      road.push(lat, hw, inside, dist);
    });
  }
  const segRows = track.closed ? n : n - 1;
  for (let i = 0; i < segRows; i++) {
    const a = i * cols, b = ((i + 1) % n) * cols;
    for (let c = 0; c < cols - 1; c++) {
      // counter-clockwise seen from above (right = forward x up), so the surface faces up
      idx.push(a + c, a + c + 1, b + c, a + c + 1, b + c + 1, b + c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aRoad', new THREE.Float32BufferAttribute(road, 4));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const rmat = roadMaterial(roadLook(cityOf(track.def.city).kit.road));
  materials.push(rmat);
  const roadMesh = new THREE.Mesh(geo, rmat);
  roadMesh.receiveShadow = true;
  roadMesh.name = 'road-surface';
  group.add(roadMesh);

  /** casters that run the length of the route: they cast through short shadow-only copies */
  const longCasters: THREE.Mesh[] = [];

  // ---- bridges: deck underside and pillars ----
  const pillar = new THREE.BoxGeometry(1.6, 1, 1.6);
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xbfb6a6, roughness: 0.9 });
  materials.push(pillarMat);
  const pillarMats: THREE.Matrix4[] = [];
  // a city dresses some bridges itself (RouteDef.dressedSpans): no engine pillars inside them
  const dressed = track.def.dressedSpans ?? [];
  for (let i = 0; i < n; i += 12) {
    if (!track.bridge[i]) continue;
    if (dressed.some((d) => i * track.ds >= d.from && i * track.ds <= d.to)) continue;
    for (const s of [-1, 1]) {
      const p = track.pointAt(i, s * track.halfW[i] * 0.6);
      const ground = track.def.land.height(p.x, p.z);
      const h = p.y - 1.2 - Math.max(ground, -6);
      if (h < 1) continue;
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(p.x, p.y - 1.2 - h / 2, p.z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1),
      );
      pillarMats.push(m);
    }
  }
  if (pillarMats.length) {
    const im = new THREE.InstancedMesh(pillar, pillarMat, pillarMats.length);
    pillarMats.forEach((m, k) => im.setMatrixAt(k, m));
    im.castShadow = true;
    im.receiveShadow = true;
    group.add(im);
    longCasters.push(im);
  }

  // ---- barriers ----
  const byKind = new Map<BarrierKind, { pos: number[]; wall: number[]; idx: number[] }>();
  const posts: THREE.Matrix4[] = [];
  for (const side of [1, -1] as const) {
    let run: number[] = [];
    const flush = () => {
      if (run.length < 2) { run = []; return; }
      const kind = track.barrierAt(run[0]);
      if (kind === 'none') { run = []; return; }
      let b = byKind.get(kind);
      if (!b) byKind.set(kind, (b = { pos: [], wall: [], idx: [] }));
      const prof = PROFILES[kind];
      const base = b.pos.length / 3;
      let along = 0;
      // a rail that runs to the end of an open route's run-off finishes as a real one does: its last
      // metres bend down into the ground and flare out from the road (a buried, ramped end)
      const rail = kind === 'guardrail' || kind === 'wood';
      const ends = rail && !track.closed && run[run.length - 1] === n - 1;
      const bend = Math.max(2, Math.round(RAIL_END.length / track.ds));
      const sink = (r: number) => {
        if (!ends) return 0;
        const t = Math.min(1, Math.max(0, (r - (run.length - 1 - bend)) / bend));
        return t * t * (3 - 2 * t);
      };
      run.forEach((i, r) => {
        if (r > 0) along += track.ds;
        const k = sink(r);
        const off = (track.wallOffset(i) + RAIL_END.flare * k) * side;
        const p = track.pointAt(i, off);
        const drop = rail ? RAIL_END.drop[kind] * k : 0;
        for (const [o, h] of prof) {
          const q = track.pointAt(i, off + o * side);
          b!.pos.push(q.x, p.y + h - drop, q.z);
          b!.wall.push(along, h);
        }
      });
      const pc = prof.length;
      for (let r = 0; r < run.length - 1; r++) for (let k = 0; k < pc - 1; k++) {
        const a = base + r * pc + k, c = base + (r + 1) * pc + k;
        if (side === 1) b.idx.push(a, a + 1, c, a + 1, c + 1, c);
        else b.idx.push(a, c, a + 1, a + 1, c, c + 1);
      }
      if (rail) {
        for (let r = 0; r < run.length; r += 2) {
          const i = run[r], k = sink(r);
          // no post in the buried end, where the rail is already down at the ground
          if (k > 0.5) continue;
          const p = track.pointAt(i, (track.wallOffset(i) + 0.18 + RAIL_END.flare * k) * side);
          const h = (kind === 'wood' ? 0.95 : 0.85) - RAIL_END.drop[kind] * k;
          posts.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y + h / 2 - 0.1, p.z),
            new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.heading), new THREE.Vector3(1, h, 1)));
        }
      }
      run = [];
    };
    for (let i = 0; i <= last; i++) {
      const k = track.idx(i);
      if (i === last && !track.closed) { run.push(k); flush(); break; }
      if (track.inGap(k, side)) { flush(); continue; }
      if (run.length && track.barrierAt(k) !== track.barrierAt(run[0])) {
        // a change of kind: the old run reaches this sample too, so the two meet with no hole
        if (track.barrierAt(k) !== 'none') run.push(k);
        flush();
      }
      run.push(k);
      if (i === last) flush();
    }
    flush();
  }
  for (const [kind, b] of byKind) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('aWall', new THREE.Float32BufferAttribute(b.wall, 2));
    g.setIndex(b.idx);
    g.computeVertexNormals();
    const m = barrierMaterial(kind, track.def.theme, cityOf(track.def.city).kit.barriers?.[kind]?.colour);
    materials.push(m);
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = kind !== 'guardrail';
    mesh.receiveShadow = true;
    mesh.name = 'barrier-' + kind;
    group.add(mesh);
    longCasters.push(mesh);
  }
  if (posts.length) {
    const postMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.45, metalness: 0.7 });
    materials.push(postMat);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 1, 0.16), postMat, posts.length);
    posts.forEach((m, k) => im.setMatrixAt(k, m));
    im.castShadow = true;
    group.add(im);
    longCasters.push(im);
  }
  {
    const copies = buildShadowProxies(longCasters);
    materials.push(copies.material);
    for (const m of copies.meshes) group.add(m);
  }
  // the road and the barriers (none casts now) draw only the stretches in view
  const cull = viewCull([roadMesh, ...group.children.filter((o): o is THREE.Mesh => o.name.startsWith('barrier-'))]);
  const snow = snowPoles(track);
  if (snow.length) {
    // four bands up the pole, red at the top: a 1×4 texture along its height (v = 0 at the foot)
    const W = [240, 238, 232, 255], R = [200, 42, 36, 255];
    const bands = new THREE.DataTexture(new Uint8Array([...W, ...R, ...W, ...R]), 1, 4);
    bands.colorSpace = THREE.SRGBColorSpace;
    bands.needsUpdate = true;
    const snowMat = new THREE.MeshStandardMaterial({ map: bands, roughness: 0.55 });
    materials.push(snowMat);
    // 16 triangles a pole, all in one draw; no shadow, which would cost a draw of its own
    const r = SNOW_POLE.radius;
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, SNOW_POLE.height, 8, 1, true), snowMat, snow.length);
    snow.forEach((m, k) => im.setMatrixAt(k, m));
    im.receiveShadow = true;
    im.name = 'snow-poles';
    group.add(im);
  }

  // ---- wing gates ----
  const gateBarriers: THREE.Mesh[] = [];
  const gateUniforms: RoadBuild['gateUniforms'] = [];
  const signTex = canvasTexture(1024, 160, (g) => {
    g.fillStyle = '#0e1116'; g.fillRect(0, 0, 1024, 160);
    g.fillStyle = '#33e1ff'; g.font = 'italic 800 104px "Barlow Condensed", Impact, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('DRIFTWING GATE', 512, 84);
  });
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 1.2, roughness: 0.5 });
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.4, metalness: 0.6 });
  materials.push(signMat, pylonMat);
  // a city can leave out the steel cantilever and its lettered sign (the kicker and barrier stay)
  const cantilever = cityOf(track.def.city).kit.gateFrame !== 'none';
  track.gates.forEach((gate) => {
    const u = { uOpen: { value: 0 }, uRaise: { value: 0 }, uTime: worldUniforms.uTime };
    // kicker plate: built fully raised; the shader lowers it by (1 - uRaise)
    const kickMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.3 });
    kickMat.onBeforeCompile = (sh2) => {
      Object.assign(sh2.uniforms, worldUniforms);
      sh2.uniforms.uOpen = u.uOpen;
      sh2.uniforms.uRaise = u.uRaise;
      sh2.vertexShader = sh2.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aLift; varying vec2 vPad; uniform float uRaise;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y -= aLift * (1.0 - uRaise);')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvPad = uv;');
      sh2.fragmentShader = sh2.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vPad; uniform float uLights; uniform float uWet; uniform float uOpen; uniform float uTime;')
        .replace('#include <color_fragment>', `#include <color_fragment>
  float chev = step(0.55, fract(vPad.y * 0.22 - abs(vPad.x - 0.5) * 0.8 - uTime * uOpen * 0.8));
  float edge = step(0.9, abs(vPad.x - 0.5) * 2.0);
  vec3 glow = mix(vec3(1.0, 0.25, 0.15), vec3(0.2, 0.88, 1.0), uOpen);
  vec3 pc = mix(vec3(0.08, 0.085, 0.095), glow * 0.7, max(chev * 0.8, edge));
  diffuseColor.rgb = pc * (1.0 - uWet * 0.3);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += glow * max(chev * 0.8, edge) * (0.25 + uLights * 0.9) * (0.5 + 0.5 * uOpen);`);
    };
    kickMat.polygonOffset = true;
    kickMat.polygonOffsetFactor = -3;
    materials.push(kickMat);
    const len = track.forward(gate.kickFrom, gate.launch);
    const cols = 6;
    const pp: number[] = [], uv: number[] = [], lift: number[] = [], ii: number[] = [];
    const vert = (i: number, lat: number, up: boolean, uu: number, vv: number) => {
      const k = track.idx(i);
      const p = track.pointAt(k, lat);
      const h = track.kickerHeight(gate, k, 0, lat) || (i - gate.kickFrom >= len ? gate.kickH * (lat * gate.side >= gate.latIn - 0.4 ? 1 : 0) : 0);
      const L = up ? h : 0;
      pp.push(p.x, p.y + 0.03 + L, p.z);
      lift.push(L);
      uv.push(uu, vv);
      return pp.length / 3 - 1;
    };
    // top surface
    for (let s = 0; s <= len; s++) {
      for (let c = 0; c <= cols; c++) {
        const sl = gate.latIn + ((gate.latOut - gate.latIn) * c) / cols;
        vert(gate.kickFrom + s, sl * gate.side, true, c / cols, s * track.ds);
      }
    }
    for (let s = 0; s < len; s++) for (let c = 0; c < cols; c++) {
      const a = s * (cols + 1) + c, b = a + cols + 1;
      if (gate.side > 0) ii.push(a, a + 1, b, a + 1, b + 1, b); else ii.push(a, b, a + 1, a + 1, b, b + 1);
    }
    // lip face at the launch end and the inner side face
    const lipTop: number[] = [], lipBot: number[] = [];
    for (let c = 0; c <= cols; c++) {
      const sl = gate.latIn + ((gate.latOut - gate.latIn) * c) / cols;
      lipTop.push(vert(gate.launch, sl * gate.side, true, c / cols, 0.5));
      lipBot.push(vert(gate.launch, sl * gate.side, false, c / cols, 0.5));
    }
    for (let c = 0; c < cols; c++) {
      const a = lipTop[c], b = lipTop[c + 1], d = lipBot[c], e = lipBot[c + 1];
      if (gate.side > 0) ii.push(a, b, d, b, e, d); else ii.push(a, d, b, b, d, e);
    }
    const sideTop: number[] = [], sideBot: number[] = [];
    for (let s = 0; s <= len; s++) {
      sideTop.push(vert(gate.kickFrom + s, gate.latIn * gate.side, true, 0, s * track.ds));
      sideBot.push(vert(gate.kickFrom + s, gate.latIn * gate.side, false, 0, s * track.ds));
    }
    for (let s = 0; s < len; s++) {
      const a = sideTop[s], b = sideTop[s + 1], d = sideBot[s], e = sideBot[s + 1];
      if (gate.side > 0) ii.push(a, b, d, b, e, d); else ii.push(a, d, b, b, d, e);
    }
    const kg = new THREE.BufferGeometry();
    kg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
    kg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    kg.setAttribute('aLift', new THREE.Float32BufferAttribute(lift, 1));
    kg.setIndex(ii);
    kg.computeVertexNormals();
    const kick = new THREE.Mesh(kg, kickMat);
    kick.name = 'kicker';
    kick.receiveShadow = true;
    kick.castShadow = true;
    kick.frustumCulled = false;
    group.add(kick);

    // cantilever gantry with the sign over the kicker lane
    const gi = track.idx(gate.kickFrom - 4);
    const heading = Math.atan2(track.tx[gi], track.tz[gi]);
    const outer = track.pointAt(gi, (track.wallOffset(gi) + 1.4) * gate.side);
    const ground = Math.max(track.terrainHeight(outer.x, outer.z, gi), outer.y - 1.5);
    const top = outer.y + 6.4;
    const reach = track.wallOffset(gi) + 1.4 - gate.latIn + 0.5;
    const inner = track.pointAt(gi, (track.wallOffset(gi) + 1.4 - reach / 2) * gate.side);
    // the pylon and its arm cast shadows: one mesh where the pylon stood, the arm baked in a few metres
    // off (vertices that near their mesh's origin keep the precision they had on their own). The arm
    // turns like the sign, across the road, so it reaches from the pylon over the kicker lane.
    const mid = (top + ground) / 2;
    const steel = mergedMesh([
      new THREE.BoxGeometry(0.8, top - ground, 0.8),
      new THREE.BoxGeometry(reach, 0.35, 0.5).applyMatrix4(placeAt(inner.x - outer.x, top - mid, inner.z - outer.z, heading)),
    ], pylonMat, 'gate-steel');
    steel.position.set(outer.x, mid, outer.z);
    steel.castShadow = true;
    group.add(steel);
    steel.visible = cantilever; // hidden, not left out: the gate keeps its shape for checks
    // the sign: its four edges are steel and its front and back carry the lettering, one draw for each
    const signGeo = new THREE.BoxGeometry(Math.min(reach - 0.6, 9), 1.15, 0.3);
    signGeo.clearGroups();
    signGeo.addGroup(0, 24, 0);
    signGeo.addGroup(24, 12, 1);
    const sign = new THREE.Mesh(signGeo, [pylonMat, signMat]);
    sign.name = 'gate-sign';
    sign.position.set(inner.x, top - 0.85, inner.z);
    sign.rotation.y = heading;
    group.add(sign);
    sign.visible = cantilever;

    // holographic barrier along the wall gap
    const bmat = new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uOpen; uniform float uTime; varying vec2 vUv;
        void main(){
          vec3 closed = vec3(1.0, 0.18, 0.12), open = vec3(0.15, 1.0, 0.55);
          vec3 c = mix(closed, open, uOpen);
          float bars = step(0.5, fract(vUv.x * 0.6 - vUv.y * 2.0 + uTime * (0.6 + uOpen * 1.8)));
          float edge = smoothstep(0.82, 1.0, abs(vUv.y - 0.5) * 2.0);
          float scan = smoothstep(0.96, 1.0, fract(vUv.y * 1.0 - uTime * 0.35));
          float a = (0.12 + bars * 0.16) * (1.0 - vUv.y * 0.55) + edge * 0.5 + scan * 0.25;
          gl_FragColor = vec4(c * a * (1.0 - uOpen * 0.6), 1.0);
        }`,
    });
    materials.push(bmat);
    const hp: number[] = [], huv: number[] = [], hi: number[] = [];
    const hlen = track.forward(gate.holo.from, gate.holo.to);
    for (let s = 0; s <= hlen; s++) {
      const k = track.idx(gate.holo.from + s);
      const p = track.pointAt(k, track.wallOffset(k) * gate.side);
      hp.push(p.x, p.y - 0.2, p.z, p.x, p.y + 3.4, p.z);
      huv.push(s * track.ds, 0, s * track.ds, 1);
      if (s < hlen) { const a = s * 2; hi.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3));
    hg.setAttribute('uv', new THREE.Float32BufferAttribute(huv, 2));
    hg.setIndex(hi);
    const bar = new THREE.Mesh(hg, bmat);
    bar.renderOrder = 5;
    group.add(bar);
    gateBarriers.push(bar);
    gateUniforms.push(u);
  });

  // chequered paint for the start and finish lines: two squares across, four along, repeated
  const chequer = canvasTexture(64, 128, (g) => {
    for (let x = 0; x < 2; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#f4f1ea' : '#15171b'; g.fillRect(x * 32, y * 32, 32, 32); }
  });
  chequer.wrapS = THREE.RepeatWrapping;
  const lineMatPaint = new THREE.MeshStandardMaterial({ map: chequer, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
  materials.push(lineMatPaint);

  // ---- checkpoint flags and start/finish towers (always outside the corridor + 4 m) ----
  const checkpointMarkers: THREE.Object3D[] = [];
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xffb020, emissive: 0xffb020, emissiveIntensity: 0.35, roughness: 0.6 });
  materials.push(flagMat);
  const cpList = [...track.checkpoints];
  if (!track.closed) cpList.unshift(track.startIndex);
  // the flags and their poles cast no shadows, so the route's poles draw as one mesh and its flags as
  // another, baked into the world like the road itself
  const poles: THREE.BufferGeometry[] = [], flags: THREE.BufferGeometry[] = [];
  const POLE_H = 4.2;
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.1, POLE_H, 6), flagGeo = twoSided(new THREE.PlaneGeometry(1.4, 1.8));
  /** Bake a part into the world for its merged mesh, and note the band it blocks replay cameras by. */
  const part = (geo: THREE.BufferGeometry, m: THREE.Matrix4, into: THREE.BufferGeometry[], bands: GantryBand[]) => {
    into.push(geo.clone().applyMatrix4(m));
    bands.push(partBand(geo, m));
  };
  const gantryTextures: THREE.Texture[] = [];
  const redraws: (() => void)[] = [];
  let lamps: THREE.MeshBasicMaterial[] | null = null;
  cpList.forEach((ci, k) => {
    const kind: GantryKind | null = track.closed ? (ci === 0 ? 'line' : null) : k === 0 ? 'start' : ci === track.finishIndex ? 'finish' : null;
    if (kind) {
      const g = buildGantry(track, ci, kind, pylonMat, track.def.name);
      g.holder.userData.bands = g.bands;
      materials.push(...g.materials);
      gantryTextures.push(...g.textures);
      redraws.push(g.redraw);
      lamps ??= g.lamps;
      group.add(g.holder);
      checkpointMarkers.push(g.holder);
      return;
    }
    // a pole and a flag either side of the road
    const bands: GantryBand[] = [];
    for (const s of [-1, 1]) {
      const off = (track.wallOffset(ci) + 4.6) * s;
      const p = track.pointAt(ci, off);
      const ground = Math.max(track.terrainHeight(p.x, p.z, ci), p.y - 1);
      part(poleGeo, placeAt(p.x, ground + POLE_H / 2, p.z), poles, bands);
      part(flagGeo, placeAt(p.x - track.rx[ci] * s * 0.8, ground + POLE_H - 1.0, p.z - track.rz[ci] * s * 0.8, p.heading), flags, bands);
    }
    const holder = new THREE.Object3D();
    holder.name = 'checkpoint';
    holder.userData.bands = bands;
    checkpointMarkers.push(holder);
  });
  poleGeo.dispose();
  flagGeo.dispose();
  if (poles.length) group.add(mergedMesh(poles, pylonMat, 'checkpoint-poles'));
  if (flags.length) group.add(mergedMesh(flags, flagMat, 'checkpoint-flags'));

  // the end of an open route's run-off: the road closed, with a barrier, a sign and cones
  const roadEnd = buildRoadEnd(track);
  if (roadEnd) {
    group.add(roadEnd.mesh);
    materials.push(roadEnd.material);
    gantryTextures.push(...roadEnd.textures);
    redraws.push(roadEnd.redraw);
    const holder = new THREE.Object3D();
    holder.name = 'road-end';
    holder.userData.bands = roadEnd.bands;
    checkpointMarkers.push(holder);
  }

  // the signs are set in the game's own type: draw them again once it has loaded
  let disposed = false;
  void document.fonts?.load(`italic 800 40px 'Barlow Condensed'`).then(() => { if (!disposed) redraws.forEach((r) => r()); }, () => undefined);
  const lines = track.closed ? [0] : [track.startIndex, track.finishIndex];
  for (const li of lines) {
    const w = track.halfW[li] * 2;
    const g = new THREE.PlaneGeometry(w, 2.4);
    // squares of 0.6 m: the texture holds two across
    const across = Math.max(2, Math.round(w / 0.6 / 2) * 2) / 2;
    const uvs = g.getAttribute('uv');
    for (let v = 0; v < uvs.count; v++) uvs.setX(v, uvs.getX(v) * across);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, lineMatPaint);
    const p = track.pointAt(li);
    m.position.set(p.x, p.y + 0.04, p.z);
    m.rotation.y = p.heading;
    m.receiveShadow = true;
    group.add(m);
  }

  return {
    group, gateBarriers, gateUniforms, checkpointMarkers, materials,
    update(camera: THREE.Camera) {
      cull.update(camera);
    },
    startLights(t: number) {
      if (lamps) setStartLights(lamps, t);
    },
    dispose() {
      disposed = true;
      for (const t of gantryTextures) t.dispose();
      group.traverse((o) => { if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose(); });
      for (const m of materials) {
        const mm = m as THREE.MeshStandardMaterial;
        mm.map?.dispose();
        m.dispose();
      }
      signTex.dispose();
      chequer.dispose();
    },
  };
}
