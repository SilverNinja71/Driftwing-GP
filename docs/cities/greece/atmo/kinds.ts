// Greece's six scenery kinds: geometry recipes and their real triangle counts. The helpers are
// copies of scenery.ts's blob/trunk/assemble (read-only), so the counts are what the game builds.
import * as THREE from '/home/user/driftwing-gp/node_modules/three/build/three.module.js';
import { mergeGeometries } from '/home/user/driftwing-gp/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import { kindGeometry } from '/home/user/driftwing-gp/src/world/scenery';
import { mulberry32 } from '/home/user/driftwing-gp/src/core/rng';

const C = (hex: string) => new THREE.Color(hex);
function posHash(x: number, y: number, z: number) { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }
interface Part { geo: THREE.BufferGeometry; colour: THREE.Color; sway: number; shade?: [number, number] }
function blob(detail: number, r: [number, number, number], at: [number, number, number], lump: number) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + (posHash(x, y, z) - 0.5) * lump; p.setXYZ(i, x * k * r[0] + at[0], y * k * r[1] + at[1], z * k * r[2] + at[2]); }
  return g;
}
function trunk(h: number, r0: number, r1: number, sides: number, lean: [number, number], bend = 0) {
  const g = new THREE.CylinderGeometry(r1, r0, h, sides, 3, true);
  g.translate(0, h / 2, 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h; const b = t * t * bend; p.setX(i, p.getX(i) + lean[0] * t * h + b); p.setZ(i, p.getZ(i) + lean[1] * t * h); }
  return g;
}
function assemble(parts: Part[], centre: THREE.Vector3 | null) {
  const geos: THREE.BufferGeometry[] = [];
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    g.deleteAttribute('uv'); g.computeVertexNormals();
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3), sway = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { col[i * 3] = part.colour.r; col[i * 3 + 1] = part.colour.g; col[i * 3 + 2] = part.colour.b; sway[i] = part.sway; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
    geos.push(g);
  }
  const m = mergeGeometries(geos)!; m.computeBoundingSphere(); void centre; return m;
}

/** Agave (century plant): a rosette of stiff, flattened leaves, blue-grey. LOD1 keeps half the leaves. */
export function agave(lod: number) {
  const rng = mulberry32(711 + lod);
  const parts: Part[] = [];
  const n = lod ? 7 : 14;
  for (let k = 0; k < n; k++) {
    const len = 0.8 + rng() * 0.6;
    const leaf = new THREE.ConeGeometry(0.13, len, lod ? 3 : 4, 1, true);
    leaf.scale(1, 1, 0.38); // flattened blade
    leaf.translate(0, len / 2, 0);
    const tilt = 0.35 + (k / n) * 0.9 + rng() * 0.15; // inner leaves upright, outer ones splayed
    leaf.rotateX(tilt);
    leaf.rotateY((k / n) * Math.PI * 2 * 2.618 + rng() * 0.3); // golden-angle spiral
    parts.push({ geo: leaf, colour: C('#7f9a8f'), sway: 0.15, shade: [0.6, 1.1] });
  }
  return assemble(parts, null);
}

/** Aleppo pine, the islands' pine: a leaning trunk and an open, irregular crown (cheaper than the coast's stone pine). */
export function aleppo(lod: number) {
  const parts: Part[] = [];
  const H = 7.5;
  parts.push({ geo: trunk(H, 0.3, 0.16, lod ? 5 : 6, [0.14, 0.05], 0.6), colour: C('#6e5a48'), sway: 0 });
  const cl: [number, number, number, number][] = lod ? [[1.2, H + 0.4, 0.3, 3.4]] : [[0.9, H + 0.6, 0.2, 2.4], [2.9, H - 0.4, 0.9, 1.7], [-0.9, H - 0.2, -0.8, 1.8], [1.6, H + 1.4, -1.1, 1.5]];
  for (const [x, y, z, r] of cl) parts.push({ geo: blob(lod ? 0 : 1, [r * 1.1, r * 0.55, r], [x, y, z], lod ? 0.2 : 0.45), colour: C('#56703a'), sway: 1 });
  return assemble(parts, null);
}

const tri = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
const box = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); const b = g.boundingBox!; return `h ${b.max.y.toFixed(1)} m, ${(b.max.x - b.min.x).toFixed(1)} x ${(b.max.z - b.min.z).toFixed(1)} m`; };
if (process.argv[1]?.endsWith('kinds.ts')) {
  for (const [name, f] of [['agave', agave], ['aleppo', aleppo]] as const) console.log(name.padEnd(8), [0, 1].map((l) => `lod${l} ${tri(f(l))} tris, ${box(f(l))}`).join(' | '));
  for (const k of ['olive', 'cypress', 'pine', 'bush', 'rock'] as const) console.log(k.padEnd(8), [0, 1].map((l) => `lod${l} ${tri(kindGeometry(k, l))} tris`).join(' | '));
}
