// La Caldera: the hero stadium (prototype geometry, world coordinates). Centre (0, -900); facade ellipse 84 x 76;
// the rim is a saddle: 48 m above the plaza along the east and west sides, falling to the plaza at both ends,
// where the glide flies in and out through open "mouths".
import { Kit, V, grid, tube, fan, sbox, box, smooth, THREE } from './helpers';
import { madridHeight } from '../sim/madridTerrain';

export const CAL = { x: 0, z: -900, a: 84, b: 76, pitchY: 37.8, rimH: 48, mouth: 16, full: 72, endH: 18 };
/** rim height above the plaza as a function of |x| (m): 0 inside the mouths, 48 along the sides */
export const VARIANT = { v: (process.env.CALV ?? 'B') as 'A' | 'B' };
/** glide line's x at the stadium (from glide.ts): 4.2 at the north facade, 5.0 at the south */
export const GLIDE_X = 4.6;
export const rimH = (x: number) => {
  if (VARIANT.v === 'A') return CAL.rimH * smooth(CAL.mouth, CAL.full, Math.abs(x - CAL.x));
  // B: 48 m sides; 16 m end walls with a U-shaped notch round the glide line (open 13.5 m either side of it)
  const side = CAL.rimH * smooth(30, 72, Math.abs(x - CAL.x));
  const end = 16 * smooth(13.5, 26, Math.abs(x - GLIDE_X));
  if (VARIANT.v === 'B') return Math.max(side, end);
  // C: 48 m sides, 18 m end walls all round the ends; a portal is cut through each end wall (portalTop)
  return Math.max(side, CAL.endH);
};
/** C: the portal through each end wall round the glide line: 27 m wide, 10.5 m clear above the plaza, upper corners rounded (r 4 m) */
export const PORTAL = { halfW: Number(process.env.CALW ?? 20), clear: 11.2, corner: 3 };
/** the glide line (from glide.ts) and the under-glide notch: framework rule 1.9 b wants anything in the 8.6 m band 10 m under the line */
import { glideShape } from '../sim/src/world/track';
const LIP = { x: 4.0, y: 54.15, z: -1011.8 }, LAND = { x: 5.2, y: 51.7, z: -787.6 }, APEX = 12;
export const glideAt = (x: number, z: number) => {
  const dx = LAND.x - LIP.x, dz = LAND.z - LIP.z, L2 = dx * dx + dz * dz;
  const u = ((x - LIP.x) * dx + (z - LIP.z) * dz) / L2;
  const px = LIP.x + dx * u, pz = LIP.z + dz * u;
  return { u, lat: Math.hypot(x - px, z - pz), y: LIP.y + (LAND.y - LIP.y) * u + APEX * glideShape(u) };
};
const notch = (v: THREE.Vector3) => { const g = glideAt(v.x, v.z); if (g.u > 0 && g.u < 1 && g.lat < 13) v.y = Math.min(v.y, g.y - 10.4); return v; };
/** height above the plaza below which the end wall is open at x (0 = no opening) */
export function portalTop(x: number) {
  if (VARIANT.v !== 'C') return 0;
  const d = Math.abs(x - GLIDE_X);
  if (d >= PORTAL.halfW) return 0;
  const c = PORTAL.corner, edge = PORTAL.halfW - c;
  if (d <= edge) return PORTAL.clear;
  return PORTAL.clear - c + Math.sqrt(Math.max(0, c * c - (d - edge) ** 2));
}
/** plaza height just outside the facade */
export const plazaAt = (x: number, z: number) => {
  const dx = x - CAL.x, dz = z - CAL.z, e = Math.hypot(dx / CAL.a, dz / CAL.b);
  return madridHeight(CAL.x + (dx / e) * 1.06, CAL.z + (dz / e) * 1.06);
};
/** point on the facade ellipse at parameter phi (0 = north, clockwise seen from above: +x is east), and its outward normal */
export function ell(phi: number, off = 0) {
  const x0 = CAL.a * Math.sin(phi), z0 = -CAL.b * Math.cos(phi);
  let nx = Math.sin(phi) / CAL.a, nz = -Math.cos(phi) / CAL.b; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
  return { x: CAL.x + x0 + nx * off, z: CAL.z + z0 + nz * off, nx, nz, tx: -nz, tz: nx };
}
/** distance from the centre to the facade along the polar direction theta (0 = north, clockwise) */
const rFace = (th: number) => 1 / Math.hypot(Math.sin(th) / CAL.a, Math.cos(th) / CAL.b);
/** the front row: a superellipse round the pitch, 40 m out at the sides, 54.7 m at the ends */
const rFront = (th: number) => 1 / Math.pow(Math.pow(Math.abs(Math.sin(th)) / 40, 4) + Math.pow(Math.abs(Math.cos(th)) / 54.7, 4), 0.25);
const dirOf = (th: number) => ({ x: Math.sin(th), z: -Math.cos(th) });
const P = (th: number, r: number, y: number) => { const d = dirOf(th); return V(CAL.x + d.x * r, y, CAL.z + d.z * r); };
/** facade belly: the fins' inward offset from the ellipse at height fraction t */
export const belly = (t: number) => -4.3 + 3.0 * Math.sin(Math.PI * (0.15 + 0.75 * t));

