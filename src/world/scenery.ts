// Scenery meshes: low-poly stone pines, cypresses, olive trees, forest pines, scrub and
// boulders, drawn as instanced meshes in cells so the camera culls them, with simpler trees far off.
// Canopies use soft "cluster" normals and a little light shining through them from behind,
// so they read as foliage rather than piles of balls. Placement lives in sceneryLayout.ts.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../core/rng';
import { worldUniforms } from './terrainMesh';
import { SCENERY_KINDS, type SceneryItem, type SceneryKind } from './sceneryLayout';

const C = (hex: string) => new THREE.Color(hex);

/** Deterministic displacement keyed on position, so shared corners never crack apart. */
function posHash(x: number, y: number, z: number) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

interface Part { geo: THREE.BufferGeometry; colour: THREE.Color; sway: number; shade?: [number, number] }

/** A lumpy foliage blob: an icosphere pushed in and out, coloured darker underneath. */
function blob(detail: number, r: [number, number, number], at: [number, number, number], lump: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + (posHash(x, y, z) - 0.5) * lump;
    p.setXYZ(i, x * k * r[0] + at[0], y * k * r[1] + at[1], z * k * r[2] + at[2]);
  }
  return g;
}

function trunk(h: number, r0: number, r1: number, sides: number, lean: [number, number], bend = 0): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r1, r0, h, sides, 3, true);
  g.translate(0, h / 2, 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h;
    const b = t * t * bend;
    p.setX(i, p.getX(i) + lean[0] * t * h + b);
    p.setZ(i, p.getZ(i) + lean[1] * t * h);
  }
  return g;
}

/**
 * Merge parts into one geometry with vertex colours, a sway weight and soft normals:
 * every foliage vertex's normal points away from the centre of all the foliage.
 */
function assemble(parts: Part[], canopyCentre: THREE.Vector3 | null): THREE.BufferGeometry {
  const geos: THREE.BufferGeometry[] = [];
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    g.deleteAttribute('uv');
    g.computeVertexNormals();
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const n = g.getAttribute('normal') as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3), sway = new Float32Array(p.count);
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < p.count; i++) { minY = Math.min(minY, p.getY(i)); maxY = Math.max(maxY, p.getY(i)); }
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const t = maxY > minY ? (y - minY) / (maxY - minY) : 1;
      const [lo, hi] = part.shade ?? [1, 1];
      const k = lo + (hi - lo) * t;
      const jit = 0.9 + posHash(p.getX(i), y, p.getZ(i)) * 0.2;
      col[i * 3] = part.colour.r * k * jit; col[i * 3 + 1] = part.colour.g * k * jit; col[i * 3 + 2] = part.colour.b * k * jit;
      sway[i] = part.sway;
      if (part.sway > 0 && canopyCentre) {
        v.set(p.getX(i), p.getY(i), p.getZ(i)).sub(canopyCentre);
        v.y *= 1.6; // flatter canopies still light from above
        v.normalize();
        // keep a little of the facet normal so the canopy has some texture
        v.multiplyScalar(0.8).add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)).multiplyScalar(0.2)).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
    geos.push(g);
  }
  const merged = mergeGeometries(geos)!;
  geos.forEach((g) => g.dispose());
  merged.computeBoundingSphere();
  return merged;
}

const BARK = C('#5b4a3a'), BARK_PINE = C('#6a5240'), BARK_OLIVE = C('#6b6252');

