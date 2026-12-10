// Rome's street furniture (P5; CITY.md 7.2, LANDMARKS 5.3): buildProps. Every kind Rome's extras
// draw (checkProps.ts EXTRA_KINDS: the landmarks' check circles, the arches, the palazzi) is
// skipped; the lamp posts, nasoni and bollards are merged into 400 m tiles, one mesh per tile,
// each shown within a preset's distance of the camera (a THREE.LOD per tile, so about 2 tiles are
// in view). Shadowless on Low and Medium, with shadows on High and Ultra. The lamps' panes glow at
// night through update(time, lights). The café umbrellas (cream or terracotta canvas, no names) and
// the generic boxy step-through scooters (pastel, no make) share the tiles, and are left out on Low.

import * as THREE from 'three';
import { SIGN_GLOW, SIGN_TRIS, STRIP, signGeometry, stripTexture } from './signs';
import type { SignSpot } from '../furniture';
import type { PropItem } from '../../../world/propsLayout';
import type { PropsBuild } from '../../../world/meshKit';
import type { QualityPreset } from '../../../render/quality';
import { EXTRA_KINDS } from '../checkProps';
import { ROME_LAMP } from '../sky';
import { Kit, boxFaces, cone, cyl, kitGeometry, sphere } from './geo';

export const TILE = 400;
/** the tile grid's origin (m): set so the camera spots of CITY.md 12.2 sit inside a tile, not on a corner */
export const TILE_ORIGIN: [number, number] = [50, 250];
/** how far from a tile's centre the camera may be for the tile to show, by preset (on Medium the
 *  furniture then shows 140 m out at least, and 1.6 tiles are in view on average, 3 at most) */
export const TILE_SHOW: Record<string, number> = { low: 380, medium: 420, high: 560, ultra: 640 };

// ---------- the shapes (base at y 0, front +z) ----------

/** cast-iron lamp post, 5 m: plinth, base, fluted post, four-paned lantern (lit), roof, finial */
function lamppost(): Kit {
  const k = new Kit('lamppost');
  k.add(boxFaces(0.5, 0.3, 0.5, '+x-x+y+z-z'), 'iron');
  k.add(cyl(0.16, 0.26, 0.7, 6, 0, 0.3, 0, true), 'iron');
  k.add(cyl(0.07, 0.1, 3.4, 6, 0, 1.0, 0, true), 'iron');
  k.add(boxFaces(0.62, 0.08, 0.62, '+x-x+y-y+z-z', 0, 4.4, 0), 'iron');
  k.add(boxFaces(0.5, 0.6, 0.5, '+x-x+z-z', 0, 4.48, 0), 'lamp', '#ffffff', 1);
  k.add(cone(0.44, 0.34, 4, 0, 5.08, 0).rotateY(Math.PI / 4), 'iron');
  k.add(cyl(0.02, 0.05, 0.18, 4, 0, 5.4, 0, true), 'iron');
  return k;
}
/** the nasone: an iron-green drum with a domed top, its curved spout, the thin stream and the grate */
function nasone(): Kit {
  const k = new Kit('nasone');
  k.add(cyl(0.22, 0.24, 1.0, 8, 0, 0, 0, true), 'ironGreen');
  k.add(sphere(0.22, 8, 2, 0, 1.0, 0, 0, Math.PI * 2, 0, Math.PI / 2), 'ironGreen');
  // the "nose": three short bent segments out of the front
  k.add(boxFaces(0.07, 0.07, 0.16, '+x-x+y-y', 0, 0.86, 0.28), 'ironGreen');
  k.add(boxFaces(0.07, 0.07, 0.12, '+x-x+y-y', 0, 0.82, 0.38).rotateX(0.5), 'ironGreen');
  k.add(boxFaces(0.07, 0.1, 0.07, '+x-x+z-z', 0, 0.7, 0.42), 'ironGreen');
  k.add(boxFaces(0.03, 0.66, 0.03, '+x-x+z-z', 0, 0.04, 0.43), 'water');
  k.add(boxFaces(0.5, 0.02, 0.4, '+y', 0, 0, 0.36), 'iron');
  return k;
}
/** the travertine paracarro: a truncated cone with a rounded top */
function bollard(): Kit {
  const k = new Kit('bollard');
  k.add(cyl(0.15, 0.21, 0.66, 6, 0, 0, 0, true), 'white', '#E8DCC4');
  k.add(sphere(0.15, 6, 2, 0, 0.66, 0, 0, Math.PI * 2, 0, Math.PI / 2), 'white', '#E8DCC4');
  return k;
}