export const COL = {
  copper: '#b8673a', copperLit: '#d98b4f', bronze: '#7a5634', patina: '#3f8f86', terracotta: '#b5563a', brick: '#a4553b',
  concrete: '#bdb3a2', dark: '#3a3430', glass: '#4a5a66', glassLit: '#ffcf8a', zinc: '#6c6f72', underside: '#8d8273',
  teal: '#22c3b4', flood: '#fff4d6', grass: '#3f7a35', grass2: '#4a8a3d', albero: '#d6a453', seatT: '#c0583c', seatO: '#d99a3a', seatTeal: '#2a8f8a',
  crowd: '#8a5a48', paving: '#b9ad98', white: '#eeeae2',
};

/** ellipse parameters round the ring: N even steps plus 1 m steps across each portal, so the openings are cut exactly at any LOD */
function ringPhis(N: number) {
  const out: number[] = [];
  for (let i = 0; i <= N; i++) out.push((i / N) * Math.PI * 2);
  if (VARIANT.v === 'C') for (const end of [0, Math.PI]) for (let x = GLIDE_X - PORTAL.halfW - 1; x <= GLIDE_X + PORTAL.halfW + 1; x += 1) {
    let phi = Math.asin(Math.max(-1, Math.min(1, x / CAL.a)));
    phi = end === 0 ? (phi + Math.PI * 2) % (Math.PI * 2) : Math.PI - phi;
    out.push(phi);
  }
  return out.sort((a, b) => a - b);
}