function stonePine(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const H = 9.5;
  parts.push({ geo: trunk(H, 0.34, 0.2, lod ? 5 : 7, [0.06, 0.02], 0.5), colour: BARK_PINE, sway: 0, shade: [0.7, 1] });
  if (!lod) {
    for (const a of [0.6, 2.7, 4.6]) {
      const b = new THREE.CylinderGeometry(0.08, 0.13, 3.2, 5, 1, true);
      b.translate(0, 1.6, 0);
      b.rotateZ(0.9);
      b.rotateY(a);
      b.translate(0.55, H - 1.6, 0.1);
      parts.push({ geo: b, colour: BARK_PINE, sway: 0, shade: [0.8, 1] });
    }
  }
  const clusters: [number, number, number, number][] = lod
    ? [[0.4, H + 0.9, 0, 4.5]]
    : [[0.3, H + 1.0, 0.1, 3.3], [2.4, H + 0.5, 0.9, 2.3], [-1.9, H + 0.6, -0.8, 2.4], [0.5, H + 0.4, -2.3, 2.1], [-0.4, H + 0.5, 2.3, 2.1]];
  for (const [x, y, z, r] of clusters) {
    const geo = blob(lod ? 0 : 1, [r * 1.05, r * 0.42, r], [x + 0.4, y, z], lod ? 0.15 : 0.32);
    parts.push({ geo, colour: C('#3d5a2c').offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.04), sway: 1, shade: [0.45, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0.6, H + 0.2, 0));
}

function cypress(lod: number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(1.2, 0.18, 0.15, 5, [0, 0]), colour: BARK, sway: 0 });
  const prof: THREE.Vector2[] = [];
  const steps = lod ? 5 : 9;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = 0.95 * Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.92 + 0.12), 0.8) * (1 - t * 0.35) + 0.02;
    prof.push(new THREE.Vector2(Math.max(0.02, r), 0.6 + t * 10.5));
  }
  const g = new THREE.LatheGeometry(prof, lod ? 6 : 9);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const k = 1 + (posHash(Math.round(p.getX(i) * 50), p.getY(i), Math.round(p.getZ(i) * 50)) - 0.5) * 0.25;
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
  }
  parts.push({ geo: g, colour: C('#2c4325'), sway: 0.6, shade: [0.55, 1.05] });
  return assemble(parts, new THREE.Vector3(0, 5.5, 0));
}

function olive(lod: number, rng: () => number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(2.2, 0.32, 0.2, lod ? 5 : 7, [0.12, -0.05], -0.3), colour: BARK_OLIVE, sway: 0, shade: [0.7, 1] });
  if (!lod) {
    const b = trunk(1.6, 0.16, 0.1, 5, [-0.45, 0.2]);
    b.translate(0.15, 1.9, -0.05);
    parts.push({ geo: b, colour: BARK_OLIVE, sway: 0 });
  }
  const clusters: [number, number, number, number][] = lod
    ? [[0, 3.6, 0, 2.6]]
    : [[0.2, 3.9, 0.2, 1.9], [-1.3, 3.4, -0.4, 1.5], [1.3, 3.3, -0.8, 1.4], [-0.2, 3.1, 1.4, 1.45]];
  for (const [x, y, z, r] of clusters) {
    parts.push({ geo: blob(lod ? 0 : 1, [r, r * 0.7, r], [x, y, z], lod ? 0.2 : 0.4), colour: C('#6f7d55').offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.05), sway: 1, shade: [0.5, 1.08] });
  }
  return assemble(parts, new THREE.Vector3(0, 3.3, 0));
}

function conifer(lod: number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(2.5, 0.25, 0.18, 5, [0, 0]), colour: BARK, sway: 0 });
  const tiers = lod ? 2 : 4;
  for (let k = 0; k < tiers; k++) {
    const t = k / tiers;
    const r = 2.3 * (1 - t * 0.7);
    const h = (lod ? 5.5 : 3.6) * (1 - t * 0.3);
    const cone = new THREE.ConeGeometry(r, h, lod ? 6 : 8, 1, true);
    cone.translate(0, 2 + t * 8.5 + h / 2, 0);
    parts.push({ geo: cone, colour: C('#2a4026'), sway: 0.7, shade: [0.5, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0, 6, 0));
}

function bush(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const n = lod ? 2 : 4;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rng();
    const r = 0.75 + rng() * 0.35;
    const d = k === 0 ? 0 : 0.55;
    parts.push({ geo: blob(0, [r, r * 0.75, r], [Math.cos(a) * d, r * 0.55, Math.sin(a) * d], 0.3), colour: C(k % 2 ? '#56663a' : '#44592f'), sway: 0.35, shade: [0.45, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0, 0.3, 0));
}

function rock(lod: number) {
  const g = new THREE.IcosahedronGeometry(1, lod ? 0 : 1);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.78 + posHash(x, y, z) * 0.42;
    p.setXYZ(i, x * k * 1.25, Math.max(-0.4, y * k * 0.72) + 0.3, z * k);
  }
  return assemble([{ geo: g, colour: C('#b2a894'), sway: 0, shade: [0.62, 1.05] }], null);
}

/** One kind's shape at scale 1, at a level of detail (0 is the nearest). */
export function kindGeometry(kind: SceneryKind, lod: number) {
  const rng = mulberry32(kind.length * 97 + lod * 13);
  switch (kind) {
    case 'pine': return stonePine(lod, rng);
    case 'cypress': return cypress(lod);
    case 'olive': return olive(lod, rng);
    case 'conifer': return conifer(lod);
    case 'bush': return bush(lod, rng);
    case 'rock': return rock(lod);
  }
}

/** One material for all scenery: sway in the wind and light through the leaves. */
export function createSceneryMaterial() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = worldUniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uTime;\nvarying float vSway;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vSway = aSway;
  if (aSway > 0.0) {
  #ifdef USE_INSTANCING
    vec3 dwIP = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  #else
    vec3 dwIP = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  #endif
    float ph = dot(dwIP.xz, vec2(0.37, 0.21));
    float w = sin(uTime * 1.1 + ph) * 0.6 + sin(uTime * 2.3 + ph * 1.7) * 0.25;
    float k = aSway * transformed.y * transformed.y * 0.0016;
    transformed.x += w * k;
    transformed.z += w * k * 0.6;
  }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vSway;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  #ifdef USE_FOG
  // sunlight through the leaves when looking towards the sun
  if (vSway > 0.0) {
    vec3 dwV = normalize(vFogDir);
    float back = pow(max(dot(dwV, dwSunView.xyz), 0.0), 3.0);
    vec3 sunV = normalize((viewMatrix * vec4(dwSunView.xyz, 0.0)).xyz);
    float shaded = 1.0 - max(dot(normal, sunV), 0.0);
    totalEmissiveRadiance += diffuseColor.rgb * dwSunGlow * back * (0.4 + 0.6 * shaded) * 4.0 * vSway;
  }
  #endif`);
  };
  return mat;
}

