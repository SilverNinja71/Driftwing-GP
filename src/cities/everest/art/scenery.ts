// The six scenery kinds' meshes and colours (CITY.md 9.1, ATMOSPHERE 3.1): juniper mats (`shrub`),
// dwarf rhododendron in flower, tussock grass, granite boulders (`rock`), ice seracs and snow-buried outcrops. Each is three.js primitives with vertex
// colours and the shared scenery material's `aSway` weight; detailed (lod 0) and simple (lod 1).

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { posHash } from '../../../world/treeShapes';

const C = (hex: string) => new THREE.Color(hex);

/** How a part is coloured: from its bottom colour to its top colour over its own height, or per
 *  vertex by a function of the position, the facet normal's up component and the vertex index. */
interface Part {
  g: THREE.BufferGeometry;
  lo: THREE.Color;
  hi?: THREE.Color;
  sway: number;
  paint?: (x: number, y: number, z: number, ny: number, i: number, out: THREE.Color) => void;
  /** soft normals pointing away from this point (foliage) */
  soft?: THREE.Vector3;
}

/** Push every vertex in or out by up to `k` (keyed on position, so shared corners stay together). */
function jitter(g: THREE.BufferGeometry, k: number) {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const f = 1 + (posHash(x, y, z) - 0.5) * 2 * k;
    p.setXYZ(i, x * f, y * f, z * f);
  }
  return g;
}

const tmp = new THREE.Color(), v = new THREE.Vector3(), nv = new THREE.Vector3();
function build(parts: Part[]): THREE.BufferGeometry {
  const geos: THREE.BufferGeometry[] = [];
  for (const part of parts) {
    const g = part.g.index ? part.g.toNonIndexed() : part.g;
    if (g.getAttribute('uv')) g.deleteAttribute('uv');
    g.computeVertexNormals();
    const p = g.getAttribute('position') as THREE.BufferAttribute, n = g.getAttribute('normal') as THREE.BufferAttribute;
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < p.count; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); }
    const col = new Float32Array(p.count * 3), sway = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (part.paint) part.paint(x, y, z, n.getY(i), i, tmp);
      else tmp.copy(part.lo).lerp(part.hi ?? part.lo, y1 > y0 ? (y - y0) / (y1 - y0) : 1);
      const j = 0.94 + posHash(x, y, z) * 0.12;
      col[i * 3] = tmp.r * j; col[i * 3 + 1] = tmp.g * j; col[i * 3 + 2] = tmp.b * j;
      sway[i] = part.sway;
      if (part.soft) {
        v.set(x, y, z).sub(part.soft); v.y *= 1.6; v.normalize();
        nv.set(n.getX(i), n.getY(i), n.getZ(i));
        v.multiplyScalar(0.75).addScaledVector(nv, 0.25).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
    geos.push(g);
  }
  const out = geos.length === 1 ? geos[0] : mergeGeometries(geos)!;
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

// ---- the kinds

const JUNIPER_LO = C('#3e5446'), JUNIPER_HI = C('#5b7058');
/** A dwarf juniper mat, 0.35-0.8 m tall. */
function juniper(lod: number) {
  if (lod) {
    const g = new THREE.IcosahedronGeometry(1, 0).scale(1, 0.4, 0.85).translate(0, 0.2, 0);
    return build([{ g, lo: JUNIPER_LO, hi: JUNIPER_HI, sway: 0.15, soft: new THREE.Vector3(0, -0.2, 0) }]);
  }
  const a = jitter(new THREE.IcosahedronGeometry(1, 1), 0.08).scale(1, 0.38, 0.85).translate(0, 0.18, 0);
  // the second lobe is an octahedron, not ATMOSPHERE's icosahedron: 12 triangles fewer keeps the
  // windhorse grid's scatter under 73 k triangles (DECISIONS.md, P6)
  const b = jitter(new THREE.OctahedronGeometry(0.6, 0), 0.08).scale(1, 0.45, 1).rotateY(0.4).translate(0.6, 0.33, 0.2);
  const soft = new THREE.Vector3(0.1, -0.2, 0);
  return build([{ g: a, lo: JUNIPER_LO, hi: JUNIPER_HI, sway: 0.15, soft }, { g: b, lo: JUNIPER_LO, hi: JUNIPER_HI, sway: 0.15, soft }]);
}

