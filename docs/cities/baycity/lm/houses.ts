// Victorian rowhouses (the city's fabric) at three detail levels, Painted Row's seven heroes, and the
// lot fill along every street of the layout's grid. Local frame: the front face at z = 0 facing +z (the
// street), the house back to z = -d, x across; y = 0 at the sidewalk in front of the house's middle.
import * as THREE from 'three';
import { Kit, box, sbox, plate, gableEnd, prism, mesh, quad, V } from './geo.ts';

export const PASTEL: Record<string, string> = { lavender: '#b9a9d6', mint: '#a8d8c0', butter: '#f0dc8c', rose: '#e8a9a9', sky: '#a9c8e8', cream: '#f2e6c8', sage: '#b5c4a0', coral: '#e08a6a', teal: '#5e9c9a', plum: '#8c6a8c', ochre: '#d7a64e', slate: '#7f93a8' };
export const TRIM = '#f7f4ee', ROOF = '#55514f', SHINGLE = '#c9b8a0', STEP = '#a39d94', GLASS = '#3b4352', DOOR = '#6b3b2e', PLINTH = '#9e978c';

export interface HouseSpec {
  w: number; d: number; plinth: number; floors: 2 | 3; type: 'gable' | 'flat'; bay: 'canted' | 'square';
  side: 1 | -1; stairs: 'front' | 'recessed'; body: string; trim?: string; accent?: string; lod: 0 | 1;
  /** preview only: draw window and door patches (the game paints these from the facade atlas) */
  windows?: boolean; hero?: boolean;
}
const FH = 3.5;

