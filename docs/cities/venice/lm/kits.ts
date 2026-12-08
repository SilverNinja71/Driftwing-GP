// Venice supporting buildings, city fabric kinds, bridges and props (prototype recipes, same conventions as heroes.ts).
import * as THREE from 'three';
import { Kit, box, sbox, sboxNB, walls, cyl, cone, lathe, pyramid, gable, hip, archComb, outline, merlons, balustrade } from './kit';
import { M, statue, seahorse } from './heroes';

// ================================================================ Procuratie (PN, PS): one module per 2.8 m arch
/** A run of `n` round-arched bays along +x from 0, the arcade front at z 0 facing +z, depth d, height h. */
export function procuratie(n: number, h: number, lod: number, d = 12) {
  const k = new Kit('Procuratie');
  const bay = 2.8, len = n * bay, gh = 7;
  if (lod === 2) { k.add(sboxNB(len, h, d, len / 2, 0, -d / 2), 'T_PROC_UP'); return k; }
  k.add(sboxNB(len, gh, d - 5, len / 2, 0, -(d - 5) / 2 - 5), lod ? 'T_ARCADE_R' : 'T_SHOPS');
  if (lod === 0) {
    // a real portico: one comb outline for the arches, 5 m deep, a warm cafe interior behind
    k.add(archComb(n, bay, gh, 0.8, 'round', 1.9, 3.9, 0.95, 3).translate(0, 0, -0.4), 'T_ISTRIAN');
    k.add(sbox(len, 0.4, 5, len / 2, gh - 0.4, -2.5), 'SW_DARK');
  } else k.add(sbox(len, gh, 0.4, len / 2, 0, -0.2), 'T_ARCADE_R');
  k.add(sbox(len, h - gh, d, len / 2, gh, -d / 2), 'T_PROC_UP');
  k.add(sbox(len, 0.7, d + 0.6, len / 2, h, -d / 2), 'SW_ISTRIAN');
  if (lod === 0) k.add(merlons(len, 2.8, 1.1, 0, 0).translate(0, h + 0.7, 0.3), 'SW_ISTRIAN');
  return k;
}

// ================================================================ Libreria (LI): two-storey white arcade, statues on top
/** Long front on local +x... built along +x, front at z 0 facing +z (place with yaw so it faces the Piazzetta). */
export function libreria(lod: number, n = 32) {
  const k = new Kit('Libreria');
  const bay = 3.7, len = n * bay, d = 18;
  if (lod === 2) { k.add(sboxNB(len, 19, d, len / 2, 0, -d / 2), 'T_LIB'); return k; }
  k.add(sboxNB(len, 9, d - 4, len / 2, 0, -(d - 4) / 2 - 4), 'T_SHOPS');
  if (lod === 0) {
    k.add(archComb(n, bay, 9, 1.0, 'round', 2.5, 5.2, 1.25, 4).translate(0, 0, -0.5), 'T_ISTRIAN');
    for (let i = 0; i <= n; i++) k.add(sbox(0.7, 5.6, 0.4, i * bay, 0, 0.2), 'SW_ISTRIAN');
    k.add(sbox(len, 0.5, 4, len / 2, 8.5, -2), 'SW_DARK');
  } else k.add(sbox(len, 9, 0.5, len / 2, 0, -0.25), 'T_ARCADE_R');
  k.add(sbox(len, 8.6, d, len / 2, 9, -d / 2), 'T_LIB');
  k.add(sbox(len + 0.6, 1.2, d + 0.6, len / 2, 17.6, -d / 2), 'SW_ISTRIAN');
  if (lod === 0) {
    balustrade(k, len, len / 2, 18.8, 0.1);
    for (let i = 0; i <= n; i++) { k.add(pyramid(0.7, 0.7, 2.2, i * bay, 18.8, 0.1), 'SW_ISTRIAN'); if (i % 2) statue(k, 2.2, i * bay, 18.8, 0.1); }
  }
  k.add(hip(len, d, 3, len / 2, 18.8, -d / 2), lod ? 'SW_LEAD' : 'T_LEAD');
  return k;
}

// ================================================================ city fabric kinds (instanced; scale-aware tiling)
/** palazzo kind, a unit to scale: w x d footprint, h tall (16-24 m). One wall box (the shader picks the water-storey
 *  cell below 4.5 m and the style cell above), a hip roof with 0.6 m eaves, one funnel chimney. 46 / 14 tris. */