const LEAF_LO = C('#3f4f34'), LEAF_HI = C('#56663f'), FLOWER = C('#e08aa8');
/** A dwarf rhododendron in flower, about 1.1 m tall. */
function rhodo(lod: number) {
  if (lod) {
    const g = new THREE.IcosahedronGeometry(0.7, 0).scale(1, 0.85, 1).translate(0, 0.5, 0);
    return build([{ g, lo: LEAF_LO, hi: FLOWER.clone().lerp(LEAF_HI, 0.55), sway: 0.2, soft: new THREE.Vector3(0, 0.2, 0) }]);
  }
  const soft = new THREE.Vector3(0, 0.35, 0);
  const leaves = jitter(new THREE.IcosahedronGeometry(0.6, 1), 0.1).scale(1.1, 0.85, 1.05).translate(0, 0.5, 0);
  const f1 = jitter(new THREE.IcosahedronGeometry(0.4, 0), 0.1).scale(1, 0.75, 1).translate(0.18, 0.92, 0.08);
  const f2 = jitter(new THREE.IcosahedronGeometry(0.4, 0), 0.1).scale(1, 0.75, 1).translate(-0.24, 0.84, -0.16);
  return build([
    { g: leaves, lo: LEAF_LO, hi: LEAF_HI, sway: 0.2, soft },
    { g: f1, lo: FLOWER, sway: 0.2, soft },
    { g: f2, lo: FLOWER, sway: 0.2, soft },
  ]);
}

const TUSSOCK_BASE = C('#6b5f3e'), BLADE = C('#8a7a4e'), TIP = C('#c8b27a');
/** Bunch grass: nine blades leaning out 10-30 degrees from an open base cone. */
function tussock(lod: number) {
  if (lod) {
    const g = new THREE.ConeGeometry(0.45, 0.6, 5, 1, true).translate(0, 0.22, 0);
    return build([{ g, lo: TUSSOCK_BASE, hi: TIP, sway: 1 }]);
  }
  const parts: Part[] = [{ g: new THREE.ConeGeometry(0.35, 0.3, 6, 1, true).translate(0, 0.1, 0), lo: TUSSOCK_BASE, hi: BLADE, sway: 0 }];
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2 + posHash(k, 1, 2) * 0.6;
    const lean = (10 + 20 * posHash(k, 3, 4)) * (Math.PI / 180);
    const h = 0.7 * (0.8 + 0.3 * posHash(k, 5, 6));
    const g = new THREE.ConeGeometry(0.05, h, 3, 1, true).translate(0, h / 2, 0);
    g.rotateZ(lean); g.rotateY(a); g.translate(Math.cos(a) * 0.12, 0.05, -Math.sin(a) * 0.12);
    parts.push({ g, lo: BLADE, hi: TIP, sway: 1 });
  }
  return build(parts);
}

const GRANITE = C('#5f5c59'), UNDER = C('#3f3d3c'), LICHEN = C('#b8742e');
/** A granite boulder: flattened, jittered 18 %, sunk 28 % of its height; lichen on every 13th
 *  vertex. */
function boulder(lod: number) {
  const g = new THREE.IcosahedronGeometry(1, lod ? 0 : 1);
  if (!lod) jitter(g, 0.18);
  g.scale(1, 0.7, 0.9);
  g.translate(0, 0.7 * (1 - 2 * 0.28), 0); // the bottom 28 % of its height below the ground
  const top = 0.7 * 1.44;
  return build([{
    g, lo: GRANITE, sway: 0,
    paint: (_x, y, _z, ny, i, out) => {
      if (!lod && i % 13 === 0 && ny > 0) { out.copy(LICHEN); return; }
      out.copy(UNDER).lerp(GRANITE, Math.min(1, Math.max(0, (y + 0.1) / (top * 0.6))));
    },
  }]);
}

