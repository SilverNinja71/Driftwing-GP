// Venice's street and campo props (CITY.md §10.5, LANDMARKS §10), drawn in code: café sets, the café
// orchestra stands, Istrian wellheads, market stalls with striped awnings, crates and the campi's
// plane trees. Everything stands still, so it is merged in world space into one mesh per 160 m cell
// (Japan's way), with a shadow copy per cell on the scenery shadow layer (7) holding only the props
// tall enough to throw a shadow worth drawing. Kinds in CHECK_KINDS (the landmarks, the fabric, the
// pontoons, the gate's dress) are check-only and draw nothing here; so does any kind this file
// doesn't know (other packages draw their own pieces).

import * as THREE from 'three';
import type { PropItem } from '../../../../world/propsLayout';
import type { PropsBuild } from '../../../../world/meshKit';
import { CHECK_KINDS } from '../../checks';
import { sceneryGeometry } from './trees';

/** A part of a prop: a shape and its colour (sRGB hex), or the shape's own vertex colours. */
interface Part { geo: THREE.BufferGeometry; colour?: string }

const ISTRIAN = '#ece6d8', IRON = '#25272a', TIMBER = '#6b4a2e', CANVAS = '#e9e1cc', MARBLE = '#f1ede4';
const CHAIR = ['#2f4a3a', '#2a2a2e', '#8a6a3c', '#6e2a26'];
const AWNING = ['#b8433a', '#3f6a4a', '#2f5a86', '#c98a2e'];
const CRATE = ['#9a7a4e', '#b08f5c', '#7d6040'];

/** The kinds that cast into the shadow pass (the low café sets and crates don't). */
const CASTERS = new Set(['cafe-stand', 'wellhead', 'stall', 'plane-tree']);
/** Merge cell size (m). */
export const PROP_CELL = 160;

const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/** A cylinder from y0 up to y1. */
const post = (r0: number, r1: number, y0: number, y1: number, sides: number, x = 0, z = 0, open = true) =>
  new THREE.CylinderGeometry(r1, r0, y1 - y0, sides, 1, open).translate(x, (y0 + y1) / 2, z);

/** A round marble-topped table and two bistro chairs facing across it (about 80 triangles). */
function cafeSet(variant: number): Part[] {
  const chair = CHAIR[Math.floor(variant * 4) % 4];
  const parts: Part[] = [
    { geo: post(0.38, 0.38, 0.72, 0.76, 6, 0, 0, false), colour: MARBLE },
    { geo: post(0.05, 0.05, 0, 0.72, 3), colour: IRON },
  ];
  for (const a of [0.3, 0.3 + Math.PI]) {
    // the seat as one block down to the ground (its legs read as a dark frame from a car), the back
    const seat = box(0.42, 0.47, 0.42, 0, 0.235, 0), back = box(0.42, 0.4, 0.04, 0, 0.67, 0.2);
    for (const g of [seat, back]) g.rotateY(a).translate(Math.sin(a) * 0.72, 0, Math.cos(a) * 0.72);
    parts.push({ geo: seat, colour: chair }, { geo: back, colour: chair });
  }
  return parts;
}

/** A café orchestra stand: a 6 x 4 m timber platform, four iron posts and a canvas canopy. */
function cafeStand(): Part[] {
  const parts: Part[] = [
    { geo: box(6, 0.5, 4, 0, 0.25, 0), colour: TIMBER },
    { geo: box(6.1, 0.06, 4.1, 0, 0.53, 0), colour: '#8e1b1b' },
  ];
  for (const [x, z] of [[-2.8, -1.8], [2.8, -1.8], [-2.8, 1.8], [2.8, 1.8]]) parts.push({ geo: post(0.06, 0.06, 0.5, 2.9, 5, x, z), colour: IRON });
  // a low hipped canopy
  const roof = new THREE.ConeGeometry(4.1, 0.6, 4, 1, true).rotateY(Math.PI / 4).scale(1, 1, 0.68).translate(0, 3.2, 0);
  parts.push({ geo: roof, colour: CANVAS });
  for (const x of [-1.6, 0, 1.6]) parts.push({ geo: box(0.4, 0.3, 0.03, x, 1.6, 0.6), colour: IRON }, { geo: post(0.015, 0.015, 0.5, 1.5, 3, x, 0.6), colour: IRON });
  return parts;
}