export function palazzo(lod: number, w = 16, d = 14, h = 20, style = 'T_GOTHIC') {
  const k = new Kit('palazzo');
  if (lod >= 1) { k.add(walls(w, h, d), 'T_FAR'); k.add(hip(w + 1.2, d + 1.2, 2.8, 0, h, 0), 'SW_ROOF'); return k; }
  k.add(walls(w, 4.5, d), 'T_WATERDOOR');
  k.add(walls(w, h - 4.5, d, 0, 4.5, 0), style);
  k.add(hip(w + 1.2, d + 1.2, 2.8, 0, h, 0), 'T_ROOF');
  chimneyLow(k, w * 0.3, h + 0.6, -d * 0.2);
  return k;
}
/** casa kind: a house 8-12 m wide, 10-14 m, gable tile roof, a funnel chimney, an altana on half of them. 52 / 16 tris. */
export function casa(lod: number, w = 9, d = 10, h = 12, altana = true) {
  const k = new Kit('casa');
  if (lod >= 1) { k.add(walls(w, h, d), 'T_FAR'); k.add(gable(w + 0.8, 2.6, d + 0.8, 0, h, 0, Math.PI / 2), 'SW_ROOF'); return k; }
  k.add(walls(w, h, d), 'T_HOUSE');
  k.add(gable(w + 0.8, 2.6, d + 0.8, 0, h, 0, Math.PI / 2), 'T_ROOF');
  chimneyLow(k, w * 0.3, h + 1.2, -d * 0.25);
  if (altana) {
    k.add(sbox(3.2, 0.15, 3.2, -w * 0.2, h + 2.6, d * 0.15), 'SW_TIMBER');
    k.add(box(3.2, 1.0, 0.05, -w * 0.2, h + 3.2, d * 0.15 + 1.6), 'SW_TIMBER');
  }
  return k;
}
/** The Venetian funnel chimney at 4 sides (8 + 16 tris): fabric-scale. */
function chimneyLow(k: Kit, x: number, y: number, z: number) {
  k.add(cyl(0.24, 0.28, 2.0, 4, x, y, z, true), 'PL_TERRA');
  k.add(lathe([[0.26, 0], [0.7, 0.8], [0.55, 1.05]], 4, x, y + 2.0, z), 'PL_TERRA');
}

// ================================================================ bridges (dressed spans) and the enclosed bridge
/** venice-stone-arch: span s (11-13 m), deck width w, a segmental Istrian arch, brick spandrels, stone parapets
 *  with a cap. Built along x (the road), deck crest at y = crest (the route's hump supplies the deck itself). */
export function stoneArch(lod: number, span = 13, w = 14, crest = 4) {
  const k = new Kit('venice-stone-arch');
  const L = span + 8, rise = crest - 0.9;
  const prof: [number, number][] = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8, x = -L / 2 + L * t; prof.push([x, crest - 0.9 * (2 * t - 1) ** 2 * 1.6 + 0.2]); }
  // spandrel walls each side: a slab from the water to the deck line with the arch cut out
  const sp: [number, number][] = [[-L / 2, -2], ...prof.map(([x, y]) => [x, y + 0.9] as [number, number]).reverse().reverse(), [L / 2, -2]];
  const arch: [number, number][] = [];
  for (let i = 0; i <= (lod ? 4 : 8); i++) { const a = Math.PI - (Math.PI * i) / (lod ? 4 : 8); arch.push([(span / 2) * Math.cos(a), -2 + (rise + 2) * Math.sin(a)]); }
  const shape: [number, number][] = [[-L / 2, -2], [-span / 2, -2], ...arch, [span / 2, -2], [L / 2, -2], ...prof.slice().reverse()];
  for (const s of [-1, 1]) {
    k.add(outline(shape, 0.8).translate(0, 0, s * (w / 2 - 0.4)), 'T_BRICK');
    k.add(outline([...prof, ...prof.slice().reverse().map(([x, y]) => [x, y + 1.0] as [number, number])], 0.4).translate(0, 0.0, s * (w / 2 - 0.2)), 'SW_ISTRIAN');
  }
  if (lod === 0) for (const s of [-1, 1]) k.add(outline([...arch.map(([x, y]) => [x * 1.06, y * 1.04 - 0.05] as [number, number]), ...arch.slice().reverse()], 0.2).translate(0, 0, s * (w / 2 + 0.05)), 'SW_ISTRIAN');
  void sp;
  return k;
}
/** Ponte del Silenzio (PS2): white enclosed bridge, deck at y 8, two small stone-grilled windows, a crested top. */
export function silenzio(lod: number) {
  const k = new Kit('Ponte del Silenzio');
  const span = 12;
  const arch: [number, number][] = [];
  for (let i = 0; i <= 6; i++) { const a = Math.PI - (Math.PI * i) / 6; arch.push([(span / 2) * Math.cos(a), 5.8 + 2.0 * Math.sin(a)]); }
  k.add(outline([[-span / 2 - 1, 5.8], ...arch, [span / 2 + 1, 5.8], [span / 2 + 1, 12.2], [0, 13.2], [-span / 2 - 1, 12.2]], 4.2), 'T_ISTRIAN');
  if (lod === 0) for (const s of [-1, 1]) {
    k.add(sbox(1.2, 1.1, 0.1, s * 2.2, 9.6, 2.15), 'SW_DARK');
    k.add(sbox(1.2, 1.1, 0.1, s * 2.2, 9.6, -2.15), 'SW_DARK');
    k.add(new THREE.CircleGeometry(0.6, 8).translate(0, 11.4, 2.16), 'SW_ISTRIAN');
  }
  return k;
}