/** the café umbrellas' canvas: cream or terracotta (no names on it) */
export const UMBRELLA_CANVAS = ['#E8DDC4', '#B8643A'];
/** a café set, 60: a square canvas umbrella 2.2 m across (inside the 1.6 m check circle) with its
 *  valance, the pole through a small square table, and two chairs facing each other */
export function umbrellaKit(variant = 0): Kit {
  const k = new Kit('umbrella');
  const canvas = UMBRELLA_CANVAS[variant % UMBRELLA_CANVAS.length];
  const half = 1.1, y = 2.25;
  k.add(cone(half * Math.SQRT2, 0.42, 4, 0, y, 0).rotateY(Math.PI / 4), 'white', canvas);
  k.add(boxFaces(half * 2, 0.001, half * 2, '-y', 0, y, 0), 'white', canvas);
  k.add(boxFaces(half * 2, 0.2, half * 2, '+x-x+z-z', 0, y - 0.2, 0), 'white', canvas);
  k.add(cyl(0.03, 0.03, y + 0.4, 4, 0, 0, 0, true), 'white', '#D8D2C4');
  k.add(boxFaces(0.72, 0.04, 0.72, '+x-x+y+z-z', 0, 0.72, 0), 'iron');
  for (const sd of [1, -1]) {
    const z = 0.62 * sd;
    k.add(boxFaces(0.4, 0.001, 0.4, '+y', 0, 0.45, z), 'white', '#7A5A3A');
    k.add(boxFaces(0.38, 0.45, 0.38, '+x-x+z-z', 0, 0, z), 'iron');
    k.add(boxFaces(0.4, 0.42, 0.001, '+z-z', 0, 0.45, z + 0.2 * sd), 'white', '#7A5A3A');
  }
  return k;
}

/** the scooters' pastel bodies (no make, no badge) */
export const SCOOTER_PAINT = ['#9FC7BE', '#E3B2A4', '#BFD0E6', '#EDDDA2', '#D9D4CA'];
/** A generic step-through scooter, 124, front +z: every body piece is a plain box (a flat
 *  floorboard, an upright leg shield, a square rear body, a flat seat, a square column, a straight
 *  bar and a flat screen), on two 8-sided wheels. Deliberately boxy: never the curved steel
 *  monocoque of the classic Italian scooter (CITY.md 7.2, 13). */
export function scooterKit(variant = 0): Kit {
  const k = new Kit('scooter');
  const paint = SCOOTER_PAINT[variant % SCOOTER_PAINT.length];
  const wheelR = 0.25;
  for (const z of [0.6, -0.58]) k.add(cyl(wheelR, wheelR, 0.11, 8).translate(0, -0.055, 0).rotateZ(Math.PI / 2).translate(0, wheelR, z), 'white', '#1E1E1E');
  k.add(boxFaces(0.36, 0.08, 0.62, '+x-x+y+z-z', 0, 0.2, 0.02), 'white', paint);
  k.add(boxFaces(0.5, 0.62, 0.12, '+x-x+y+z-z', 0, 0.24, 0.38), 'white', paint);
  k.add(boxFaces(0.44, 0.38, 0.7, '+x-x+y+z-z', 0, 0.28, -0.47), 'white', paint);
  k.add(boxFaces(0.34, 0.1, 0.58, '+x-x+y+z-z', 0, 0.66, -0.44), 'white', '#2A2622');
  k.add(boxFaces(0.07, 0.4, 0.07, '+x-x+z-z', 0, 0.86, 0.4), 'iron');
  k.add(boxFaces(0.62, 0.05, 0.05, '+y-y+z-z', 0, 1.0, 0.4), 'iron');
  k.add(boxFaces(0.36, 0.2, 0.001, '+z-z', 0, 1.05, 0.43), 'glass');
  return k;
}

/** the shapes per kind, one per variant (an item's `variant` picks one) */
const SHAPES: Record<string, (() => Kit)[]> = {
  'rome-lamppost': [lamppost], 'rome-nasone': [nasone], 'rome-bollard': [bollard],
  'rome-umbrella': UMBRELLA_CANVAS.map((_, v) => () => umbrellaKit(v)),
  'rome-scooter': SCOOTER_PAINT.map((_, v) => () => scooterKit(v)),
};
export const DRAWN_KINDS = Object.keys(SHAPES);
/** the kinds Low leaves out (CITY.md 7.2) */
export const LOW_DROPS = ['rome-umbrella', 'rome-scooter'];