/** An Istrian octagonal wellhead 2.6 m wide with a carved band and an iron bar on two posts. */
function wellhead(): Part[] {
  const drum = new THREE.LatheGeometry([
    new THREE.Vector2(1.42, 0), new THREE.Vector2(1.42, 0.18), new THREE.Vector2(1.22, 0.2), new THREE.Vector2(1.18, 0.5),
    new THREE.Vector2(1.28, 0.56), new THREE.Vector2(1.28, 0.7), new THREE.Vector2(1.16, 0.74), new THREE.Vector2(1.16, 0.96),
    new THREE.Vector2(1.3, 1.0), new THREE.Vector2(1.3, 1.1), new THREE.Vector2(0.95, 1.1),
  ], 8);
  return [
    { geo: drum, colour: ISTRIAN },
    { geo: post(0.94, 0.94, 0.6, 1.08, 8, 0, 0, false), colour: '#3a3e3c' }, // dark water inside
    { geo: post(0.05, 0.05, 1.1, 2.1, 4, -0.9, 0), colour: IRON },
    { geo: post(0.05, 0.05, 1.1, 2.1, 4, 0.9, 0), colour: IRON },
    { geo: box(1.9, 0.06, 0.06, 0, 2.1, 0), colour: IRON },
  ];
}

/** A crate stack: three slatted boxes. */
function crates(variant: number): Part[] {
  const k = Math.floor(variant * 3);
  return [
    { geo: box(0.7, 0.4, 0.5, -0.2, 0.2, 0), colour: CRATE[k % 3] },
    { geo: box(0.7, 0.4, 0.5, 0.45, 0.2, 0.1), colour: CRATE[(k + 1) % 3] },
    { geo: box(0.7, 0.4, 0.5, 0.1, 0.6, 0.05), colour: CRATE[(k + 2) % 3] },
  ];
}

/** A market stall: a trestle of crates under a striped awning on four poles (front +z). */
function stall(variant: number): Part[] {
  const col = AWNING[Math.floor(variant * 4) % 4];
  const parts: Part[] = [
    { geo: box(2.6, 0.08, 1.2, 0, 0.88, 0), colour: TIMBER },
    { geo: box(2.4, 0.8, 1.0, 0, 0.42, 0), colour: '#5a4030' },
    { geo: box(0.7, 0.22, 0.5, -0.8, 1.03, 0.1), colour: CRATE[0] },
    { geo: box(0.7, 0.22, 0.5, 0.0, 1.03, 0.1), colour: '#b8c4c8' }, // ice
    { geo: box(0.7, 0.22, 0.5, 0.8, 1.03, 0.1), colour: CRATE[1] },
  ];
  for (const [x, z, h] of [[-1.4, -0.75, 2.85], [1.4, -0.75, 2.85], [-1.4, 0.95, 2.25], [1.4, 0.95, 2.25]]) {
    parts.push({ geo: post(0.035, 0.035, 0, h, 4, x, z), colour: TIMBER });
  }
  // six stripes sloping down to the front
  for (let k = 0; k < 6; k++) {
    const x = -1.5 + 0.25 + k * 0.5;
    const g = box(0.5, 0.03, 2.1, x, 0, 0).rotateX(0.27).translate(0, 2.6, 0.12);
    parts.push({ geo: g, colour: k % 2 ? CANVAS : col });
  }
  // the valance along the front
  parts.push({ geo: box(3.0, 0.22, 0.02, 0, 2.2, 1.2), colour: col });
  return parts;
}

/** A plane tree for the campi and the gardens: the scenery's broadleaf, its own colours. */
function planeTree(): Part[] {
  return [{ geo: sceneryGeometry('tree', 0) }];
}

function shapeOf(kind: string, variant: number): Part[] {
  switch (kind) {
    case 'cafe-set': return cafeSet(variant);
    case 'cafe-stand': return cafeStand();
    case 'wellhead': return wellhead();
    case 'stall': return stall(variant);
    case 'crates': return crates(variant);
    case 'plane-tree': return planeTree();
    default: return [];
  }
}

/** A prop's triangles, in its own frame: positions, normals and colours (linear). */
interface Baked { pos: Float32Array; nor: Float32Array; col: Float32Array; count: number }