export function caldera(lod: 0 | 1 | 2) {
  const k = new Kit('La Caldera');
  const N = lod === 0 ? 144 : lod === 1 ? 72 : 36; // polar segments round the bowl
  const TH = (i: number) => (i / N) * Math.PI * 2;
  // ---- facade fins (LOD0: real blades; LOD1/2: a skin) ----
  // equal arc-length spacing round the ellipse
  const S = 2000; const cum: number[] = [0]; let prev = ell(0);
  for (let i = 1; i <= S; i++) { const q = ell((i / S) * Math.PI * 2); cum.push(cum[i - 1] + Math.hypot(q.x - prev.x, q.z - prev.z)); prev = q; }
  const per = cum[S];
  const phiAtLen = (L: number) => { let lo = 0, hi = S; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < L) lo = m; else hi = m; } return (lo / S) * Math.PI * 2; };
  const finStep = 2.4;
  const nFins = Math.round(per / finStep);
  if (lod === 0) {
    for (let f = 0; f < nFins; f++) {
      const phi = phiAtLen((f + 0.5) * (per / nFins));
      const e0 = ell(phi);
      const H = rimH(e0.x);
      if (H < 4.2) continue;
      const py = plazaAt(e0.x, e0.z);
      const pt = portalTop(e0.x);
      const y0 = py + Math.max(3.2, pt), y1 = py + H;
      if (pt > 0 && y1 - y0 < 1) continue;
      const alpha = 0.6 * Math.sin(4 * phi); // louvre angle: waves of open and closed round the bowl
      const dx = e0.nx * Math.cos(alpha) + e0.tx * Math.sin(alpha), dz = e0.nz * Math.cos(alpha) + e0.tz * Math.sin(alpha);
      const px = -dz, pz = dx; // thickness direction
      const rows: THREE.Vector3[][] = [];
      const levels = 7;
      for (let l = 0; l < levels; l++) {
        const t = l / (levels - 1);
        const e = ell(phi, belly(t));
        const y = y0 + (y1 - y0) * t;
        const hd = 1.2, ht = 0.2;
        const c = [[hd, ht], [hd, -ht], [-hd, -ht], [-hd, ht], [hd, ht]].map(([a, b]) => V(e.x + dx * a + px * b, y, e.z + dz * a + pz * b));
        rows.push(c);
      }
      k.add(grid(rows), (f % 7 === 3) ? COL.bronze : COL.copper);
    }
  } else {
    // skin: a ribbed band following the belly (texture carries the louvres)
    const rows: THREE.Vector3[][] = [];
    const lv = lod === 1 ? 5 : 3;
    for (let l = 0; l < lv; l++) {
      const t = l / (lv - 1); const row: THREE.Vector3[] = [];
      for (const phi of ringPhis(N)) { const e0 = ell(phi), H = Math.max(0, rimH(e0.x)); const e = ell(phi, belly(t)); const py = plazaAt(e0.x, e0.z); const b0 = Math.max(Math.min(3.2, H), portalTop(e0.x)); row.push(V(e.x, py + b0 + Math.max(0, H - b0) * t, e.z)); }
      rows.push(row);
    }
    k.add(grid(rows), COL.copper);
  }
  // ---- plinth (terracotta brick, 3.2 m) and the concourse wall behind the fins ----
  {
    const outer: THREE.Vector3[] = [], top: THREE.Vector3[] = [], wallB: THREE.Vector3[] = [], wallT: THREE.Vector3[] = [], inner: THREE.Vector3[] = [];
    for (const phi of ringPhis(N)) {
      const e0 = ell(phi); const H = rimH(e0.x); const py = plazaAt(e0.x, e0.z);
      const e = ell(phi, -2.6), w = ell(phi, -4.6);
      const pt = portalTop(e0.x);
      const ph = pt > 0 ? pt : Math.min(3.2, H);
      outer.push(V(e.x, pt > 0 ? py + pt : py - 0.5, e.z)); top.push(V(e.x, py + ph, e.z)); inner.push(V(w.x, py + ph, w.z));
      wallB.push(V(w.x, py + ph, w.z)); wallT.push(V(w.x, py + Math.max(ph, H - 1.5), w.z));
    }
    k.add(grid([outer, top]), COL.terracotta);
    k.add(grid([top, inner]), COL.terracotta);
    k.add(grid([wallB, wallT]), COL.glass);
  }
  // ---- the rim lip: a copper tube along the saddle (two arcs, east and west), teal LED strip inside it ----
  for (const side of [1, -1]) {
    const pts: THREE.Vector3[] = [], led1: THREE.Vector3[] = [], led2: THREE.Vector3[] = [];
    const M = lod === 0 ? 160 : 60;
    // from the north mouth's edge round to the south mouth's edge
    for (let i = 0; i <= M; i++) {
      const phi = side > 0 ? (i / M) * Math.PI : Math.PI + (i / M) * Math.PI;
      const e0 = ell(phi); const H = rimH(e0.x); if (H < 0.6) continue;
      const py = plazaAt(e0.x, e0.z); const e = ell(phi, belly(1) + 0.6);
      pts.push(V(e.x, py + H + 0.4, e.z));
      const ei = ell(phi, belly(1) - 1.0); led1.push(V(ei.x, py + H - 0.2, ei.z)); led2.push(V(ei.x, py + H + 0.5, ei.z));
    }
    if (pts.length > 3) k.add(tube(pts, 0.9, lod === 0 ? 120 : 40, lod === 0 ? 8 : 5), COL.copperLit);
    if (led1.length > 3) k.add(grid([led1, led2]), COL.teal, 'E');
  }
  // the ribbon crosses each mouth flush with the plaza
  for (const z0 of [-1, 1]) {
    const row1: THREE.Vector3[] = [], row2: THREE.Vector3[] = [];
    for (let x = -20; x <= 20; x += 4) { const zz = CAL.z + z0 * CAL.b * Math.sqrt(Math.max(0, 1 - (x / CAL.a) ** 2)); const py = plazaAt(x, zz) + 0.03; row1.push(V(x, py, zz - z0 * 0.4)); row2.push(V(x, py, zz + z0 * 0.4)); }
    k.add(grid(z0 < 0 ? [row2, row1] : [row1, row2]), COL.teal, 'E');
  }
  // ---- the bowl: lower tier everywhere; middle and upper tiers along the sides ----
  const tier = (th: number, which: 0 | 1 | 2) => {
    const rf = rFace(th), r0 = rFront(th), d = dirOf(th);
    const xf = CAL.x + d.x * rf, zf = CAL.z + d.z * rf;
    const py = plazaAt(xf, zf), H = rimH(xf);
    const rL = Math.min(r0 + 23, rf - 3.2);
    if (which === 0) return { ok: true, r0, y0: CAL.pitchY + 1.0, r1: rL, y1: py - 0.3 };
    const rM0 = rL - 5, rM1 = Math.min(rM0 + 17, rf - 5.5);
    if (which === 1) return { ok: H >= 24, r0: rM0, y0: py + 4.5, r1: rM1, y1: py + 4.5 + 0.62 * (rM1 - rM0) };
    const rU0 = rM0 + 9, rU1 = Math.min(rU0 + 16, rf - 3.8), yU0 = py + 23.5;
    return { ok: H >= 40, r0: rU0, y0: yU0, r1: rU1, y1: Math.min(py + H - 6, yU0 + 0.72 * (rU1 - rU0)) };
  };
  const bands = lod === 0 ? [6, 5, 5] : lod === 1 ? [3, 2, 2] : [1, 1, 1];
  for (const which of [0, 1, 2] as const) {
    // contiguous runs of polar samples where the tier exists
    let run: number[] = [];
    const flush = () => {
      if (run.length < 2) { run = []; return; }
      const nb = bands[which];
      const rows: THREE.Vector3[][] = [];
      for (let b = 0; b <= nb; b++) rows.push(run.map((i) => { const t = tier(TH(i), which); const u = b / nb; const v = P(TH(i), t.r0 + (t.r1 - t.r0) * u, t.y0 + (t.y1 - t.y0) * u); return which === 0 ? notch(v) : v; }));
      k.add(grid(rows), which === 0 ? COL.crowd : which === 1 ? '#9a6048' : '#8c5c4c', 'C');
      // front fascia and the underside
      const fb = run.map((i) => { const t = tier(TH(i), which); return P(TH(i), t.r0, t.y0 - (which ? 1.4 : 1.0)); });
      const ft = run.map((i) => { const t = tier(TH(i), which); return P(TH(i), t.r0, t.y0); });
      k.add(grid([fb, ft]), which === 1 ? COL.teal : COL.concrete, which === 1 ? 'E' : 'F');
      if (which) {
        const ub = run.map((i) => { const t = tier(TH(i), which); return P(TH(i), t.r1, t.y1 - 2.4); });
        k.add(grid([ub, fb]), COL.underside);
        // end walls
        for (const i of [run[0], run[run.length - 1]]) { const t = tier(TH(i), which); k.add(fan([P(TH(i), t.r0, t.y0 - 1.4), P(TH(i), t.r0, t.y0), P(TH(i), t.r1, t.y1), P(TH(i), t.r1, t.y1 - 2.4)]), COL.concrete); }
      }
      run = [];
    };
    for (let i = 0; i <= N; i++) { const t = tier(TH(i % N), which); if (t.ok) run.push(i); else flush(); }
    flush();
  }
  // concourse floor ring at plaza level (between the lower tier's top and the plinth)
  {
    const a: THREE.Vector3[] = [], b: THREE.Vector3[] = [];
    for (let i = 0; i <= N; i++) { const th = TH(i); const t = tier(th, 0); const rf = rFace(th); a.push(P(th, t.r1, t.y1)); b.push(P(th, rf - 4.6, t.y1 + 0.3)); }
    k.add(grid([a, b]), COL.paving);
  }
  // ---- roofs over the east and west stands: a crescent each, inner edge at |x| = 40 ----
  for (const side of [1, -1]) {
    const outer: THREE.Vector3[] = [], inner: THREE.Vector3[] = [], innerLow: THREE.Vector3[] = [], under: THREE.Vector3[] = [], led: THREE.Vector3[] = [], flood: THREE.Vector3[] = [];
    const M = lod === 0 ? 48 : 16;
    for (let i = 0; i <= M; i++) {
      const th = side > 0 ? 0.1 + (i / M) * (Math.PI - 0.2) : Math.PI + 0.1 + (i / M) * (Math.PI - 0.2);
      const rf = rFace(th), d = dirOf(th), xf = CAL.x + d.x * rf, zf = CAL.z + d.z * rf, H = rimH(xf);
      if (H < 36) continue;
      const py = plazaAt(xf, zf);
      const rin = Math.min(40 / Math.abs(Math.sin(th)), rf - 6);
      // the roof's inner edge falls 3.5 m below the rim; the outer edge sits just under the lip
      outer.push(P(th, rf + belly(1) - 0.4, py + H - 0.2)); inner.push(P(th, rin, py + H - 3.5));
      innerLow.push(P(th, rin, py + H - 6.0)); under.push(P(th, rf + belly(1) - 0.6, py + H - 2.6));
      led.push(P(th, rin - 0.05, py + H - 4.6)); flood.push(P(th, rin - 0.05, py + H - 5.6));
    }
    if (outer.length > 2) {
      k.add(grid([outer, inner]), COL.zinc);
      k.add(grid([innerLow, under]), COL.underside);
      k.add(grid([inner, innerLow]), COL.bronze);
      k.add(grid([flood, led]), COL.teal, 'E');
      const fl2 = flood.map((p) => p.clone().setY(p.y - 0.4));
      k.add(grid([fl2, flood]), COL.flood, 'E');
      if (lod === 0) for (let i = 0; i < outer.length; i += 4) { const a = outer[i], b = inner[i]; const m = a.clone().add(b).multiplyScalar(0.5); const len = a.distanceTo(b); const g = box(0.8, 1.6, len, 0, 0, 0); g.lookAt(b.clone().sub(a)); g.translate(m.x, m.y + 0.9, m.z); k.add(g, COL.bronze); }
    }
  }
  // ---- the pitch, its ochre surround, goals and LED boards ----
  {
    const y = CAL.pitchY + 0.05;
    k.add(sbox(80, 0.1, 117, CAL.x, y - 0.1, CAL.z), COL.albero);
    for (let s = 0; s < 10; s++) k.add(sbox(68, 0.1, 10.5, CAL.x, y, CAL.z - 52.5 + 10.5 * s + 5.25), s % 2 ? COL.grass : COL.grass2);
    for (const gz of [-52.5, 52.5]) {
      const zz = CAL.z + gz, back = Math.sign(gz) * 2;
      k.add(sbox(0.15, 2.44, 0.15, -3.66, y, zz), COL.white); k.add(sbox(0.15, 2.44, 0.15, 3.66, y, zz), COL.white);
      k.add(sbox(7.5, 0.15, 0.15, 0, y + 2.4, zz), COL.white); k.add(sbox(7.5, 0.1, 2, 0, y + 2.4, zz + back / 2), '#dcdcd6');
    }
    if (lod < 2) {
      const ring: THREE.Vector3[] = [], ring2: THREE.Vector3[] = [];
      const pts: [number, number][] = [[-37, -56], [37, -56], [37, 56], [-37, 56], [-37, -56]];
      for (const [x, z] of pts) { ring.push(V(CAL.x + x, y, CAL.z + z)); ring2.push(V(CAL.x + x, y + 0.9, CAL.z + z)); }
      k.add(grid([ring, ring2]), COL.teal, 'E');
    }
  }
  // ---- two video screens on the roof ends (NE and SW), clear of the glide ----
  if (process.env.SCREENS) for (const [x, z, yaw] of [[58, -960, -0.6], [-58, -840, Math.PI - 0.6]] as const) {
    k.add(box(18, 10, 1.2, 0, 0, 0, yaw).translate(x, plazaAt(x * 1.3, z) + 30, z), COL.dark);
    k.add(box(17, 9, 0.2, 0, 0, 0, yaw).translate(x - Math.sin(yaw) * 0.0, plazaAt(x * 1.3, z) + 30, z), '#4fd8c8', 'E');
  }
  return k;
}
/** C: the portal frames: a teal LED outline round each opening and a bronze soffit (the lintel's underside) */
export function portals() {
  const k = new Kit('portals');
  if (VARIANT.v !== 'C') return k;
  for (const end of [-1, 1]) {
    const outline: THREE.Vector3[] = [], outline2: THREE.Vector3[] = [], soff1: THREE.Vector3[] = [], soff2: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = GLIDE_X - PORTAL.halfW + (2 * PORTAL.halfW * i) / 40;
      const zz = CAL.z + end * CAL.b * Math.sqrt(1 - (x / CAL.a) ** 2);
      const py = plazaAt(x, zz), pt = portalTop(x);
      const nz = end; // outward roughly along z at the ends
      outline.push(V(x, py + pt + 0.05, zz - nz * 1.4)); outline2.push(V(x, py + pt + 0.75, zz - nz * 1.4));
      soff1.push(V(x, py + pt, zz - nz * 1.2)); soff2.push(V(x, py + pt, zz - nz * 4.8));
    }
    k.add(grid([outline, outline2]), COL.teal, 'E');
    k.add(grid(end < 0 ? [soff1, soff2] : [soff2, soff1]), COL.bronze);
  }
  return k;
}