export interface SceneryBuild {
  group: THREE.Group;
  /** show cells within `maxDist` of the camera (fog hides the rest), draw far-off near cells with the
   *  simple trees, and give the sun's shadow map only the trees inside its box. `frameHeight` is the
   *  height in pixels the frame is drawn at. */
  update(camera: THREE.Camera, maxDist: number, sun?: THREE.DirectionalLight, frameHeight?: number): void;
  dispose(): void;
}

/** The layer of the shadow-casting copies: only the sun's shadow camera draws it (world.ts). */
export const SCENERY_SHADOW_LAYER = 7;
/** A near cell draws the simple trees once its nearest tree is this share of the scenery distance
 *  away (390 m on Medium) in the race camera's view, where the swap moves a tree's outline by 2-3 px. */
const SIMPLE_FROM = 0.6;
/** The race camera's view: 60° tall, on a frame up to 1080 px. */
const RACE_TAN = Math.tan(Math.PI / 6), RACE_FRAME = 1080;
/** Metres past that before a cell turns simple, so one hovering at the line never flickers. */
const SIMPLE_HYSTERESIS = 8;
/** Metres the shadow casters reach past the shadow box, so their set is rebuilt every few frames. */
const SHADOW_REACH = 12;

/** One kind in one near cell: the detailed trees up close, the simple ones far away. Both draw the
 *  same instances from the same matrix and colour buffers. */
interface Pair {
  detailed: THREE.InstancedMesh;
  simple: THREE.InstancedMesh;
  isSimple: boolean;
  /** shadow casters: the shadow set they go in (-1: none) and each tree's bounding sphere (x, y, z, r) */
  caster: number;
  spheres: Float32Array | null;
}
/** Far cells hold simple meshes only; near cells hold pairs. */
interface Cell { meshes: THREE.InstancedMesh[]; pairs: Pair[]; cx: number; cz: number; r: number; far: boolean; vis: boolean }

