// Architecture and props: the Sun Terrace, jaguar statues, the Hollow, span modules (planks, trestles,
// rope spans, the viaduct, the boardwalk), fire bowls, the riverboat, caimans, lilies, the falls' frame,
// a tepui, stands and small props. Local frames; world placement is in run_world.ts.
import * as THREE from 'three';
import { Kit, box, sbox, cyl, lathe, blob, tube, cards, sag, prism, rng, hash, V, type Col } from './geo';

export const C = {
  laterite: '#9a5a3a', sandstone: '#a8906c', stoneDark: '#6f6558', moss: '#55703a', mossDark: '#3f5a2a',
  plank: '#8a6a48', plankOld: '#6e5a44', log: '#5e4a36', logEnd: '#b89468', rope: '#b9a57a', ropeDark: '#8d7a55',
  thatch: '#a88a52', hull: '#e8e4da', stripe: '#2f6fb0', hammock: ['#d8402e', '#e8b72e', '#2e9a6a', '#3a6ad0', '#c84a9a'],
  ember: '#ff9a3a', bark: '#5b4a3a', caimanBack: '#2f3326', caimanBelly: '#9a8f62', lily: '#4f7a2a', lilyRim: '#7a2a2a',
};
const mossy = (base: string, up = 0.55): Col => (x, y, z, nx, ny) => (ny > up ? (hash(Math.round(x), Math.round(z)) > 0.35 ? C.moss : C.mossDark) : hash(Math.round(x * 0.7), Math.round(y * 0.7), Math.round(z * 0.7)) > 0.85 ? C.stoneDark : base);

/** The Sun Terrace: four stepped tiers (40, 32, 24, 16 m; 3 m each) with rounded corners and a slight
 *  batter, a stair up the front (−z), a ring of twelve standing stones round a carved disc on top. */
export function sunTerrace(lod: 0 | 1 | 2, seed = 3) {
  const k = new Kit('sun-terrace');
  const R = rng(seed);
  const rounded = (s: number, rc: number, segs: number) => {
    const pts: [number, number][] = [];
    for (const [cx, cz, a0] of [[s - rc, s - rc, 0], [-(s - rc), s - rc, 0.5], [-(s - rc), -(s - rc), 1], [s - rc, -(s - rc), 1.5]] as const)
      for (let i = 0; i <= segs; i++) { const a = (a0 + (i / segs) * 0.5) * Math.PI; pts.push([cx + Math.cos(a) * rc, cz + Math.sin(a) * rc]); }
    return pts;
  };
  k.add(prism(rounded(21.5, 4, lod === 2 ? 1 : 3), -1.0, 1.0), mossy(C.stoneDark)); // rubble footing
  for (let t = 0; t < 4; t++) {
    const s = 20 - t * 4;
    k.add(prism(rounded(s, 3, lod === 2 ? 1 : 3), t * 3, 3, 0.3), mossy(t % 2 ? C.sandstone : C.laterite));
  }
  if (lod < 2) {
    // the stair: 12 steps per tier, 4 m wide, cheeks either side
    for (let t = 0; t < 4; t++) {
      const z0 = -(20 - t * 4) - 0.0;
      if (lod === 0) for (let s = 0; s < 12; s++) k.add(sbox(4, (s + 1) * 0.25, 0.34, 0, t * 3, z0 + 4 - (s + 0.5) * 0.333), mossy(C.sandstone, 0.8));
      else k.add(prism([[-2, z0], [2, z0], [2, z0 + 4], [-2, z0 + 4]], t * 3, 3), C.sandstone);
      for (const sx of [-1, 1]) k.add(sbox(0.7, 3.4, 4.2, sx * 2.35, t * 3, z0 + 2), mossy(C.laterite));
    }
    // the sun circle on top: twelve leaning slabs round a carved disc
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, h = 2.2 + R() * 1.8;
      const fallen = i === 4 || i === 9;
      const g = fallen ? box(0.9, 0.45, h, Math.cos(a) * 6.4, 12.22, Math.sin(a) * 6.4, a + 0.3) : box(0.9, h, 0.45, Math.cos(a) * 6, 12 + h / 2, Math.sin(a) * 6, -a + Math.PI / 2, (R() - 0.5) * 0.18, (R() - 0.5) * 0.18);
      k.add(g, mossy('#8d8676'));
    }
    k.add(cyl(2.4, 2.5, 0.5, lod === 0 ? 20 : 10, 0, 12, 0), mossy('#9b9282', 0.9));
    if (lod === 0) {
      // fallen blocks round the foot, moss drapes on the tier lips
      for (let i = 0; i < 24; i++) { const a = R() * Math.PI * 2, d = 21 + R() * 5; k.add(box(1.2, 0.6, 0.8, Math.cos(a) * d, 0.1, Math.sin(a) * d, R() * 3, (R() - 0.5) * 0.5), mossy(C.laterite)); }
      for (let t = 0; t < 4; t++) for (let side = 0; side < 4; side++) for (let j = 0; j < 3; j++) {
        const s = 20 - t * 4, along = (j - 1) * s * 0.55, a = side * Math.PI / 2;
        const x = Math.cos(a) * s - Math.sin(a) * along, z = Math.sin(a) * s + Math.cos(a) * along;
        for (const g of cards([x, t * 3 + 2.4, z], [0.3, 0.3, 0.3], 1, 2.6, R)) k.add(g, C.mossDark, 'L');
      }
    }
  }
  return k;
}