const ICE_BASE = C('#5fa9c6'), ICE_BODY = C('#a9d6e6'), ICE_TOP = C('#e8f4f8');
const iceAt = (t: number, out: THREE.Color) => (t < 0.5 ? out.copy(ICE_BASE).lerp(ICE_BODY, t / 0.5) : out.copy(ICE_BODY).lerp(ICE_TOP, (t - 0.5) / 0.5));
/** An ice block 3 m tall: a five-sided column with a tilted, ragged top and a slab leaning on it. */
function serac(lod: number) {
  const H = 3, base = -0.3;
  const paint = (_x: number, y: number, _z: number, ny: number, _i: number, out: THREE.Color) => {
    iceAt(Math.min(1, Math.max(0, (y - base) / H)), out);
    if (ny > 0.6) out.lerp(ICE_TOP, 0.7);
  };
  if (lod) {
    const g = new THREE.CylinderGeometry(0.9, 1.15, H, 5, 1, true).translate(0, H / 2 + base, 0);
    return build([{ g, lo: ICE_BODY, sway: 0, paint }]);
  }
  const g = new THREE.CylinderGeometry(0.9, 1.15, H, 5, 2).translate(0, H / 2 + base, 0);
  // the top ring tilted 20 degrees and jittered
  const p = g.getAttribute('position') as THREE.BufferAttribute, tilt = Math.tan((20 * Math.PI) / 180);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y > H + base - 0.01) {
      const x = p.getX(i), z = p.getZ(i);
      p.setXYZ(i, x * (0.9 + 0.2 * posHash(x, y, z)), y + x * tilt + (posHash(z, x, y) - 0.5) * 0.3, z * (0.9 + 0.2 * posHash(z, y, x)));
    }
  }
  const slab = new THREE.BoxGeometry(1, 1.2, 0.9).translate(0, 0.6, 0).rotateZ(-0.35).translate(1.05, base + 0.15, 0.25);
  return build([{ g, lo: ICE_BODY, sway: 0, paint }, { g: slab, lo: ICE_BODY, sway: 0, paint }]);
}

const OUTCROP = C('#4e4b4a'), SNOW = C('#dfe6ec');
/** A rock outcrop half buried in snow: snow on every face that looks up more than 0.45. */
function snowrock(lod: number) {
  const g = new THREE.IcosahedronGeometry(1, lod ? 0 : 1);
  if (!lod) jitter(g, 0.15);
  g.scale(1.3, 0.55, 1.1);
  return build([{ g, lo: OUTCROP, sway: 0, paint: (_x, _y, _z, ny, _i, out) => { out.copy(ny > 0.45 ? SNOW : OUTCROP); } }]);
}

/** One kind's shape at scale 1, at a level of detail (0 is the nearest). */
export function sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry {
  switch (kind) {
    case 'shrub': return juniper(lod);
    case 'rhodo': return rhodo(lod);
    case 'tussock': return tussock(lod);
    case 'serac': return serac(lod);
    case 'snowrock': return snowrock(lod);
    default: return boulder(lod);
  }
}

/** Per-instance colour from a 0..1 tint: rock a little lighter or warmer; plants greener or drier;
 *  seracs vary only in blue, so ice never turns green. */
export function sceneryColour(kind: string, t: number, out: THREE.Color): void {
  const j = (t * 7.3) % 1, k = (t * 3.1) % 1;
  switch (kind) {
    case 'serac': out.setRGB(1, 1, 0.92 + t * 0.16); return;
    case 'rock': case 'snowrock': { const l = 0.88 + t * 0.24; out.setRGB(l * (0.98 + j * 0.06), l, l * (0.97 + k * 0.04)); return; }
    case 'rhodo': out.setRGB(0.9 + t * 0.2, 0.9 + j * 0.16, 0.9 + k * 0.16); return;
    default: out.setRGB(0.88 + t * 0.22, 0.9 + j * 0.16, 0.86 + k * 0.14);
  }
}