interface Shape { pos: Float32Array; nor: Float32Array; col: Float32Array; glow: Float32Array; n: number }
let cache: Record<string, Shape[]> | null = null;
function shapes(): Record<string, Shape[]> {
  if (cache) return cache;
  cache = {};
  for (const [kind, makers] of Object.entries(SHAPES)) {
    cache[kind] = makers.map((make) => {
      const g = kitGeometry(make())!;
      return {
        pos: g.getAttribute('position').array as Float32Array, nor: g.getAttribute('normal').array as Float32Array,
        col: g.getAttribute('color').array as Float32Array, glow: g.getAttribute('aGlow').array as Float32Array,
        n: g.getAttribute('position').count,
      };
    });
  }
  return cache;
}
const shapeOf = (S: Record<string, Shape[]>, it: PropItem) => {
  const l = S[it.kind];
  return l[Math.min(l.length - 1, Math.floor(Math.max(0, it.variant) * l.length))];
};
/** Triangles per kind, the most of its variants (the budget: nasone 80, lamp post 70, bollard 30,
 *  umbrella 60, scooter 120). */
export function propTris(): Record<string, number> {
  return Object.fromEntries(Object.entries(shapes()).map(([k, l]) => [k, Math.max(...l.map((s) => s.n / 3))]));
}

/** The furniture build, with what the checks read. */
export interface RomePropsBuild extends PropsBuild {
  /** one LOD per tile: level 0 the tile's mesh, level 1 nothing */
  tiles: THREE.LOD[];
  meshes: THREE.Mesh[];
}