/** A seated jaguar guardian on a stepped plinth, 7 m to the ears, facing +z. */
export function jaguar(lod: 0 | 1 | 2) {
  const k = new Kit('jaguar');
  const st: Col = mossy('#8f8577', 0.7);
  const d = lod === 0 ? 1 : 0;
  k.add(sbox(4.6, 1.0, 4.6, 0, 0, 0), mossy(C.stoneDark));
  k.add(sbox(3.8, 0.8, 3.8, 0, 1.0, 0), mossy(C.laterite));
  if (lod === 2) { k.add(blob(1, [1.4, 2.6, 1.6], [0, 4.4, 0], 0.15), st); return k; }
  for (const s of [-1, 1]) k.add(blob(d, [1.25, 1.15, 1.6], [s * 0.85, 2.85, -0.55], 0.12), st); // haunches
  k.add(blob(d, [1.2, 1.9, 1.05], [0, 3.9, -0.15], 0.1), st); // body, upright
  k.add(blob(d, [1.0, 1.05, 0.95], [0, 4.7, 0.45], 0.1), st); // chest
  for (const s of [-1, 1]) {
    k.add(tube([V(s * 0.55, 1.9, 1.0), V(s * 0.52, 3.2, 0.85), V(s * 0.5, 4.4, 0.6)], [0.36, 0.34, 0.3], lod === 0 ? 6 : 4), st); // forelegs
    k.add(box(0.75, 0.42, 1.0, s * 0.56, 2.0, 1.25), st); // paws
    k.add(new THREE.ConeGeometry(0.3, 0.55, lod === 0 ? 6 : 4).translate(s * 0.55, 6.7, 0.55), st); // ears
    k.add(box(0.26, 0.12, 0.06, s * 0.32, 6.02, 1.58), '#c8a040', 'A'); // eyes: inset stones that glow at night
  }
  const head = new THREE.IcosahedronGeometry(1, 0); head.scale(0.88, 0.74, 0.82); head.translate(0, 6.0, 0.8);
  k.add(head, st);
  k.add(box(0.95, 0.55, 0.7, 0, 5.62, 1.42), st); // muzzle
  // the tail: round the right haunch to the front paws
  const tail: THREE.Vector3[] = [];
  for (let i = 0; i <= (lod === 0 ? 10 : 5); i++) { const a = -Math.PI / 2 - (i / (lod === 0 ? 10 : 5)) * Math.PI * 1.1; tail.push(V(Math.cos(a) * 1.9 + 0.2, 2.05 + 0.05 * i, Math.sin(a) * 1.7 + 0.4)); }
  k.add(tube(tail, tail.map((_, i) => 0.28 - i * 0.012), lod === 0 ? 5 : 3), st);
  return k;
}

/** The Hollow: a fallen hollow kapok lying along the road (axis +x, 36 m), outer r 14, inner r 12,
 *  axis 3 m above the road (local y 0 = road). Jagged broken ends, rot holes in the roof, fungi, ferns. */