export function buildScenery(items: SceneryItem[], material: THREE.MeshStandardMaterial, shadows: boolean): SceneryBuild {
  const group = new THREE.Group();
  group.name = 'scenery';
  const geos = new Map<string, THREE.BufferGeometry>();
  for (const k of SCENERY_KINDS) for (const lod of [0, 1]) geos.set(`${k}${lod}`, kindGeometry(k, lod));
  const casters: SceneryKind[] = shadows ? SCENERY_KINDS.filter((k) => k !== 'bush') : [];
  const casterCount = casters.map(() => 0);
  // bucket into cells: small near the road (good culling), large further out
  const buckets = new Map<string, SceneryItem[]>();
  for (const it of items) {
    const size = it.far ? 400 : 160;
    const key = `${it.far ? 'f' : 'n'}${Math.floor(it.x / size)},${Math.floor(it.z / size)}`;
    let b = buckets.get(key);
    if (!b) buckets.set(key, (b = []));
    b.push(it);
  }
  const cells: Cell[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), c3 = new THREE.Vector3();
  for (const [key, list] of buckets) {
    const far = key[0] === 'f';
    const cell: Cell = { meshes: [], pairs: [], cx: 0, cz: 0, r: 0, far, vis: false };
    for (const it of list) { cell.cx += it.x; cell.cz += it.z; }
    cell.cx /= list.length; cell.cz /= list.length;
    for (const it of list) cell.r = Math.max(cell.r, Math.hypot(it.x - cell.cx, it.z - cell.cz) + it.radius);
    for (const kind of SCENERY_KINDS) {
      const mine = list.filter((it) => it.kind === kind);
      if (!mine.length) continue;
      const mesh = new THREE.InstancedMesh(geos.get(`${kind}${far ? 1 : 0}`)!, material, mine.length);
      const caster = far ? -1 : casters.indexOf(kind);
      const spheres = caster >= 0 ? new Float32Array(mine.length * 4) : null;
      const ts = geos.get(`${kind}0`)!.boundingSphere!;
      mine.forEach((it, i) => {
        q.setFromAxisAngle(up, it.rot);
        pos.set(it.x, it.y, it.z);
        scl.set(it.scale, it.scale * it.stretch, it.scale);
        m.compose(pos, q, scl);
        mesh.setMatrixAt(i, m);
        if (spheres) {
          c3.copy(ts.center).applyMatrix4(m);
          spheres.set([c3.x, c3.y, c3.z, ts.radius * m.getMaxScaleOnAxis()], i * 4);
        }
        // per-tree colour: a little lighter, darker, greener or drier
        const t = it.tint;
        col.setRGB(0.86 + t * 0.26, 0.88 + ((t * 7.3) % 1) * 0.2, 0.84 + ((t * 3.1) % 1) * 0.2);
        mesh.setColorAt(i, col);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.receiveShadow = !far;
      mesh.name = `${kind}-${key}`;
      group.add(mesh);
      if (far) { cell.meshes.push(mesh); continue; }
      const simple = new THREE.InstancedMesh(geos.get(`${kind}1`)!, material, 0);
      simple.instanceMatrix = mesh.instanceMatrix;
      simple.instanceColor = mesh.instanceColor;
      simple.count = mesh.count;
      simple.computeBoundingSphere();
      simple.receiveShadow = true;
      simple.visible = false;
      simple.name = `${kind}-${key}~1`;
      group.add(simple);
      if (caster >= 0) casterCount[caster] += mine.length;
      cell.pairs.push({ detailed: mesh, simple, isSimple: false, caster, spheres });
    }
    cells.push(cell);
  }

  // The cells themselves cast no shadow: a near cell is 160 m across and the shadow box is a 120 m
  // beam a few hundred metres long, so most of the trees it touches would land outside the map.
  // Instead the shadow map draws copies of just the trees in reach of the box, one set per kind,
  // always the detailed trees as before, rebuilt when the box moves out of reach or a cell in reach
  // comes into or goes out of sight.
  const sets = casters.map((kind, k) => {
    const set = new THREE.InstancedMesh(geos.get(`${kind}0`)!, material, casterCount[k]);
    set.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    set.count = 0;
    set.visible = false;
    set.frustumCulled = false; // it only ever holds trees in reach of the box
    set.castShadow = true;
    set.layers.set(SCENERY_SHADOW_LAYER);
    set.name = `shadow-${kind}`;
    group.add(set);
    return set;
  });
  // where the set was gathered: the light's position and axes, and the box it reaches (light space)
  let built = false;
  const eye0 = new THREE.Vector3(), ax0 = new THREE.Vector3(), ay0 = new THREE.Vector3(), az0 = new THREE.Vector3();
  const lo = new THREE.Vector3(), hi = new THREE.Vector3();
  const basis = new THREE.Matrix4(), eye = new THREE.Vector3(), look = new THREE.Vector3();
  const ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3(), w = new THREE.Vector3();
  const inReach = (x: number, y: number, z: number, r: number) => {
    const wx = x - eye0.x, wy = y - eye0.y, wz = z - eye0.z;
    const X = wx * ax0.x + wy * ax0.y + wz * ax0.z;
    if (X + r < lo.x || X - r > hi.x) return false;
    const Y = wx * ay0.x + wy * ay0.y + wz * ay0.z;
    if (Y + r < lo.y || Y - r > hi.y) return false;
    const D = -(wx * az0.x + wy * az0.y + wz * az0.z);
    return D + r >= lo.z && D - r <= hi.z;
  };
  const touches = (s: THREE.Sphere) => built && inReach(s.center.x, s.center.y, s.center.z, s.radius);

  function updateShadows(sun: THREE.DirectionalLight | undefined, dirty: boolean) {
    if (!sun?.castShadow) {
      built = false;
      for (const set of sets) set.visible = false;
      return;
    }
    // the box the shadow camera covers this frame: it sits at the light, looking at the target
    const cam = sun.shadow.camera;
    sun.updateWorldMatrix(true, false);
    sun.target.updateWorldMatrix(true, false);
    eye.setFromMatrixPosition(sun.matrixWorld);
    look.setFromMatrixPosition(sun.target.matrixWorld);
    basis.lookAt(eye, look, cam.up).extractBasis(ax, ay, az);
    const dx = (cam.right - cam.left) / (2 * cam.zoom), dy = (cam.top - cam.bottom) / (2 * cam.zoom);
    const mx = (cam.right + cam.left) / 2, my = (cam.top + cam.bottom) / 2;
    let keep = built && !dirty;
    for (let k = 0; keep && k < 8; k++) {
      // every corner of this frame's box must lie in the reach of the set
      w.copy(eye).addScaledVector(ax, k & 1 ? mx + dx : mx - dx).addScaledVector(ay, k & 2 ? my + dy : my - dy).addScaledVector(az, k & 4 ? -cam.far : -cam.near);
      keep = inReach(w.x, w.y, w.z, 0);
    }
    if (keep) return;
    built = true;
    eye0.copy(eye); ax0.copy(ax); ay0.copy(ay); az0.copy(az);
    lo.set(mx - dx - SHADOW_REACH, my - dy - SHADOW_REACH, cam.near - SHADOW_REACH);
    hi.set(mx + dx + SHADOW_REACH, my + dy + SHADOW_REACH, cam.far + SHADOW_REACH);
    const counts = sets.map(() => 0);
    for (const c of cells) {
      if (!c.vis) continue; // a cell out of sight cast no shadow before either
      for (const p of c.pairs) {
        if (!p.spheres || !touches(p.detailed.boundingSphere!)) continue;
        const src = p.detailed.instanceMatrix.array as Float32Array;
        const dst = sets[p.caster].instanceMatrix.array as Float32Array;
        const s = p.spheres;
        let n = counts[p.caster];
        for (let i = 0; i < p.detailed.count; i++) {
          if (!inReach(s[i * 4], s[i * 4 + 1], s[i * 4 + 2], s[i * 4 + 3])) continue;
          dst.set(src.subarray(i * 16, i * 16 + 16), n * 16);
          n++;
        }
        counts[p.caster] = n;
      }
    }
    sets.forEach((set, k) => {
      const n = counts[k];
      set.count = n;
      set.visible = n > 0;
      if (!n) return;
      set.instanceMatrix.clearUpdateRanges();
      set.instanceMatrix.addUpdateRange(0, n * 16);
      set.instanceMatrix.needsUpdate = true;
    });
  }

  return {
    group,
    update(camera: THREE.Camera, maxDist: number, sun?: THREE.DirectionalLight, frameHeight = RACE_FRAME) {
      const cp = camera.position;
      // A longer lens or a taller frame than the race camera's (photo mode, replay cameras, big
      // photos) shows far trees bigger: the switch moves out to match, so no tree swaps while it
      // stands taller on screen than at the switch in the race.
      const lens = camera as THREE.PerspectiveCamera;
      const zoom = lens.isPerspectiveCamera ? (RACE_TAN * lens.zoom) / Math.tan(THREE.MathUtils.degToRad(lens.fov) / 2) : 1;
      const mag = Math.max(1, (zoom * frameHeight) / RACE_FRAME);
      const simpleAt = maxDist * SIMPLE_FROM * mag, lag = SIMPLE_HYSTERESIS * mag;
      let dirty = false;
      for (const c of cells) {
        const lim = (c.far ? maxDist : Math.min(maxDist, 900)) + c.r;
        const vis = (c.cx - cp.x) ** 2 + (c.cz - cp.z) ** 2 < lim * lim;
        for (const mesh of c.meshes) mesh.visible = vis;
        for (const p of c.pairs) {
          const s = p.detailed.boundingSphere!;
          // no tree of the pair is nearer the camera than this
          const gap = cp.distanceTo(s.center) - s.radius;
          const isSimple = gap > simpleAt + (p.isSimple ? 0 : lag);
          if (p.spheres && vis !== c.vis && touches(s)) dirty = true;
          p.isSimple = isSimple;
          p.detailed.visible = vis && !isSimple;
          p.simple.visible = vis && isSimple;
        }
        c.vis = vis;
      }
      if (sets.length) updateShadows(sun, dirty);
    },
    dispose() {
      for (const c of cells) {
        for (const mesh of c.meshes) mesh.dispose();
        for (const p of c.pairs) { p.detailed.dispose(); p.simple.dispose(); }
      }
      for (const set of sets) set.dispose();
      geos.forEach((g) => g.dispose());
      group.clear();
    },
  };
}
