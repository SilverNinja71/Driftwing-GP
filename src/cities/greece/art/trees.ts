// The scenery's shapes and colours (CITY.md 9.1-9.2), and the cypress rows' prop shape (9.3).
// Six kinds: Greece's own olive (a gnarled split trunk under three grey-green crowns), the game's
// cypress, the Aleppo pine and the agave (atmo/kinds.ts), and the game's bush (`shrub`) and rock.
// Shrubs and rocks are drawn pale: their whole colour comes from sceneryColour by `t`.

import * as THREE from 'three';
import { mulberry32 } from '../../../core/rng';
import { C, posHash, blob, trunk, assemble, type Part } from '../../../world/treeShapes';
import type { Shape } from './props';

// the cypress was #26391f, which read as flat black cut-outs against Greece's dawn and dusk skies
export const COLOURS = {
  olive: '#7f8c68', oliveTrunk: '#7a7266', cypress: '#3a5a2e', cypressBark: '#5b4a3a',
  pine: '#56703a', pineBark: '#6e5a48', agave: '#7f9a8f',
} as const;

/** A trunk roughened by position, so the olive's bark reads as gnarled. */
function gnarl(g: THREE.BufferGeometry, amount: number) {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + (posHash(Math.round(x * 40), Math.round(y * 10), Math.round(z * 40)) - 0.5) * amount;
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  return g;
}

/** Greece's own olive: a short twisted bole that splits in two, three crowns (216 / 50 tris). */
function olive(lod: number) {
  const bark = C(COLOURS.oliveTrunk), leaf = C(COLOURS.olive);
  const parts: Part[] = [];
  if (lod) {
    parts.push({ geo: trunk(2.3, 0.34, 0.2, 5, [0.08, -0.04], -0.2), colour: bark, sway: 0, shade: [0.7, 1] }); // 30
    parts.push({ geo: blob(0, [2.6, 1.55, 2.45], [0.1, 3.75, -0.1], 0.2), colour: leaf, sway: 1, shade: [0.55, 1.05] }); // 20
    return assemble(parts, new THREE.Vector3(0, 3.6, 0));
  }
  // the bole (36) and its two leaning limbs (30 each)
  parts.push({ geo: gnarl(trunk(1.5, 0.38, 0.27, 6, [0.07, -0.03], -0.15), 0.35), colour: bark, sway: 0, shade: [0.65, 1] });
  const a = gnarl(trunk(1.9, 0.22, 0.11, 5, [0.42, -0.12], 0.25), 0.3).translate(0.12, 1.35, -0.04);
  const b = gnarl(trunk(1.7, 0.2, 0.1, 5, [-0.4, 0.22], -0.2), 0.3).translate(0.08, 1.35, 0.02);
  parts.push({ geo: a, colour: bark, sway: 0, shade: [0.75, 1] }, { geo: b, colour: bark, sway: 0, shade: [0.75, 1] });
  // three grey-green crowns: the main one (80) and two side ones (20 each)
  parts.push({ geo: blob(1, [1.95, 1.2, 1.85], [0.55, 3.95, -0.15], 0.38), colour: leaf, sway: 1, shade: [0.5, 1.08] });
  parts.push({ geo: blob(0, [1.45, 0.95, 1.35], [-1.25, 3.35, 0.55], 0.25), colour: leaf, sway: 1, shade: [0.5, 1.06] });
  parts.push({ geo: blob(0, [1.3, 0.9, 1.3], [1.55, 3.2, -1.0], 0.25), colour: leaf, sway: 1, shade: [0.5, 1.06] });
  return assemble(parts, new THREE.Vector3(0.2, 3.5, -0.1));
}

/** The cypress's parts (the game's cypress): a short trunk and a lathed flame (192 / 90 tris). */
function cypressParts(lod: number) {
  const tr = trunk(1.2, 0.18, 0.15, 5, [0, 0]);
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
  return { trunk: tr, crown: g };
}

function cypress(lod: number) {
  const { trunk: tr, crown } = cypressParts(lod);
  return assemble([
    { geo: tr, colour: C(COLOURS.cypressBark), sway: 0 },
    { geo: crown, colour: C(COLOURS.cypress), sway: 0.6, shade: [0.55, 1.05] },
  ], new THREE.Vector3(0, 5.5, 0));
}