function bake(parts: Part[]): Baked {
  const geos = parts.map((p) => {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo;
    if (g !== p.geo) p.geo.dispose();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    return g;
  });
  const count = geos.reduce((n, g) => n + g.getAttribute('position').count, 0);
  const out: Baked = { pos: new Float32Array(count * 3), nor: new Float32Array(count * 3), col: new Float32Array(count * 3), count };
  const c = new THREE.Color();
  let at = 0;
  geos.forEach((g, k) => {
    const p = g.getAttribute('position') as THREE.BufferAttribute, n = g.getAttribute('normal') as THREE.BufferAttribute;
    const vc = g.getAttribute('color') as THREE.BufferAttribute | undefined;
    const hex = parts[k].colour;
    if (hex) c.set(hex);
    for (let i = 0; i < p.count; i++, at++) {
      out.pos[at * 3] = p.getX(i); out.pos[at * 3 + 1] = p.getY(i); out.pos[at * 3 + 2] = p.getZ(i);
      out.nor[at * 3] = n.getX(i); out.nor[at * 3 + 1] = n.getY(i); out.nor[at * 3 + 2] = n.getZ(i);
      if (!hex && vc) { out.col[at * 3] = vc.getX(i); out.col[at * 3 + 1] = vc.getY(i); out.col[at * 3 + 2] = vc.getZ(i); }
      else { out.col[at * 3] = c.r; out.col[at * 3 + 1] = c.g; out.col[at * 3 + 2] = c.b; }
    }
    g.dispose();
  });
  return out;
}

/** Shapes that differ by variant are baked once per look. */
function cacheKey(it: PropItem) {
  switch (it.kind) {
    case 'cafe-set': case 'stall': return `${it.kind}:${Math.floor(it.variant * 4) % 4}`;
    case 'crates': return `${it.kind}:${Math.floor(it.variant * 3) % 3}`;
    default: return it.kind;
  }
}

/** Merge a cell's items into one geometry. */
function mergeCell(list: { item: PropItem; b: Baked }[]): THREE.BufferGeometry {
  const count = list.reduce((n, e) => n + e.b.count, 0);
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const v = new THREE.Vector3(), s = new THREE.Vector3(), at = new THREE.Vector3();
  let o = 0;
  for (const { item, b } of list) {
    const sc = item.scale ?? 1;
    q.setFromAxisAngle(up, item.rot);
    m.compose(at.set(item.x, item.y, item.z), q, s.set(sc, sc, sc));
    for (let i = 0; i < b.count; i++) {
      v.fromArray(b.pos, i * 3).applyMatrix4(m).toArray(pos, (o + i) * 3);
      v.fromArray(b.nor, i * 3).applyQuaternion(q).toArray(nor, (o + i) * 3);
    }
    col.set(b.col, o * 3);
    o += b.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}

const CHECK = new Set(CHECK_KINDS);
/** The scenery shadow layer (world/scenery.ts's SCENERY_SHADOW_LAYER; not imported, as that module
 *  loads the city art registry). */
const SHADOW_LAYER = 7;

export function buildProps(items: PropItem[], shadows: boolean): PropsBuild {
  const group = new THREE.Group();
  group.name = 'venice-props';
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  const baked = new Map<string, Baked>();
  const cells = new Map<string, { item: PropItem; b: Baked }[]>();
  for (const it of items) {
    if (CHECK.has(it.kind)) continue;
    const key = cacheKey(it);
    let b = baked.get(key);
    if (!b) {
      const parts = shapeOf(it.kind, it.variant);
      if (!parts.length) continue;
      baked.set(key, (b = bake(parts)));
    }
    const ck = `${Math.floor(it.x / PROP_CELL)},${Math.floor(it.z / PROP_CELL)}`;
    let list = cells.get(ck);
    if (!list) cells.set(ck, (list = []));
    list.push({ item: it, b });
  }
  const meshes: THREE.Mesh[] = [], casters: THREE.Mesh[] = [];
  for (const [ck, list] of cells) {
    const mesh = new THREE.Mesh(mergeCell(list), material);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.name = `venice-props-${ck}`;
    group.add(mesh);
    meshes.push(mesh);
    const tall = list.filter((e) => CASTERS.has(e.item.kind));
    if (!tall.length) continue;
    // the shadow copy: only the sun's shadow camera draws this layer
    const copy = new THREE.Mesh(mergeCell(tall), material);
    copy.layers.set(SHADOW_LAYER);
    copy.castShadow = true;
    copy.receiveShadow = false;
    copy.visible = shadows;
    copy.name = `venice-props-shadow-${ck}`;
    group.add(copy);
    casters.push(copy);
  }
  return {
    group,
    update() {},
    setShadows(on) {
      for (const c of casters) c.visible = on;
    },
    loadBaked: () => Promise.resolve(),
    dispose() {
      for (const mesh of [...meshes, ...casters]) mesh.geometry.dispose();
      material.dispose();
      group.clear();
    },
  };
}