// ================================================================ water props
/** Gondola: 11 m, asymmetric black hull with the curved prow iron and the raised stern. */
export function gondola(lod: number) {
  const k = new Kit('gondola');
  const L = 11, seg = lod ? 3 : 6;
  // hull: a lathe-like hull built from a tapered box loft: sheer rises at both ends, the prow higher
  const st: [number, number, number][] = []; // x, half-beam, sheer height
  for (let i = 0; i <= seg * 2; i++) { const t = i / (seg * 2), x = -L / 2 + L * t; const hb = 0.72 * Math.sin(Math.PI * Math.min(1, Math.max(0.02, t))) ** 0.6; const sh = 0.55 + 1.0 * (t < 0.5 ? (0.5 - t) * 2 : 0) ** 3 * 0.9 + 1.3 * (t > 0.5 ? (t - 0.5) * 2 : 0) ** 3; st.push([x, hb, sh]); }
  const pos: number[] = [], uv: number[] = [];
  const q = (a: number[], b: number[], c: number[], d: number[]) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); };
  for (let i = 0; i < st.length - 1; i++) {
    const [x0, b0, h0] = st[i], [x1, b1, h1] = st[i + 1];
    for (const s of [-1, 1]) q([x0, -0.1, 0], [x1, -0.1, 0], [x1, h1, s * b1], [x0, h0, s * b0]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  k.add(g, 'SW_LACQUER');
  // the ferro: a flat steel comb on the prow (6 teeth), and the stern's small curl
  k.add(outline([[0, 0], [0.15, 1.3], [0.55, 1.45], [0.45, 1.2], [0.45, 1.05], [0.62, 1.05], [0.62, 0.92], [0.45, 0.92], [0.45, 0.78], [0.62, 0.78], [0.62, 0.65], [0.45, 0.65], [0.3, 0.1]], 0.04).translate(L / 2 - 0.25, 1.1, 0), 'SW_IRON');
  if (lod === 0) {
    k.add(sbox(1.4, 0.35, 1.0, -0.6, 0.35, 0), 'SW_VELVET');
    k.add(sbox(0.5, 0.5, 0.5, -3.6, 0.5, 0.3), 'SW_TIMBER');
  }
  return k;
}
/** Bricola: three oak piles bound together with iron bands, leaning in; 4.5 m out of the water. */
export function bricola(lod: number) {
  const k = new Kit('bricola');
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; k.add(cyl(0.16, 0.2, 5.2, lod ? 4 : 6, 0.25 * Math.cos(a), -0.8, 0.25 * Math.sin(a), true).rotateZ(0.04 * Math.cos(a)).rotateX(0.04 * Math.sin(a)), 'SW_TIMBER'); }
  if (lod === 0) k.add(cyl(0.5, 0.5, 0.25, 6, 0, 3.6, 0, true), 'SW_IRON');
  return k;
}
/** Palina: a striped mooring pole with a gilt knob (the stripe colour comes from the instance tint). */
export function palina(lod: number) {
  const k = new Kit('palina');
  k.add(cyl(0.11, 0.13, 4.4, lod ? 4 : 6, 0, -1.0, 0, true), 'T_PALINA');
  if (lod === 0) k.add(lathe([[0.01, 0], [0.16, 0.12], [0.01, 0.3]], 5, 0, 3.4, 0), 'SW_GOLD');
  return k;
}
/** Vaporetto: white with a green band, a low cabin with a long window strip, a small wheelhouse. 23 m. */
export function vaporetto(lod: number) {
  const k = new Kit('vaporetto');
  k.add(sbox(23, 1.4, 4.4, 0, -0.6, 0), 'SW_WHITE');
  k.add(sbox(23.2, 0.35, 4.5, 0, 0.5, 0), 'SW_GREENBAND');
  k.add(sbox(14, 2.0, 3.8, -1.5, 0.85, 0), 'SW_WHITE');
  k.add(sbox(14.1, 0.8, 3.85, -1.5, 1.6, 0), 'SW_GLASS');
  k.add(sbox(2.6, 1.4, 2.4, 7.4, 0.85, 0), 'SW_WHITE');
  if (lod === 0) k.add(sbox(2.7, 0.5, 2.5, 7.4, 1.55, 0), 'SW_GLASS');
  return k;
}
/** Pontoon (imbarcadero): a floating box with a roofed waiting room; white with green trim. */
export function pontoon(lod: number) {
  const k = new Kit('pontoon');
  k.add(sbox(18, 1.0, 5.5, 0, -0.7, 0), 'SW_NAVY');
  k.add(sboxNB(12, 2.4, 4.2, 0, 0.3, 0), lod ? 'SW_WHITE' : 'T_STATION');
  k.add(hip(13, 5, 0.8, 0, 2.7, 0), 'SW_GREENBAND');
  return k;
}