/** One house. L0 about 100-160 triangles (hero up to about 400), L1 about 36. */
export function victorian(s: HouseSpec) {
  const k = new Kit('house');
  const { w, d, plinth: p, floors, lod } = s;
  const up = (floors - 1) * FH; // storeys above the raised ground floor
  const top = p + up + (floors === 3 ? 0 : 0);
  const trim = s.trim ?? TRIM;
  if (lod === 1) return lean(s, k, top, up);
  // body: the raised ground storey (garage or basement, on the plinth cell) and the upper storeys
  k.add(box(w, p + 0.01, d, 0, p / 2 - 0.0, -d / 2), lod === 0 ? PLINTH : s.body);
  k.add(box(w, up, d, 0, p + up / 2, -d / 2), s.body);
  // the bay: canted (three faces) or square, through the upper storeys, on one side of the front
  const bw = Math.min(3.4, w * 0.45), bx = s.side * (w / 2 - bw / 2 - 0.5), bd = lod === 0 ? 0.95 : 0.8;
  if (lod === 0 && s.bay === 'canted') {
    const g = prism([[-bw / 2, 0], [bw / 2, 0], [bw / 2 - 0.6, bd], [-bw / 2 + 0.6, bd]].map(([x, z]) => [bx + x, z]) as [number, number][], p + 0.2, up - 0.2);
    k.add(g, s.body);
    k.add(prism([[-bw / 2 - 0.15, -0.05], [bw / 2 + 0.15, -0.05], [bw / 2 - 0.5, bd + 0.15], [-bw / 2 + 0.5, bd + 0.15]].map(([x, z]) => [bx + x, z]) as [number, number][], p + up, 0.35), trim);
  } else {
    k.add(box(bw, up - 0.2, bd, bx, p + 0.2 + (up - 0.2) / 2, bd / 2), s.body);
    if (lod === 0) k.add(box(bw + 0.3, 0.35, bd + 0.15, bx, p + up + 0.17, bd / 2), trim);
  }
  // the crown: a front gable (shingled, with a roof running back) or a flat front with a deep cornice
  if (s.type === 'gable') {
    const gh = Math.min(4.2, w * 0.5);
    k.add(gableEnd(w, gh, 0.3).translate(0, top, -0.15), lod === 0 ? SHINGLE : s.body);
    const o = 0.35, rl = Math.hypot(w / 2 + o, gh + (o * gh) / (w / 2)), ang = Math.atan2(gh, w / 2);
    for (const sx of [-1, 1]) {
      const g = new THREE.BoxGeometry(rl, 0.18, d + 0.5);
      // slopes down and out from the ridge: the board's middle sits on the eave-ridge line, lifted half its thickness
      g.rotateZ(-sx * ang).translate(sx * (w / 4 + o / 2), top + gh / 2 - (o * gh) / w + 0.09, -d / 2 + 0.1);
      k.add(g, ROOF);
    }
    k.add(gableEnd(w, gh, 0.3).translate(0, top, -d + 0.15), s.body);
    if (lod === 0) k.add(box(w + 0.5, 0.45, 0.5, 0, top + 0.1, 0.2), trim); // cornice under the gable
  } else {
    k.add(box(w, 1.4, d, 0, top + 0.7, -d / 2), s.body); // false front and the flat roof behind it
    k.add(box(w + (lod === 0 ? 0.6 : 0.3), lod === 0 ? 0.8 : 0.6, lod === 0 ? 0.9 : 0.5, 0, top + 1.0, 0.3), trim);
  }
  if (lod === 1) return k;
  // the entry: a door recess and a hood; stairs from the sidewalk run out front or inside a porch
  const ex = -s.side * (w / 2 - 1.1);
  k.add(box(1.4, 2.6, 0.4, ex, p + 1.3, 0.05), DOOR);
  k.add(box(2.0, 0.3, 0.9, ex, p + 2.95, 0.45), trim);
  if (s.stairs === 'front') {
    const run = Math.max(1.2, p * 1.1);
    k.add(plate([[0, 0], [run, 0], [0, p]], 1.6).rotateY(-Math.PI / 2).translate(ex, 0, 0), STEP);
  } else {
    k.add(box(1.6, 0.25, 1.0, ex, p - 0.12, 0.5), STEP);
  }
  // corner boards and the plinth's cap (white trim lines that read at 100 m)
  for (const sx of [-1, 1]) k.add(box(0.25, up + p, 0.12, sx * (w / 2 - 0.12), (up + p) / 2, 0.06), trim);
  k.add(box(w + 0.1, 0.25, 0.2, 0, p, 0.1), trim);
  if (s.windows) {
    const win = (x: number, y: number, ww: number, hh: number, z: number) => k.add(box(ww, hh, 0.06, x, y, z), GLASS);
    for (let f = 0; f < floors - 1; f++) {
      const y = p + 0.9 + f * FH + 0.9;
      win(bx, y, bw * 0.55, 1.9, bd + 0.03);
      win(ex, y, 1.0, 1.9, 0.03);
    }
    win(bx, p * 0.45, Math.min(2.6, bw), Math.min(2.0, p * 0.7), 0.03);
    if (s.type === 'gable') win(0, top + 1.3, 1.0, 1.3, 0.03);
  }
  if (s.hero) {
    // Painted Row: a porch with two turned posts, a frieze band, finials and a gable sunburst ring
    for (const sx of [-1, 1]) k.add(new THREE.CylinderGeometry(0.12, 0.12, 2.6, 6, 1, true).translate(ex + sx * 0.85, p + 1.3, 1.0), trim);
    k.add(box(2.2, 0.35, 1.3, ex, p + 2.75, 0.55), trim);
    k.add(box(w - 0.4, 0.5, 0.15, 0, p + FH - 0.2, 0.1), s.accent ?? trim);
    if (s.type === 'gable') {
      k.add(new THREE.CylinderGeometry(0.08, 0.15, 1.2, 4, 1, true).translate(0, top + Math.min(4.2, w * 0.5) + 0.6, 0.1), trim);
      k.add(new THREE.TorusGeometry(0.9, 0.12, 4, 10, Math.PI).translate(0, top + 0.6, 0.05), s.accent ?? trim);
    }
  }
  return k;
}

/** L1: one body box, the bay as five faces, the gable as one triangle and two roof planes (or the flat
 *  front's cornice): about 30 triangles, no hidden faces. */