/** Aleppo pine (atmo/kinds.ts): a leaning trunk and an open, irregular crown (356 / 50 tris). */
function pine(lod: number) {
  const parts: Part[] = [];
  const H = 7.5;
  parts.push({ geo: trunk(H, 0.3, 0.16, lod ? 5 : 6, [0.14, 0.05], 0.6), colour: C(COLOURS.pineBark), sway: 0 });
  const cl: [number, number, number, number][] = lod
    ? [[1.2, H + 0.4, 0.3, 3.4]]
    : [[0.9, H + 0.6, 0.2, 2.4], [2.9, H - 0.4, 0.9, 1.7], [-0.9, H - 0.2, -0.8, 1.8], [1.6, H + 1.4, -1.1, 1.5]];
  for (const [x, y, z, r] of cl) {
    parts.push({ geo: blob(lod ? 0 : 1, [r * 1.1, r * 0.55, r], [x, y, z], lod ? 0.2 : 0.45), colour: C(COLOURS.pine), sway: 1, shade: [0.5, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(1.0, H + 0.2, 0));
}

/** The game's bush, pale (maquis, thyme or oleander by its instance colour) (80 / 40 tris). */
function shrub(lod: number) {
  const rng = mulberry32(5 * 97 + lod * 13);
  const parts: Part[] = [];
  const n = lod ? 2 : 4;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rng();
    const r = 0.75 + rng() * 0.35;
    const d = k === 0 ? 0 : 0.55;
    parts.push({ geo: blob(0, [r, r * 0.75, r], [Math.cos(a) * d, r * 0.55, Math.sin(a) * d], 0.3), colour: C(k % 2 ? '#f2f4ec' : '#e2e6da'), sway: 0.35, shade: [0.5, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0, 0.3, 0));
}

/** The game's rock, pale (limestone, volcanic or ash by its instance colour): a flat base (80 / 20). */
function rock(lod: number) {
  const g = new THREE.IcosahedronGeometry(1, lod ? 0 : 1);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.78 + posHash(x, y, z) * 0.42;
    p.setXYZ(i, x * k * 1.25, Math.max(-0.4, y * k * 0.72) + 0.3, z * k);
  }
  return assemble([{ geo: g, colour: C('#f4f1ea'), sway: 0, shade: [0.66, 1.05] }], null);
}

/** Agave (atmo/kinds.ts): a rosette of stiff flattened leaves; LOD1 keeps half (56 / 21 tris). */
function agave(lod: number) {
  const rng = mulberry32(711 + lod);
  const parts: Part[] = [];
  const n = lod ? 7 : 14;
  for (let k = 0; k < n; k++) {
    const len = 0.8 + rng() * 0.6;
    const leaf = new THREE.ConeGeometry(0.13, len, lod ? 3 : 4, 1, true);
    leaf.scale(1, 1, 0.38);
    leaf.translate(0, len / 2, 0);
    leaf.rotateX(0.35 + (k / n) * 0.9 + rng() * 0.15);
    leaf.rotateY((k / n) * Math.PI * 2 * 2.618 + rng() * 0.3);
    parts.push({ geo: leaf, colour: C(COLOURS.agave), sway: 0.15, shade: [0.6, 1.1] });
  }
  return assemble(parts, null);
}

/** One kind's shape at scale 1, at a level of detail (0 is the nearest). */
export function sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry {
  switch (kind) {
    case 'olive': return olive(lod);
    case 'cypress': return cypress(lod);
    case 'pine': return pine(lod);
    case 'shrub': return shrub(lod);
    case 'rock': return rock(lod);
    default: return agave(lod);
  }
}

/** CITY.md 9.2: [upper end of the t range, colour]. */
export const SHRUB_COLOURS: [number, string][] = [[0.5, '#4b5d35'], [0.9, '#7c8360'], [0.95, '#d97a9a'], [1, '#efe7dc']];
export const ROCK_COLOURS: [number, string][] = [[0.33, '#c2b49b'], [0.66, '#5d4438'], [1, '#7d746b']];
const _tmp = new THREE.Color();

/** Per-instance colour by t (CITY.md 9.2): shrubs and rocks take a whole colour from their t range,
 *  ±6 % by t's place within it; the trees and agaves (coloured in their vertices) the shared jitter. */
export function sceneryColour(kind: string, t: number, out: THREE.Color): void {
  const table = kind === 'shrub' ? SHRUB_COLOURS : kind === 'rock' ? ROCK_COLOURS : null;
  if (!table) {
    const k = 0.86 + 0.26 * t;
    out.setRGB(k, k, k);
    return;
  }
  let lo = 0;
  for (let i = 0; i < table.length; i++) {
    const [hi, hex] = table[i];
    if (t < hi || i === table.length - 1) {
      const f = Math.min(1, Math.max(0, (t - lo) / (hi - lo)));
      out.copy(_tmp.set(hex)).multiplyScalar(0.94 + 0.12 * f);
      return;
    }
    lo = hi;
  }
}

// ---------------------------------------------------------------------------- the cypress rows

let rowParts: { trunk: THREE.BufferGeometry; crown: THREE.BufferGeometry } | null = null;
const _rowCol = new THREE.Color(), _rowBark = new THREE.Color(COLOURS.cypressBark);

/** A row cypress: the scenery cypress's detailed shape, baked into the prop cells (CITY.md 9.3). */
const cypressRow: Shape = (b, item) => {
  if (!rowParts) {
    rowParts = cypressParts(0);
    rowParts.trunk.computeVertexNormals();
    rowParts.crown.computeVertexNormals();
  }
  b.add(rowParts.trunk, _rowBark);
  b.add(rowParts.crown, _rowCol.set(COLOURS.cypress).multiplyScalar(0.88 + 0.24 * item.variant));
};

export const TREE_SHAPES: Record<string, Shape> = {
  cypress_row: cypressRow,
};