export function hollow(lod: 0 | 1 | 2, seed = 9) {
  const k = new Kit('hollow');
  const R = rng(seed);
  const L = 36, ax = 3, segA = lod === 0 ? 28 : lod === 1 ? 16 : 10, segL = lod === 0 ? 8 : 3;
  const a0 = -0.42, a1 = Math.PI + 0.42; // from just under the horizontal on each side, over the top
  const holes = new Set(lod === 0 ? ['3,13', '4,15', '5,12', '6,16'] : []);
  const shell = (r: number, inside: boolean) => {
    const pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= segL; i++) for (let j = 0; j <= segA; j++) {
      const a = a0 + (a1 - a0) * (j / segA), x = -L / 2 + (L * i) / segL;
      const bump = inside ? 1 : 1 + 0.035 * Math.sin(j * 1.7 + i * 2.3) + 0.02 * Math.sin(j * 5.1);
      pos.push(x, ax + Math.sin(a) * r * bump, Math.cos(a) * r * bump);
    }
    for (let i = 0; i < segL; i++) for (let j = 0; j < segA; j++) {
      if (holes.has(`${i},${j}`)) continue;
      const a = i * (segA + 1) + j, b = a + 1, c = a + segA + 1, d = c + 1;
      if (inside) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const barkOut: Col = (x, y, z, nx, ny) => (ny > 0.45 ? C.moss : hash(Math.round(x * 0.5), Math.round(y)) > 0.8 ? '#7a7a62' : '#8a8272');
  k.add(shell(14, false), barkOut);
  k.add(shell(12, true), (x, y) => (y < 2 ? '#3a2e22' : '#5a4632'));
  // the broken ends: an annulus with splinter teeth
  for (const e of [-1, 1]) {
    const pos: number[] = [], idx: number[] = [];
    for (let j = 0; j <= segA; j++) {
      const a = a0 + (a1 - a0) * (j / segA), tooth = lod === 0 && j % 2 ? 1.5 + 2.5 * hash(j, e) : 0;
      pos.push(e * (L / 2 + tooth * 0.5), ax + Math.sin(a) * 12, Math.cos(a) * 12, e * (L / 2 + tooth), ax + Math.sin(a) * 14, Math.cos(a) * 14);
    }
    for (let j = 0; j < segA; j++) { const a = j * 2; if (e > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    k.add(g, C.logEnd);
  }
  if (lod === 0) {
    // bracket fungi inside and out (half discs), ferns and three saplings on the back: a nurse log
    for (let i = 0; i < 24; i++) {
      const a = a0 + R() * (a1 - a0), x = -L / 2 + R() * L, r = i % 2 ? 12.05 : 14.1;
      const f = new THREE.CircleGeometry(0.6 + R() * 0.5, 6, 0, Math.PI).rotateX(-Math.PI / 2).translate(0, 0, 0);
      f.rotateY(a > Math.PI / 2 ? Math.PI : 0).translate(x, ax + Math.sin(a) * r, Math.cos(a) * r);
      k.add(f, i % 2 ? '#d8d0a8' : '#c88a3a', i % 2 ? 'A' : 'S'); // the inner ones glow faintly at night
    }
    for (let i = 0; i < 30; i++) { const a = 0.9 + R() * 1.3, x = -L / 2 + R() * L; for (const g of cards([x, ax + Math.sin(a) * 14.4, Math.cos(a) * 14.4], [0.2, 0.2, 0.2], 1, 2.2, R)) k.add(g, C.mossDark, 'L'); }
    for (let s = 0; s < 3; s++) { const x = -10 + s * 9; k.add(cyl(0.12, 0.2, 6, 5, x, ax + 13.8, 1.5 - s), C.bark); k.add(blob(1, [2.2, 1.6, 2.2], [x, ax + 20.5, 1.5 - s], 0.3), '#4c7a2c', 'L'); }
  }
  return k;
}

/** Plank deck skin for one 2 m road sample row, w m wide: 3 plank boards across with ragged ends,
 *  a 0.18 m fascia down each edge (the deck reads thin), two stringer logs under it. */
export function plankRow(w: number, R: () => number) {
  const k = new Kit('plank-row');
  const half = w / 2;
  const e0 = half + (R() - 0.5) * 0.5, e1 = half + (R() - 0.5) * 0.5;
  k.add(box(e0 + e1, 0.06, 2.0, (e1 - e0) / 2, 0.03, 0), C.plank); // 1 box = top + fascia (atlas cell shows planks)
  for (const s of [-1, 1]) k.add(tube([V(s * (half - 1.2), -0.35, -1.0), V(s * (half - 1.2), -0.35, 1.0)], [0.32, 0.32], 6), C.log);
  return k;
}

/** A log trestle bent: n posts from the ground (y −h) to the deck underside (y 0), a cap log, X-braces
 *  in every 6 m tier, rope lashings drawn in the atlas. */
export function trestleBent(h: number, w: number, lod: 0 | 1) {
  const k = new Kit('trestle-bent');
  const xs = [-w / 2 + 1.0, -w / 6, w / 6, w / 2 - 1.0];
  for (const x of xs) k.add(cyl(0.28, 0.34, h, lod === 0 ? 7 : 5, x, -h, 0, true), C.log);
  k.add(tube([V(-w / 2 - 0.4, -0.55, 0), V(w / 2 + 0.4, -0.55, 0)], [0.34, 0.34], lod === 0 ? 7 : 5), C.log);
  const tiers = Math.max(1, Math.floor(h / 6));
  for (let t = 0; t < tiers; t++) {
    const y0 = -h + t * (h / tiers), y1 = y0 + h / tiers;
    for (let p = 0; p < xs.length - 1; p += lod === 0 ? 1 : 2) {
      k.add(tube([V(xs[p], y0 + 0.4, 0), V(xs[p + 1], y1 - 0.6, 0)], [0.16, 0.16], 4), C.log);
      if (lod === 0) k.add(tube([V(xs[p + 1], y0 + 0.4, 0), V(xs[p], y1 - 0.6, 0)], [0.16, 0.16], 4), C.log);
    }
    if (t > 0) k.add(tube([V(xs[0] - 0.3, y0, 0), V(xs[3] + 0.3, y0, 0)], [0.2, 0.2], 4), C.log);
  }
  return k;
}

/** A rope span segment: four main ropes hanging under the deck between two anchors `len` apart
 *  (stress-ribbon: nothing above the deck), hangers up to cross-beams every 2 m. Local: deck at y 0, along +z. */
export function ropeSpan(len: number, w: number, dip: number, lod: 0 | 1) {
  const k = new Kit('rope-span');
  const n = Math.round(len / 2);
  for (const x of [-w / 2 + 0.6, -w / 2 + 3.5, w / 2 - 3.5, w / 2 - 0.6]) {
    const path = sag(V(x, -0.6, 0), V(x, -0.6, len), dip, lod === 0 ? 16 : 8);
    k.add(tube(path, path.map(() => 0.16), lod === 0 ? 5 : 3), C.rope);
    if (lod === 0) for (let i = 1; i < n; i += 2) { const p = path[Math.round((i / n) * (path.length - 1))]; if (p.y < -0.9) k.add(tube([p, V(x, -0.45, p.z)], [0.05, 0.05], 3), C.ropeDark); }
  }
  for (let i = 0; i <= n; i++) k.add(box(w + 0.3, 0.22, 0.28, 0, -0.35, i * 2), C.log); // cross-beams under the planks
  return k;
}

/** One 16 m module of the stone viaduct: a pier, a semicircular arch (13 m opening), spandrels, and a
 *  corbelled cornice at deck level (no parapet). Local: deck at y 0, the module centred on z 0, h m tall. */
export function viaductModule(h: number, w: number, lod: 0 | 1) {
  const k = new Kit('viaduct');
  const span = 13, pier = 3, rise = Math.min(h - 1.2, span / 2);
  k.add(sbox(w, h - 0.8, pier, 0, -h, -8 + pier / 2), mossy(C.sandstone, 0.7)); // pier
  // spandrel wall with an arch-shaped opening, extruded across the deck width
  const s = new THREE.Shape();
  const y0 = -h, z0 = -8 + pier, z1 = 8;
  s.moveTo(z0, y0 + Math.max(0, h - 0.8 - rise)); s.lineTo(z0, -0.8); s.lineTo(z1, -0.8); s.lineTo(z1, y0 + Math.max(0, h - 0.8 - rise));
  const segs = lod === 0 ? 12 : 6;
  for (let i = 1; i < segs; i++) { const a = (i / segs) * Math.PI; s.lineTo(z1 - (1 - Math.cos(a)) * span / 2, y0 + Math.max(0, h - 0.8 - rise) + Math.sin(a) * rise); }
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 1 });
  g.rotateY(-Math.PI / 2).translate(w / 2, 0, 0);
  k.add(g, mossy(C.sandstone, 0.7));
  k.add(box(w + 0.8, 0.5, 16, 0, -0.55, 0), mossy('#8f8577', 0.6)); // the cornice: a moulded lip proud of the deck edge
  return k;
}

/** A fire bowl on a squat drum (causeway edges and the Sun Terrace), embers in the glow cell. */
export function fireBowl(lod: 0 | 1) {
  const k = new Kit('fire-bowl');
  k.add(lathe([[0.55, 0], [0.5, 0.6], [0.45, 0.62], [0.9, 1.0], [1.05, 1.25], [0.95, 1.3], [0.4, 1.05]], lod === 0 ? 10 : 6), mossy('#7d7466', 0.8));
  k.add(cyl(0.85, 0.85, 0.08, lod === 0 ? 10 : 6, 0, 1.12, 0), C.ember, 'A');
  return k;
}

/** The two-deck river boat (recreio): 24 m, hull white with a stripe, open decks with hammocks, a
 *  pilot house, a flat roof. Bow +z. No lettering. */
export function riverboat(lod: 0 | 1 | 2, seed = 4) {
  const k = new Kit('riverboat');
  const R = rng(seed);
  const plan: [number, number][] = [[-2.7, -12], [2.7, -12], [2.8, 6], [1.6, 10.5], [0, 12.2], [-1.6, 10.5], [-2.8, 6]];
  k.add(prism(plan, -1.2, 2.0), (x, y) => (y > 0.35 && y < 0.6 ? C.stripe : y < -0.6 ? '#3a3a36' : C.hull));
  k.add(prism(plan.map(([x, z]) => [x * 0.98, z * 0.98] as [number, number]), 0.8, 0.12), C.plank); // main deck
  if (lod === 2) { k.add(sbox(5.2, 4.6, 18, 0, 0.9, -2), C.hull); return k; }
  for (const [y0, zs] of [[0.92, [-11, -7, -3, 1, 5]], [3.3, [-10, -6, -2, 2, 5]]] as const) {
    for (const z of zs) for (const x of [-2.55, 2.55]) k.add(sbox(0.14, 2.3, 0.14, x, y0, z), C.hull);
    k.add(sbox(5.6, 0.14, 17.5, 0, y0 + 2.3, -2.5), C.hull); // deck above / roof
  }
  k.add(sbox(3.0, 2.0, 3.0, 0, 5.75, 3.2), C.hull); // pilot house
  k.add(sbox(3.3, 0.12, 3.4, 0, 7.75, 3.2), C.stripe);
  if (lod === 0) {
    k.add(sbox(5.3, 0.9, 0.08, 0, 3.45, -11.6), C.hull); // stern rail panel
    for (let i = 0; i < 16; i++) { // hammocks slung across the decks
      const z = -10 + (i % 8) * 2, y = i < 8 ? 2.6 : 5.0, c = C.hammock[(i * 3) % 5];
      const p = sag(V(-2.3, y, z + (R() - 0.5) * 0.4), V(2.3, y, z + (R() - 0.5) * 0.4), 0.8, 6);
      k.add(tube(p, p.map((_, j) => 0.18 + 0.12 * Math.sin((j / 6) * Math.PI)), 3), c);
    }
  }
  return k;
}

/** A basking caiman, 3.4 m, mouth agape (the jaw is its own strip so the shader can move it). +z forward. */
export function caiman(lod: 0 | 1) {
  const k = new Kit('caiman');
  const pts: THREE.Vector3[] = [], rad: number[] = [];
  const prof = [[-1.9, 0.04], [-1.4, 0.09], [-0.9, 0.16], [-0.4, 0.24], [0.1, 0.3], [0.6, 0.3], [0.95, 0.22], [1.15, 0.16], [1.45, 0.1], [1.75, 0.07]];
  for (const [z, r] of (lod === 0 ? prof : prof.filter((_, i) => i % 2 === 0))) { pts.push(V(0, 0.18 + r * 0.5, z)); rad.push(r); }
  const body = tube(pts, rad, lod === 0 ? 6 : 4);
  const p = body.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setX(i, x * 1.55); if (p.getY(i) < 0.12) p.setY(i, 0.12); }
  body.computeVertexNormals();
  k.add(body, (x, y, z, nx, ny) => (ny < -0.2 ? C.caimanBelly : C.caimanBack));
  k.add(box(0.36, 0.06, 0.55, 0, 0.12, 1.62, 0, 0.35), C.caimanBelly); // lower jaw, open
  for (const s of [-1, 1]) for (const z of [-0.25, 0.75]) k.add(box(0.12, 0.16, 0.42, s * 0.48, 0.12, z, s * (z > 0 ? 0.6 : -0.6)), C.caimanBack);
  if (lod === 0) for (const s of [-1, 1]) k.add(box(0.06, 0.05, 0.04, s * 0.12, 0.33, 1.2), '#e05a20', 'A'); // eyeshine at night
  return k;
}