export function buildRomeProps(items: PropItem[], shadows: boolean, preset: QualityPreset | null, signSpots: SignSpot[] = []): RomePropsBuild {
  const group = new THREE.Group();
  group.name = 'rome-props';
  const name = preset?.name ?? 'medium';
  const castable = name === 'high' || name === 'ultra';
  const show = TILE_SHOW[name] ?? TILE_SHOW.medium;
  const lit = { value: 0 };
  const signsOn = name !== 'low' && signSpots.length > 0;
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.1, map: signsOn ? stripTexture() : null });
  material.name = 'romeProps';
  const lamp = new THREE.Color(ROME_LAMP);
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uLit = lit;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLit;\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  // the lantern panes: a faint warmth by day, the lamp's light at night; the shop signs (glow -1)
  // light their pictograms
  totalEmissiveRadiance += vec3(${lamp.r.toFixed(4)}, ${lamp.g.toFixed(4)}, ${lamp.b.toFixed(4)}) * max(vGlow, 0.0) * (0.08 + 2.4 * uLit);
  if (vGlow < -0.5) totalEmissiveRadiance += diffuseColor.rgb * (${SIGN_GLOW.day.toFixed(3)} + ${SIGN_GLOW.night.toFixed(3)} * uLit);`);
  };
  material.customProgramCacheKey = () => 'romeProps';

  const skip = new Set(name === 'low' ? [...EXTRA_KINDS, ...LOW_DROPS] : EXTRA_KINDS);
  const S = shapes();
  const tilesOf = new Map<string, PropItem[]>();
  const keyOf = (it: PropItem) => `${Math.floor((it.x - TILE_ORIGIN[0]) / TILE)},${Math.floor((it.z - TILE_ORIGIN[1]) / TILE)}`;
  const add = (key: string, it: PropItem) => {
    let l = tilesOf.get(key);
    if (!l) tilesOf.set(key, (l = []));
    l.push(it);
  };
  const extra: PropItem[] = [];
  for (const it of items) {
    if (skip.has(it.kind) || !S[it.kind]) continue;
    if (LOW_DROPS.includes(it.kind)) extra.push(it);
    else add(keyOf(it), it);
  }
  // the café sets and scooters join the tiles the rest made (the nearest, when theirs has none),
  // so they never add a tile or a draw
  for (const it of extra) {
    let key = keyOf(it);
    if (!tilesOf.has(key)) {
      let best = Infinity;
      for (const k of tilesOf.keys()) {
        const [tx, tz] = k.split(',').map(Number);
        const d = Math.hypot(TILE_ORIGIN[0] + (tx + 0.5) * TILE - it.x, TILE_ORIGIN[1] + (tz + 0.5) * TILE - it.z);
        if (d < best) { best = d; key = k; }
      }
    }
    add(key, it);
  }
  // the shop signs join the tile they stand in (or the nearest), as glow -1 vertices with uvs
  const signGeo = signsOn ? signGeometry(signSpots) : null;
  const signsOf = new Map<string, number[]>(); // tile -> first vertex of each sign
  if (signGeo) {
    const per = SIGN_TRIS * 3, sp = signGeo.getAttribute('position');
    for (let k = 0; k < signSpots.length; k++) {
      const it = { x: sp.getX(k * per), z: sp.getZ(k * per) };
      let key = `${Math.floor((it.x - TILE_ORIGIN[0]) / TILE)},${Math.floor((it.z - TILE_ORIGIN[1]) / TILE)}`;
      if (!tilesOf.has(key)) {
        let best = Infinity;
        for (const kk of tilesOf.keys()) {
          const [tx, tz] = kk.split(',').map(Number);
          const d = Math.hypot(TILE_ORIGIN[0] + (tx + 0.5) * TILE - it.x, TILE_ORIGIN[1] + (tz + 0.5) * TILE - it.z);
          if (d < best) { best = d; key = kk; }
        }
      }
      let l = signsOf.get(key);
      if (!l) signsOf.set(key, (l = []));
      l.push(k * per);
    }
  }
  const WHITE_U = (STRIP.whiteCell + 0.5) / STRIP.cells;
  const tiles: THREE.LOD[] = [];
  const meshes: THREE.Mesh[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
  for (const [key, list] of tilesOf) {
    const [tx, tz] = key.split(',').map(Number);
    const cx = TILE_ORIGIN[0] + (tx + 0.5) * TILE, cz = TILE_ORIGIN[1] + (tz + 0.5) * TILE;
    const cy = list.reduce((a, it) => a + it.y, 0) / list.length;
    let count = 0;
    for (const it of list) count += shapeOf(S, it).n;
    const mySigns = signsOf.get(key) ?? [];
    const signVerts = SIGN_TRIS * 3;
    count += mySigns.length * signVerts;
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3), glow = new Float32Array(count);
    const uv = signsOn ? new Float32Array(count * 2) : null;
    let o = 0;
    for (const it of list) {
      const s = shapeOf(S, it);
      q.setFromAxisAngle(up, it.rot);
      m.compose(at.set(it.x - cx, it.y - cy, it.z - cz), q, one);
      for (let i = 0; i < s.n; i++) {
        v.fromArray(s.pos, i * 3).applyMatrix4(m).toArray(pos, (o + i) * 3);
        v.fromArray(s.nor, i * 3).applyQuaternion(q).toArray(nor, (o + i) * 3);
      }
      col.set(s.col, o * 3);
      glow.set(s.glow, o);
      if (uv) for (let i = 0; i < s.n; i++) { uv[(o + i) * 2] = WHITE_U; uv[(o + i) * 2 + 1] = 0.5; }
      o += s.n;
    }
    if (signGeo && uv) {
      const sp = signGeo.getAttribute('position'), sn = signGeo.getAttribute('normal'), su = signGeo.getAttribute('uv');
      for (const first of mySigns) {
        for (let i = 0; i < signVerts; i++) {
          const j = first + i, d = o + i;
          pos[d * 3] = sp.getX(j) - cx; pos[d * 3 + 1] = sp.getY(j) - cy; pos[d * 3 + 2] = sp.getZ(j) - cz;
          nor[d * 3] = sn.getX(j); nor[d * 3 + 1] = sn.getY(j); nor[d * 3 + 2] = sn.getZ(j);
          col[d * 3] = 1; col[d * 3 + 1] = 1; col[d * 3 + 2] = 1;
          glow[d] = -1;
          uv[d * 2] = su.getX(j); uv[d * 2 + 1] = su.getY(j);
        }
        o += signVerts;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1));
    if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material);
    mesh.name = `rome-props-${key}`;
    mesh.castShadow = shadows && castable;
    mesh.receiveShadow = true;
    const lod = new THREE.LOD();
    lod.name = `rome-props-tile-${key}`;
    lod.position.set(cx, cy, cz);
    lod.addLevel(mesh, 0);
    lod.addLevel(new THREE.Object3D(), show);
    group.add(lod);
    tiles.push(lod);
    meshes.push(mesh);
  }
  group.updateMatrixWorld(true);
  return {
    group, tiles, meshes,
    update(_time, lights) { lit.value = lights; },
    setShadows(on) { for (const mesh of meshes) mesh.castShadow = on && castable; },
    loadBaked: () => Promise.resolve(),
    dispose() {
      for (const mesh of meshes) mesh.geometry.dispose();
      signGeo?.dispose();
      material.dispose();
      group.clear();
    },
  };
}