// ================================================================ quay and street props
/** Venetian lamp: cast-iron post, a lantern with four panes and a crown (the pane glows at night). 4.6 m. */
export function lamp(lod: number) {
  const k = new Kit('lamp');
  k.add(lathe([[0.22, 0], [0.18, 0.4], [0.09, 0.6], [0.07, 3.4], [0.12, 3.6]], lod ? 4 : 6), 'SW_IRON');
  k.add(lathe([[0.15, 0], [0.3, 0.2], [0.26, 0.75], [0.05, 0.95]], 4, 0, 3.6, 0), 'SW_LAMP');
  if (lod === 0) k.add(cone(0.34, 0.3, 4, 0, 4.4, 0), 'SW_IRON');
  return k;
}
/** Bronze flagstaff on a cast pedestal (FL): 24 m, a red-and-gold game pennant (no emblem). */
export function flagstaff(lod: number) {
  const k = new Kit('flagstaff');
  k.add(lathe([[1.1, 0], [1.0, 0.8], [0.7, 1.4], [0.5, 2.6], [0.3, 3.0]], lod ? 6 : 10), 'SW_BRONZE');
  k.add(cyl(0.12, 0.2, 21, lod ? 4 : 6, 0, 3.0, 0, true), 'SW_IRON');
  k.add(box(5.5, 3.2, 0.04, 2.9, 22.0, 0), 'SW_VRED');
  return k;
}
/** Wellhead (vera da pozzo): a carved stone drum on two steps with an iron arm. */
export function wellhead(lod: number) {
  const k = new Kit('wellhead');
  k.add(cyl(1.6, 1.6, 0.3, 8, 0, 0, 0, true), 'SW_ISTRIAN');
  k.add(lathe([[0.95, 0], [1.05, 0.15], [0.9, 0.3], [0.9, 0.9], [1.05, 1.05], [1.0, 1.15]], lod ? 6 : 10, 0, 0.3, 0), 'SW_ISTRIAN');
  if (lod === 0) k.add(sbox(0.08, 1.2, 0.08, 0.95, 1.4, 0), 'SW_IRON');
  return k;
}
/** Cafe set: a round table, two chairs (instanced in rows under the Procuratie and in campi). */
export function cafeSet(lod: number) {
  const k = new Kit('cafe set');
  k.add(cyl(0.38, 0.38, 0.04, lod ? 5 : 8, 0, 0.74, 0, true), 'SW_WHITE');
  k.add(cyl(0.03, 0.03, 0.74, 3, 0, 0, 0, true), 'SW_IRON');
  for (const s of [-1, 1]) { k.add(sbox(0.42, 0.45, 0.42, s * 0.62, 0, 0), 'SW_TIMBER'); if (lod === 0) k.add(sbox(0.42, 0.45, 0.05, s * 0.62, 0.45, s * 0.2), 'SW_TIMBER'); }
  return k;
}
/** A Leoncino: a crouching red-marble lion, unwinged, children ride it (simplified volumes). */
export function leoncino(lod: number) {
  const k = new Kit('leoncino');
  k.add(sbox(2.6, 0.5, 1.0), 'SW_ISTRIAN');
  k.add(lathe([[0.01, 0], [0.42, 0.3], [0.48, 1.1], [0.36, 1.8], [0.01, 2.0]], lod ? 5 : 8).rotateZ(Math.PI / 2).translate(1.0, 0.85, 0), 'SW_REDMARBLE');
  k.add(lathe([[0.01, 0], [0.38, 0.15], [0.42, 0.45], [0.3, 0.72], [0.01, 0.8]], lod ? 5 : 8, -0.85, 0.95, 0), 'SW_REDMARBLE');
  return k;
}
export { seahorse, M };