/** A giant water lily pad (2 m): flat with an upturned rim, maroon underside showing at the rim. */
export function lilyPad(lod: 0 | 1) {
  const k = new Kit('lily');
  const seg = lod === 0 ? 12 : 8;
  k.add(lathe([[0.0, 0.02], [0.93, 0.02], [0.97, 0.06], [1.0, 0.13]], seg), (x, y) => (y > 0.05 ? C.lilyRim : C.lily));
  return k;
}

/** The falls' water: three chutes and four threads leaving the lip (y 47.5) and dropping to the pool,
 *  each a strip that bows out and widens 15 % on the way down. Plus lip boulders that split the flow. */
export function fallsCurtain(lod: 0 | 1) {
  const k = new Kit('falls');
  const chutes: [number, number][] = [[-12, 11], [1, 8.5], [12, 6.5], [-19, 1.6], [-4.5, 1.2], [6.5, 2.2], [18, 1.4]];
  const rows = lod === 0 ? 12 : 6;
  for (const [cx, w] of chutes) {
    const cols = w > 3 ? (lod === 0 ? 6 : 3) : 1;
    const pos: number[] = [], idx: number[] = [];
    for (let r = 0; r <= rows; r++) {
      const t = r / rows, y = 47.5 - 47.5 * t, out = 3.2 * Math.sqrt(t) - 0.5 * t, wide = w * (1 + 0.15 * t);
      for (let c = 0; c <= cols; c++) pos.push(cx + (c / cols - 0.5) * wide, y, out);
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = r * (cols + 1) + c, b = a + 1, d = a + cols + 1, e = d + 1; idx.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    k.add(g, '#e8f0f0', 'A');
  }
  for (const [x, r] of [[-17, 2.2], [-6.5, 2.6], [4.8, 1.9], [9.5, 1.5], [15, 2.4], [21, 2.0]] as const) k.add(blob(lod === 0 ? 1 : 0, [r, r * 0.7, r], [x, 47.2, -0.8], 0.3), '#2e2b28');
  return k;
}

/** A tepui (mesa) for the backdrop: rx × rz ellipse, sheer wall, talus skirt, flat top with rock castles. */
export function tepui(rx: number, rz: number, top: number, segs: number) {
  const k = new Kit('tepui');
  const rings: [number, number][] = [[0, top + 4], [0.6, top + 2], [0.93, top], [0.96, top * 0.3], [1.15, top * 0.12], [1.5, 0]];
  k.add(lathe(rings.map(([r, y]) => [r, y]) as [number, number][], segs).scale(rx, 1, rz), (x, y) => (y > top * 0.98 ? '#5a6a3a' : y < top * 0.25 ? '#3f5a2a' : Math.round(y / 18) % 2 ? '#8a6f5a' : '#7a604c'));
  return k;
}

/** The start's stilt stand: a 3-row timber stand 30 m long on stilts, palm-thatch roof. Local +x along. */
export function stiltStand(lod: 0 | 1, len = 30, depth = 6, stilt = 2.5) {
  const k = new Kit('stilt-stand');
  const bays = Math.round(len / 3);
  for (let i = 0; i <= bays; i += lod === 0 ? 1 : 2) for (const z of [-depth / 2, depth / 2]) k.add(cyl(0.16, 0.18, stilt + 5.5, lod === 0 ? 6 : 4, -len / 2 + i * 3, -stilt, z, true), C.log);
  k.add(sbox(len, 0.2, depth, 0, 0, 0), C.plank);
  for (let r = 0; r < 3; r++) k.add(sbox(len, 0.4, 1.2, 0, 0.2 + r * 0.45, -depth / 2 + 1 + r * 1.6), C.plank);
  const roof = new THREE.Shape(); roof.moveTo(-depth / 2 - 1, 0); roof.lineTo(depth / 2 + 1, 0); roof.lineTo(0, 2.2); roof.closePath();
  k.add(new THREE.ExtrudeGeometry(roof, { depth: len + 1, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-len / 2 - 0.5, 5.4, 0), C.thatch);
  return k;
}

/** A palafita (stilt house): 6 × 8 m on stilts, plank walls, a steep thatch roof, a ladder to the water. */
export function palafita(lod: 0 | 1, stilt = 2.2) {
  const k = new Kit('palafita');
  for (const x of [-3, 0, 3]) for (const z of [-4, 0, 4]) k.add(cyl(0.14, 0.16, stilt + 0.4, lod === 0 ? 5 : 4, x, -stilt, z, true), C.log);
  k.add(sbox(6.6, 0.2, 8.6, 0, 0.2, 0), C.plank);
  k.add(sbox(5.4, 2.6, 6.4, 0, 0.4, 0.6), (x, y, z, nx, ny, nz) => (Math.abs(nz) > 0.9 && Math.abs(x) < 0.7 && y < 2.4 ? '#2a221a' : C.plankOld));
  const roof = new THREE.Shape(); roof.moveTo(-3.8, 0); roof.lineTo(3.8, 0); roof.lineTo(0, 3.2); roof.closePath();
  k.add(new THREE.ExtrudeGeometry(roof, { depth: 8.4, bevelEnabled: false }).translate(0, 3.0, -3.6), C.thatch);
  return k;
}

/** A dugout canoe, 6.5 m. */
export function canoe() {
  const k = new Kit('canoe');
  const g = lathe([[0.02, -3.25], [0.35, -2.4], [0.45, -0.5], [0.45, 1.2], [0.33, 2.6], [0.02, 3.25]], 6);
  g.rotateX(Math.PI / 2).scale(1, 0.55, 1).translate(0, 0.25, 0);
  k.add(g, C.log);
  return k;
}

/** One liana arch: two trunk posts beyond the wall line, a branch across at `clear` m, hanging lianas
 *  with heart-leaf cards. Local: road centre at the origin, across = x. */
export function lianaArch(span: number, clear: number, lod: 0 | 1, seed = 2) {
  const k = new Kit('liana-arch');
  const R = rng(seed);
  for (const s of [-1, 1]) k.add(cyl(1.3, 1.7, 30, lod === 0 ? 9 : 6, s * span / 2, -1, 0, true), '#6a5f4a');
  const br = sag(V(-span / 2, clear + 4, 0), V(span / 2, clear + 4, 0), -2.5, lod === 0 ? 10 : 4);
  k.add(tube(br, br.map(() => 1.0), lod === 0 ? 7 : 5), '#6a5f4a');
  const n = lod === 0 ? 12 : 6;
  for (let i = 0; i < n; i++) {
    const t = 0.08 + (i / (n - 1)) * 0.84, top = br[Math.round(t * (br.length - 1))].clone();
    const bottom = V(top.x + (R() - 0.5) * 1.5, 4 + R() * 3, top.z + (R() - 0.5) * 2);
    const p = [top, top.clone().lerp(bottom, 0.5).add(V((R() - 0.5) * 0.8, 0, 0)), bottom];
    k.add(tube(p, [0.12, 0.1, 0.07], 3), '#4a4a2a');
    if (lod === 0) for (let j = 0; j < 3; j++) { const q = top.clone().lerp(bottom, 0.25 + j * 0.3); for (const g of cards([q.x, q.y, q.z], [0.2, 0.2, 0.2], 1, 1.6, R)) k.add(g, '#3f6a2a', 'L'); }
  }
  return k;
}