function lean(s: HouseSpec, k: Kit, top: number, up: number) {
  const { w, d } = s;
  const hb = s.type === 'gable' ? top : top + 1.4;
  k.add(box(w, hb, d, 0, hb / 2, -d / 2), s.body);
  const bw = Math.min(3.4, w * 0.45), bx = s.side * (w / 2 - bw / 2 - 0.5);
  const b = box(bw, up - 0.2, 0.8, bx, s.plinth + 0.2 + (up - 0.2) / 2, 0.4);
  k.add(b, s.body);
  if (s.type === 'gable') {
    const gh = Math.min(4.2, w * 0.5), o = 0.3;
    k.add(mesh([[-w / 2, top, 0.02, w / 2, top, 0.02, 0, top + gh, 0.02], [-w / 2, top, -d, 0, top + gh, -d, w / 2, top, -d],
      ...quad([-w / 2 - o, top - 0.2, 0.3], [0, top + gh, 0.3], [0, top + gh, -d - 0.3], [-w / 2 - o, top - 0.2, -d - 0.3]),
      ...quad([0, top + gh, 0.3], [w / 2 + o, top - 0.2, 0.3], [w / 2 + o, top - 0.2, -d - 0.3], [0, top + gh, -d - 0.3])]), ROOF);
  } else {
    k.add(box(w + 0.3, 0.6, 0.5, 0, top + 1.0, 0.25), TRIM);
  }
  return k;
}

/** L2: one block face as a stepped strip: a front and a gable (or flat top) per house, 5 triangles each.
 *  houses: [x along the face, front y (ground), w, height, gable?] in the face's frame (front at z 0). */
export function rowStrip(houses: { x: number; y: number; w: number; h: number; gable: boolean }[], d: number) {
  const tris: number[][] = [];
  for (const h of houses) {
    const x0 = h.x - h.w / 2, x1 = h.x + h.w / 2, y0 = h.y - 2, y1 = h.y + h.h;
    tris.push(...quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]));
    if (h.gable) { tris.push([x0, y1, 0, x1, y1, 0, h.x, y1 + 3.2, 0]); tris.push(...quad([x0, y1, 0], [h.x, y1 + 3.2, 0], [h.x, y1 + 3.2, -d], [x0, y1, -d])); }
    else tris.push(...quad([x0, y1, 0], [x1, y1, 0], [x1, y1, -d], [x0, y1, -d]));
  }
  return mesh(tris);
}

/** Painted Row: seven heroes, x -20..57 (11 m each), facade line at z -93.7 so the bays, porches and
 *  cornices end at -92.4 (corridor + 4 m is 12.35 m from the centreline at z -80); 18.3 m deep to -112;
 *  the sidewalk at the road's 65.9 m. The east end house carries a round corner turret. */
export const ROW = [
  { body: '#b9a9d6', accent: '#6a4a7a', type: 'gable' }, { body: '#a8d8c0', accent: '#3f6f55', type: 'gable' },
  { body: '#f0dc8c', accent: '#b8862e', type: 'flat' }, { body: '#e8a9a9', accent: '#8a3a48', type: 'gable' },
  { body: '#a9c8e8', accent: '#3a5378', type: 'gable' }, { body: '#f2e6c8', accent: '#3f7f7f', type: 'flat' },
  { body: '#b5c4a0', accent: '#5b6e3e', type: 'gable' },
] as const;
export function paintedRow(windows = false) {
  const k = new Kit('painted row');
  ROW.forEach((r, i) => {
    const x = -20 + 11 * i + 5.5;
    const h = victorian({ w: 11, d: 18.3, plinth: 2.0, floors: 3, type: r.type as 'gable' | 'flat', bay: i % 3 === 2 ? 'square' : 'canted', side: i % 2 ? -1 : 1, stairs: 'recessed', body: r.body, accent: r.accent, lod: 0, hero: true, windows });
    h.apply(new THREE.Matrix4().makeTranslation(x, 65.9, -93.7));
    k.take(h);
  });
  // the corner turret on the east house: a round tower rising through the gable with a witch's-hat roof
  // set on the east corner, bulging east (open garden side), its front flush with the bays at -92.4
  const tx = 57 + 0.2, tz = -93.7 - 1.4, y0 = 65.9 + 2.0;
  k.add(new THREE.CylinderGeometry(2.0, 2.0, 11.5, 12, 1, true).translate(tx, y0 + 5.75, tz), ROW[6].body);
  k.add(new THREE.ConeGeometry(2.5, 5.2, 12, 1, true).translate(tx, y0 + 11.5 + 2.6, tz), ROOF);
  k.add(new THREE.CylinderGeometry(2.25, 2.25, 0.4, 12).translate(tx, y0 + 11.6, tz), TRIM);
  return k;
}
