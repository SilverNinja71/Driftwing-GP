// Prototype builders for Sundown Mesas' landmarks and town kit. Primitives only, one flat colour per part
// (the game maps each colour to an atlas cell). Local frames: y up, ground (or rail top) at y = 0.
import * as THREE from 'three';
import { Model, box, cyl, beam, rod, roofSheets, lathe, extrude, wheel, discWheel, sag, fbm3, V, mat4 } from './geo.ts';

export const C = {
  // timber and paint
  board: '#9a7650', boardGrey: '#8c8170', boardDark: '#5e4936', timber: '#6e5039', timberOld: '#7d6b58',
  cream: '#e6d8b8', oxblood: '#76291f', barn: '#8d3a28', sage: '#7f8c69', ochre: '#c59a45', slate: '#6a7c88', white: '#ece6d6',
  teal: '#4f7a78', mustard: '#c8a040',
  brick: '#8e4a35', adobe: '#c9a27a', stone: '#a7957c', tin: '#a2a6a4', rust: '#8a5236', shingle: '#5f4a3c', tarpaper: '#3e3a36',
  iron: '#2b2826', brass: '#c9a24c', glass: '#26303a', glassLit: '#ffb45a', canvas: '#e8dfc6', rope: '#b49a72',
  bottle: '#27443a', red: '#9a2c1f', black: '#1c1a19', gold: '#d4ae54',
  // rock strata (by world height, LAYOUT 3.2)
  rock1: '#7d3b2a', rock2: '#a8482c', rock3: '#e9c89a', rock4: '#c4552d', rock5: '#de8c63', rock6: '#ecd9b0', varnish: '#8a5a3e',
  // plants and animals
  saguaro: '#5d7344', saguaroDark: '#465a33', tumble: '#b59a6b', horseBay: '#6b3e24', horseDun: '#b08a5a', hide: '#7b4a2e', hideWhite: '#d9cbb2', horn: '#e4d6b4',
  water: '#4b6e78', hay: '#d1b35e', dirt: '#a8835a', tailings: '#d8c37a',
};

// ---------------------------------------------------------------- 1. Sundown Arch (hero)
/** The arch spans the road along z; its thickness runs along x (along the road). y = 0 is the road (149.7 m). */
export function sundownArch(lod = 0) {
  const m = new Model('Sundown Arch');
  const nu = lod === 0 ? 72 : lod === 1 ? 36 : 18;   // along the arch
  const nv = lod === 0 ? 22 : lod === 1 ? 12 : 8;    // around the cross-section
  const base = 149.7;
  // Outlines in the y-z plane (z along the arch, y up from the road), north foot (-z: the world's north) to south foot.
  // The opening is a tall, slightly pointed parabola 34 m wide and 34 m high, its apex 1 m north of centre; the outer
  // line has a heavy north shoulder that rises to 43.3 m and a slimmer, straighter south leg. Both run 7 m below ground.
  const OUT: [number, number][] = [[-31, -7], [-30.5, 0], [-29.6, 8], [-28.6, 16], [-27.4, 24], [-25.8, 31], [-23.4, 36.5], [-19.8, 40.6], [-15, 43], [-8, 43.3], [0, 42.4], [8, 41.6], [14, 40.3], [19, 37.4], [22.8, 32.4], [25.3, 25], [26.7, 17], [27.6, 8], [28.2, 0], [28.6, -7]];
  const IN: [number, number][] = [[-17.6, -7], [-17, 0], [-16.9, 6], [-16.5, 12], [-15.6, 18], [-14, 23.5], [-11.5, 28], [-8, 31.6], [-4.2, 33.5], [-1, 34], [2, 33.7], [6, 32.2], [10, 29.2], [13.2, 24.8], [15.4, 19], [16.6, 12], [17, 6], [17.1, 0], [17.3, -7]];
  const curve = (pts: [number, number][]) => new THREE.CatmullRomCurve3(pts.map(([z, y]) => V(0, y, z)), false, 'centripetal');
  const cO = curve(OUT), cI = curve(IN);
  const W = (u: number) => 8.0 - 1.7 * Math.sin(Math.PI * u) + (u < 0.5 ? 0.5 : 0);  // half thickness along x (thicker on the north half)
  const se = (c: number, e: number) => Math.sign(c) * Math.pow(Math.abs(c), e);
  const rows: THREE.Vector3[][] = [];
  const cols: string[][] = [];
  for (let i = 0; i <= nu; i++) {
    const u = i / nu;
    const a3 = cI.getPointAt(u), b3 = cO.getPointAt(u);
    const ia = new THREE.Vector2(a3.z, a3.y), ob = new THREE.Vector2(b3.z, b3.y);
    const mid = ia.clone().add(ob).multiplyScalar(0.5);
    const n = ob.clone().sub(ia); const t = n.length() / 2; n.normalize();
    const hFoot = Math.max(0, 1 - Math.max(0, mid.y) / 9);
    const flare = 1 + 0.4 * hFoot * hFoot;                     // the bottom 9 m of each leg widens
    const ring: THREE.Vector3[] = []; const rc: string[] = [];
    for (let j = 0; j < nv; j++) {
      const th = (j / nv) * Math.PI * 2;
      const cn = se(Math.cos(th), 0.6), cx = se(Math.sin(th), 0.7);
      // the flare widens the legs outward and along x only: the inner faces keep the 34 m clear span
      let yz = mid.clone().add(n.clone().multiplyScalar(t * (cn > 0 ? flare : 1) * cn + (cn > 0 ? 0 : t * (flare - 1) * 0)));
      if (cn < 0 && flare > 1) yz = yz.add(n.clone().multiplyScalar(t * (flare - 1) * 0.0));
      let x = W(u) * flare * cx;
      const dirN = Math.cos(th), dirX = Math.sin(th);
      const wy = yz.y + base;
      // bedding: soft layers recessed every ~3.4 m, a deeper notch at the 170 m contact; gentle fbm on top
      const bed = 0.45 * Math.pow(0.5 + 0.5 * Math.sin((wy / 3.4) * Math.PI * 2), 4) + (Math.abs(wy - 170) < 0.9 ? 0.6 : 0);
      const nz = fbm3(x * 0.09 + 3.1, wy * 0.07, yz.x * 0.09, lod === 0 ? 4 : 2);
      const d = 0.9 * nz - bed + (lod === 0 ? 0.18 * fbm3(x * 0.6, wy * 0.6, yz.x * 0.6, 2) : 0);
      // never displace the inner faces of the legs toward the road (|z| < 16.5 near the ground)
      const dd = dirN < -0.3 && yz.y < 20 ? Math.min(0, d) * 0 + Math.max(0, -d) * 0 - Math.max(0, d) : d;
      yz = yz.add(n.clone().multiplyScalar(dd * dirN));
      x += d * dirX;
      ring.push(V(x, yz.y, yz.x));
      let col = wy < 170 ? C.rock3 : wy < 200 ? C.rock4 : C.rock5;
      const streak = fbm3(yz.x * 0.8, wy * 0.04, x * 0.8, 2);
      if (Math.abs(dirX) > 0.55 && streak > 0.45 && wy < 182 && wy > 160) col = C.varnish;
      if (wy > 190 && dirN > 0.35) col = C.rock5;               // the caprock lip catches the light
      rc.push(col);
    }
    rows.push(ring); cols.push(rc);
  }
  const buckets = new Map<string, number[]>();
  const push = (col: string, ...p: THREE.Vector3[]) => { const b = buckets.get(col) ?? []; for (const q of p) b.push(q.x, q.y, q.z); buckets.set(col, b); };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const j2 = (j + 1) % nv;
    const a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][j2], d = rows[i][j2];
    push(cols[i][j], a, b, c, a, c, d);
  }
  for (const [col, arr] of buckets) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals();
    m.add(g, col);
  }
  // angular talus at the feet: flat-topped faceted blocks fallen from the bedding (cream, the lower stratum)
  if (lod < 2) {
    const blocks: [number, number, number, number, number][] = [[-9, -33, 3.2, 1.6, 0.3], [6, -35, 2.4, 1.2, 1.1], [11, -29, 1.8, 1.0, 2.0], [-12, 31, 2.6, 1.4, 0.7], [7, 33, 3.0, 1.5, 1.6], [-4, 37, 1.6, 0.9, 2.6], [12, -22, 1.4, 0.8, 0.4], [-11, 22, 1.5, 0.9, 2.2]];
    for (const [x, z, r, h, rot] of blocks.slice(0, lod === 0 ? 8 : 4)) {
      const g = new THREE.DodecahedronGeometry(1, 0); g.scale(r, h, r * 0.8); g.rotateY(rot); g.translate(x, h * 0.55, z);
      m.add(g, C.rock3);
    }
  }
  return m;
}

// ---------------------------------------------------------------- 2. Water tower
export function waterTower(lod = 0) {
  const m = new Model('Water tower');
  const seg = lod === 0 ? 20 : 12;
  const R = 3.6, tankH = 6, base = 12;
  // stave tank with iron hoops, dark red-brown; GOLDSPUR is a decal cell on the south (+z) face
  m.add(cyl(R, R, tankH, seg, 0, base + tankH / 2, 0, false), C.oxblood);
  if (lod === 0) for (let k = 0; k < 5; k++) m.add(cyl(R + 0.05, R + 0.05, 0.12, seg, 0, base + 0.5 + k * 1.25, 0, true), C.iron);
  m.add(box(5.6, 1.0, 0.06, 0, base + 3.2, R + 0.02), C.cream); // the GOLDSPUR band (decal cell)
  // roof: shallow cone + finial
  m.add(lathe([[R + 0.35, 0], [R + 0.3, 0.15], [0.25, 1.6], [0.01, 1.7]], seg).translate(0, base + tankH, 0), C.shingle);
  m.add(lathe([[0.12, 0], [0.12, 0.5], [0.2, 0.6], [0.01, 0.9]], 8).translate(0, base + tankH + 1.6, 0), C.iron);
  // tower: 4 battered posts from (±4.5) at the ground to (±3.0) under the tank, girts and X-bracing at 3 levels
  const P = (sx: number, sz: number, y: number) => { const s = 4.5 - (1.5 * y) / base; return V(sx * s, y, sz * s); };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.add(beam(P(sx, sz, 0), P(sx, sz, base), 0.36), C.timber);
  const lv = [0.6, 4.2, 8.1, 11.6];
  for (let l = 0; l < lv.length; l++) {
    for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as const) {
      m.add(beam(P(a[0], a[1], lv[l]), P(b[0], b[1], lv[l]), 0.22), C.timber);
      if (l < lv.length - 1 && lod === 0) {
        m.add(rod(P(a[0], a[1], lv[l]), P(b[0], b[1], lv[l + 1]), 0.05, 4), C.iron);
        m.add(rod(P(b[0], b[1], lv[l]), P(a[0], a[1], lv[l + 1]), 0.05, 4), C.iron);
      }
    }
  }
  // deck joists, catwalk ring with posts and rail
  m.add(box(7.8, 0.4, 7.8, 0, base - 0.2, 0), C.timber);
  m.add(cyl(R + 1.0, R + 1.0, 0.12, seg, 0, base - 0.35, 0), C.board);
  if (lod === 0) {
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; m.add(box(0.08, 1.0, 0.08, Math.cos(a) * (R + 0.95), base + 0.2, Math.sin(a) * (R + 0.95)), C.timber); }
    m.add(cyl(R + 0.95, R + 0.95, 0.08, seg, 0, base + 0.7, 0, true), C.timber);
    // ladder up the north-east post
    const l0 = P(1, -1, 0).add(V(0.45, 0, -0.45)), l1 = P(1, -1, base).add(V(0.45, 0, -0.45));
    m.add(beam(l0.clone().add(V(-0.25, 0, -0.25)), l1.clone().add(V(-0.25, 0, -0.25)), 0.08), C.timber);
    m.add(beam(l0.clone().add(V(0.25, 0, 0.25)), l1.clone().add(V(0.25, 0, 0.25)), 0.08), C.timber);
  }
  // spout: a hinged chute swung out north (-z) over the track (z -232.5 is 11.5 m from the centre), stowed raised:
  // its mouth at 7.0 m (flare bottom 6.1 m), so the 4.2 m Sundown Mail passes under it. GOLDSPUR faces south (+z)
  const s0 = V(0, base + 0.3, -R + 0.4), s1 = V(0, 7.0, -11.5);
  m.add(rod(s0, s1, 0.32, lod === 0 ? 10 : 6), C.iron);
  m.add(lathe([[0.32, 0], [0.45, -0.6], [0.48, -0.9]], 8).translate(s1.x, s1.y, s1.z), C.iron);
  m.add(rod(V(0, base + tankH - 0.2, -R), V(0, 8.95, -8.5), 0.025, 4), C.rope); // the chain holding it up
  m.add(box(0.5, 0.7, 0.5, 0, base + tankH + 0.1, -R - 0.2), C.iron);                // its pulley block at the rim
  return m;
}

// ---------------------------------------------------------------- 3. Town buildings (false fronts)
export interface BuildingSpec {
  w: number; d: number; floors: number[]; front: number;
  shape: 'flat' | 'step' | 'shoulder' | 'parapet' | 'gable';
  porch?: 'awning' | 'balcony' | 'gallery' | 'none';
  porchDepth?: number;
  bays: number; wall: string; trim: string; roof: string;
  door?: 'double' | 'batwing' | 'single' | 'barn' | 'open';
  sign?: string; shop?: boolean; brick?: boolean;
}

/** Front face on x = 0 facing +x (the street); body to -x; frontage along z. */
export function building(s: BuildingSpec, lod = 0) {
  const m = new Model('building');
  const H = s.floors.reduce((a, b) => a + b, 0);
  const hw = s.w / 2;
  // body (bottom face dropped: it sits on its pad)
  m.add(box(s.d, H, s.w, -s.d / 2, H / 2, 0, 0, true), s.wall);
  // roof: low gable along x hidden behind the false front (8 deg), or a steep gable for gable fronts
  if (s.shape === 'gable') {
    const rise = hw * Math.tan((35 * Math.PI) / 180);
    const tri = extrude([[-hw - 0.01, 0], [hw + 0.01, 0], [0, rise]], 0.3).rotateY(Math.PI / 2);
    m.add(tri.clone().translate(-0.15, H, 0), s.wall);
    m.add(tri.clone().translate(-s.d + 0.15, H, 0), s.wall);
    for (const g of roofSheets(s.w, rise, s.d, 0.18, 0, H, 0, 0.45)) m.add(g.rotateY(Math.PI / 2).translate(-s.d / 2, 0, 0), s.roof);
  } else {
    const rise = hw * Math.tan((8 * Math.PI) / 180);
    for (const g of roofSheets(s.w - 0.2, rise, s.d - 0.2, 0.15, 0, H - 0.1, 0, 0.15)) m.add(g.rotateY(Math.PI / 2).translate(-s.d / 2 - 0.15, 0, 0), s.roof);
    const tri = extrude([[-hw, 0], [hw, 0], [0, rise]], 0.2).rotateY(Math.PI / 2);
    m.add(tri.translate(-s.d + 0.1, H, 0), s.wall);
  }
  // false front: a board wall rising above the roof, its outline per shape; cornice and brackets
  if (s.shape !== 'gable' && s.front > H) {
    const F = s.front, pts: [number, number][] = [];
    if (s.shape === 'flat' || s.shape === 'parapet') pts.push([-hw, 0], [hw, 0], [hw, F - H], [-hw, F - H]);
    else if (s.shape === 'step') { const c = s.w * 0.22; pts.push([-hw, 0], [hw, 0], [hw, F - H - 1.4], [c, F - H - 1.4], [c, F - H], [-c, F - H], [-c, F - H - 1.4], [-hw, F - H - 1.4]); }
    else if (s.shape === 'shoulder') {
      const c = s.w * 0.25, top = F - H, low = top - 1.6;
      pts.push([-hw, 0], [hw, 0], [hw, low]);
      for (let k = 0; k <= 6; k++) { const a = (k / 6) * (Math.PI / 2); pts.push([c + (hw - c) * Math.cos(a), low + 1.6 * Math.sin(a)]); }
      pts.push([-c, top]);
      for (let k = 0; k <= 6; k++) { const a = (Math.PI / 2) * (1 - k / 6); pts.push([-c - (hw - c) * Math.cos(a), low + 1.6 * Math.sin(a)]); }
    }
    const ff = extrude(pts, 0.3).rotateY(Math.PI / 2).translate(-0.15, H, 0);
    m.add(ff, s.wall);
    // cornice along the top edge (straight runs only), with brackets
    const ct = s.shape === 'step' ? [[-s.w * 0.22, s.w * 0.22, F], [-hw, -s.w * 0.22, F - 1.4], [s.w * 0.22, hw, F - 1.4]] : s.shape === 'shoulder' ? [[-s.w * 0.25, s.w * 0.25, F]] : [[-hw, hw, F]];
    for (const [a, b, y] of ct) {
      m.add(box(0.75, 0.45, b - a + 0.5, 0.2, y + 0.05, (a + b) / 2), s.trim);
      if (lod === 0) for (let z = a + 0.6; z < b - 0.3; z += 1.6) m.add(box(0.35, 0.5, 0.18, 0.15, y - 0.4, z), s.trim);
    }
    if (s.shape === 'parapet') m.add(extrude([[-3.2, 0], [3.2, 0], [0, 1.6]], 0.35).rotateY(Math.PI / 2).translate(0.05, F + 0.25, 0), s.trim);
    // the sign board on the false front: a trade pictogram (or word) cell
    m.add(box(0.08, 1.6, Math.min(s.w * 0.55, 12), 0.2, H + (F - H) * 0.45, 0), C.cream);
  }
  // corner boards and a belt course between storeys
  m.add(box(0.12, H, 0.3, 0.05, H / 2, hw - 0.15), s.trim); m.add(box(0.12, H, 0.3, 0.05, H / 2, -hw + 0.15), s.trim);
  let y = 0;
  for (let f = 0; f < s.floors.length; f++) {
    const fh = s.floors[f];
    if (f > 0) m.add(box(0.16, 0.25, s.w, 0.06, y, 0), s.trim);
    // windows: ground floor shop windows and doors, upper floors sash windows with hoods
    const bays = s.bays;
    for (let b = 0; b < bays; b++) {
      const z = -hw + (s.w / bays) * (b + 0.5);
      const isDoor = f === 0 && (bays % 2 ? b === (bays - 1) / 2 : b === bays / 2 - 1 || b === bays / 2) && s.door !== 'open';
      if (f === 0) {
        if (isDoor) {
          const dw = s.door === 'barn' ? 4.5 : 1.9, dh = s.door === 'barn' ? 4.5 : 2.7;
          m.add(box(0.06, dh, dw, 0.02, dh / 2, z), s.door === 'batwing' ? C.black : C.boardDark);
          if (s.door === 'batwing') { m.add(box(0.08, 1.1, 0.85, 0.12, 1.45, z - 0.45), s.trim); m.add(box(0.08, 1.1, 0.85, 0.12, 1.45, z + 0.45), s.trim); }
          m.add(box(0.14, 0.18, dw + 0.4, 0.06, dh + 0.1, z), s.trim);
          if (s.door === 'barn') m.add(box(0.12, 0.2, dw, 0.08, dh / 2, z), s.trim);
        } else if (s.shop !== false) {
          const ww = Math.min(2.4, s.w / bays - 0.8), wh = Math.min(2.4, fh - 1.4);
          m.add(box(0.04, wh, ww, 0.02, 0.9 + wh / 2, z), C.glass);
          if (lod === 0) { m.add(box(0.12, 0.12, ww + 0.2, 0.06, 0.9, z), s.trim); m.add(box(0.12, 0.12, ww + 0.2, 0.06, 0.9 + wh, z), s.trim); m.add(box(0.1, wh, 0.08, 0.06, 0.9 + wh / 2, z), s.trim); }
        }
      } else {
        const ww = 1.05, wh = Math.min(1.9, fh - 1.4);
        m.add(box(0.04, wh, ww, 0.02, y + 0.85 + wh / 2, z), C.glass);
        if (lod === 0) {
          m.add(box(0.12, 0.1, ww + 0.25, 0.06, y + 0.82, z), s.trim);
          m.add(box(0.18, 0.28, ww + 0.45, 0.08, y + 0.85 + wh + 0.2, z), s.trim); // hood
          m.add(box(0.1, wh, 0.1, 0.06, y + 0.85 + wh / 2, z - ww / 2), s.trim); m.add(box(0.1, wh, 0.1, 0.06, y + 0.85 + wh / 2, z + ww / 2), s.trim);
        }
      }
    }
    y += fh;
  }
  // porch: awning on posts, a balcony (posts carry a deck at the first floor and a roof above), or a two-level gallery
  const pd = s.porchDepth ?? 3.2;
  if (s.porch && s.porch !== 'none') {
    const levels = s.porch === 'gallery' ? [s.floors[0], s.floors[0] + s.floors[1]] : s.porch === 'balcony' ? [s.floors[0]] : [];
    const roofY = s.porch === 'awning' ? Math.min(3.7, s.floors[0] - 0.3) : levels[levels.length - 1] + Math.min(3.3, s.floors[levels.length] - 0.3);
    const nPost = Math.max(3, Math.round(s.w / 3.6) + 1);
    for (let k = 0; k < nPost; k++) {
      const z = -hw + 0.3 + ((s.w - 0.6) * k) / (nPost - 1);
      m.add(box(0.2, roofY, 0.2, pd - 0.1, roofY / 2, z), s.trim);
      if (lod === 0) m.add(beam(V(pd - 0.1, roofY - 0.9, z), V(pd - 0.7, roofY - 0.25, z), 0.12), s.trim); // knee brace
    }
    m.add(box(0.25, 0.3, s.w, pd - 0.1, roofY - 0.1, 0), s.trim);
    // shed roof from the wall down to the posts
    const rg = new THREE.BoxGeometry(pd + 0.5, 0.12, s.w + 0.3);
    rg.rotateZ(-0.12).translate((pd + 0.5) / 2 - 0.05, roofY + 0.25, 0);
    m.add(rg, s.roof);
    for (const ly of levels) {
      m.add(box(pd, 0.25, s.w, pd / 2, ly, 0), C.board);           // deck
      m.add(box(0.12, 0.1, s.w, pd - 0.1, ly + 1.0, 0), s.trim);     // top rail
      m.add(box(0.06, 0.85, s.w - 0.2, pd - 0.1, ly + 0.55, 0), C.boardGrey); // baluster screen (cut-out cell)
    }
  }
  return m;
}

export const SPECS: Record<string, BuildingSpec> = {
  saloon: { w: 28, d: 21, floors: [4.6, 3.8], front: 11, shape: 'shoulder', porch: 'balcony', bays: 7, wall: C.oxblood, trim: C.cream, roof: C.shingle, door: 'batwing' },
  hotel: { w: 30, d: 23, floors: [4.4, 3.6, 3.6], front: 14, shape: 'step', porch: 'gallery', bays: 9, wall: C.cream, trim: C.bottle, roof: C.shingle, door: 'double' },
  mercantile: { w: 24, d: 25, floors: [4.6, 3.4], front: 10, shape: 'flat', porch: 'awning', bays: 6, wall: C.sage, trim: C.cream, roof: C.tin, door: 'double' },
  bank: { w: 18, d: 19, floors: [4.4, 3.6], front: 9, shape: 'parapet', porch: 'none', bays: 4, wall: C.brick, trim: C.stone, roof: C.tarpaper, door: 'double', brick: true },
  assay: { w: 16, d: 15, floors: [4.4], front: 6, shape: 'flat', porch: 'awning', bays: 3, wall: C.adobe, trim: C.timber, roof: C.tarpaper, door: 'single' },
  sheriff: { w: 16, d: 15, floors: [4.4], front: 6, shape: 'step', porch: 'awning', bays: 3, wall: C.stone, trim: C.boardDark, roof: C.tarpaper, door: 'single' },
  barber: { w: 16, d: 15, floors: [4.4], front: 6, shape: 'shoulder', porch: 'awning', bays: 3, wall: C.white, trim: C.red, roof: C.tin, door: 'single' },
  telegraph: { w: 14, d: 15, floors: [4.4], front: 6, shape: 'flat', porch: 'awning', bays: 3, wall: C.ochre, trim: C.boardDark, roof: C.tin, door: 'single' },
  livery: { w: 22, d: 27, floors: [5.6], front: 0, shape: 'gable', porch: 'none', bays: 3, wall: C.barn, trim: C.white, roof: C.tin, door: 'barn' },
  blacksmith: { w: 14, d: 15, floors: [4.6], front: 6, shape: 'flat', porch: 'awning', porchDepth: 3.2, bays: 3, wall: C.boardGrey, trim: C.boardDark, roof: C.rust, door: 'open' },
};

/** The livery's extras: a hay hood and loft door in the gable, a corral beside it. */
export function liveryExtras(lod = 0) {
  const m = new Model('livery extras');
  m.add(box(0.1, 2.2, 2.6, 0.05, 7.3, 0), C.boardDark);            // loft door
  m.add(beam(V(0.0, 9.6, 0), V(1.8, 9.6, 0), 0.3), C.timber);        // hay beam
  m.add(box(1.9, 0.12, 2.6, 0.9, 9.95, 0), C.tin);                   // hood
  if (lod === 0) m.add(rod(V(1.6, 9.5, 0), V(1.6, 6.4, 0), 0.03, 4), C.rope);
  return m;
}

// ---------------------------------------------------------------- 4. Church (Goldspur Loop)
export function church(lod = 0) {
  const m = new Model('Church');
  const w = 10, L = 20, wh = 4.5, rise = 5 * Math.tan((40 * Math.PI) / 180);
  // nave along z, the front (tower end) at z = -L/2 facing north (-z)
  m.add(box(w, wh, L, 0, wh / 2, 0, 0, true), C.white);
  for (const g of roofSheets(w, rise, L, 0.16, 0, wh, 0, 0.45)) m.add(g, C.shingle);
  const gt = extrude([[-w / 2, 0], [w / 2, 0], [0, rise]], 0.25);
  m.add(gt.clone().translate(0, wh, L / 2 - 0.12), C.white);
  m.add(gt.clone().translate(0, wh, -L / 2 + 0.12), C.white);
  // pointed windows along the nave (lancets): a box plus a small gable on top
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) {
    const z = -6 + k * 4.5;
    m.add(box(0.06, 2.2, 1.0, sx * (w / 2 + 0.02), 2.3, z), C.glass);
    m.add(extrude([[-0.5, 0], [0.5, 0], [0, 0.7]], 0.06).rotateY(Math.PI / 2).translate(sx * (w / 2 + 0.02), 3.4, z), C.glass);
  }
  // tower on the north front: 3.2 m square to 12 m, open belfry to 14 m, spire to 18 m
  const tz = -L / 2 - 1.6;
  m.add(box(3.2, 12, 3.2, 0, 6, tz, 0, true), C.white);
  m.add(box(1.4, 2.6, 0.06, 0, 1.3, tz - 1.62), C.boardDark); // door
  m.add(extrude([[-0.7, 0], [0.7, 0], [0, 0.8]], 0.06).translate(0, 2.6, tz - 1.62), C.boardDark);
  m.add(box(0.8, 1.6, 0.06, 0, 7.6, tz - 1.62), C.glass);
  for (const [px, pz] of [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]) m.add(box(0.35, 2, 0.35, px, 13, tz + pz), C.white);
  m.add(box(3.5, 0.3, 3.5, 0, 12.05, tz), C.white);
  m.add(box(3.6, 0.35, 3.6, 0, 14.1, tz), C.white);
  if (lod === 0) m.add(lathe([[0.45, 0], [0.5, 0.7], [0.12, 0.8]], 10).translate(0, 12.4, tz), C.brass); // the bell
  m.add(new THREE.ConeGeometry(2.0, 4.0, 4, 1, true).rotateY(Math.PI / 4).translate(0, 16.3, tz), C.shingle);
  m.add(box(0.08, 0.9, 0.08, 0, 18.6, tz), C.iron);
  m.add(box(0.5, 0.08, 0.08, 0, 18.75, tz), C.iron);
  // steps and a picket fence line in front
  m.add(box(3.6, 0.3, 1.2, 0, 0.15, tz - 2.2), C.boardGrey);
  return m;
}

// ---------------------------------------------------------------- 5. Mine: headframe, hoist house, stamp mill, tram tower
export function headframe(lod = 0) {
  const m = new Model('Headframe');
  const H = 20.2;
  // 4 posts battered from (±3.2) at the collar to (±1.4) under the sheave deck
  const P = (sx: number, sz: number, y: number) => { const s = 3.2 - (1.8 * y) / H; return V(sx * s, y, sz * s); };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.add(beam(P(sx, sz, 0), P(sx, sz, H), 0.45), C.timberOld);
  const lv = [1.0, 5.6, 10.2, 14.8, 19.4];
  for (let l = 0; l < lv.length; l++) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as const) {
    m.add(beam(P(a[0], a[1], lv[l]), P(b[0], b[1], lv[l]), 0.3), C.timberOld);
    if (l < lv.length - 1 && lod === 0) m.add(beam(P(a[0], a[1], lv[l]), P(b[0], b[1], lv[l + 1]), 0.22), C.timberOld);
  }
  // backstays leaning toward the hoist house (local -x), carrying the cable's pull
  m.add(beam(V(-1.4, H - 0.4, -1.2), V(-13.5, 0, -1.6), 0.4), C.timberOld);
  m.add(beam(V(-1.4, H - 0.4, 1.2), V(-13.5, 0, 1.6), 0.4), C.timberOld);
  if (lod === 0) m.add(beam(V(-7.4, 10.4, -1.4), V(-7.4, 10.4, 1.4), 0.25), C.timberOld);
  // sheave deck and the wheel (3 m), cable down the shaft and off to the hoist
  m.add(box(3.4, 0.35, 3.4, 0, H + 0.1, 0), C.timberOld);
  for (const g of wheel(1.5, 0.25, lod === 0 ? 8 : 4, lod === 0 ? 20 : 12, 0.12)) m.add(g.translate(0, H + 1.75, 0), C.iron);
  m.add(box(0.3, 1.6, 0.3, 0, H + 0.9, -0.5), C.timberOld); m.add(box(0.3, 1.6, 0.3, 0, H + 0.9, 0.5), C.timberOld);
  m.add(rod(V(-1.5, H + 1.75, 0), V(-24, 3.2, 0), 0.04, 4), C.iron);
  m.add(rod(V(1.5, H + 1.75, 0), V(1.5, 2, 0), 0.04, 4), C.iron);
  // ore bin with a sloped hopper and chute, and the shaft collar
  m.add(box(4.5, 4.0, 4.5, 4.6, 9.5, 0), C.board);
  m.add(beam(V(4.6, 7.5, 0), V(6.8, 4.6, 0), 0.9, 0.9), C.board);
  m.add(box(7.5, 0.6, 7.5, 0, 0.3, 0), C.timberOld);
  for (const [x, z] of [[2.6, -2], [6.6, -2], [2.6, 2], [6.6, 2]]) m.add(box(0.35, 7.5, 0.35, x, 3.75, z), C.timberOld);
  return m;
}

export function hoistHouse(lod = 0) {
  const m = new Model('Hoist house');
  m.add(box(18, 6, 12, 0, 3, 0, 0, true), C.tin);
  for (const g of roofSheets(12, 2.2, 18, 0.12, 0, 6, 0, 0.4)) m.add(g.rotateY(Math.PI / 2), C.rust);
  for (let k = 0; k < 4; k++) m.add(box(0.05, 1.4, 1.4, 9.02, 3.6, -4.5 + k * 3), C.glass);
  m.add(cyl(0.55, 0.65, 12.5, lod === 0 ? 12 : 8, -6, 6.25, 3.5), C.iron); // boiler stack (smoke from its top)
  if (lod === 0) for (const a of [0, 1, 2]) m.add(rod(V(-6, 10.5, 3.5), V(-6 + [3, -3, 0][a], 0, 3.5 + [3, 3, -4][a]), 0.02, 3), C.iron);
  return m;
}

export function stampMill(lod = 0) {
  const m = new Model('Stamp mill');
  // three roof steps falling north (local -x... here +x is north toward the railway): 16 m, 11.5 m, 7.5 m
  const steps: [number, number, number, number][] = [[-9, 10, 16, 24], [0.5, 9, 11.5, 24], [9.5, 9, 7.5, 22]]; // x centre, length, height, width
  for (const [x, l, h, w] of steps) {
    m.add(box(l, h, w, x, h / 2, 0, 0, true), C.boardGrey);
    const roof = new THREE.BoxGeometry(l + 0.6, 0.12, w + 0.6); roof.rotateZ(0.22).translate(x, h + 0.9, 0);
    m.add(roof, C.rust);
    m.add(box(0.05, 1.0, w * 0.8, x + l / 2 + 0.03, h - 1.5, 0), C.glass); // clerestory band
  }
  // monitor (raised ventilator) on the top step, and an ore chute out over the siding on the low end
  m.add(box(8, 1.4, 4, -9, 17.4, 0), C.boardGrey);
  m.add(box(8.4, 0.12, 5.2, -9, 18.2, 0), C.rust);
  m.add(beam(V(14, 5.5, 4), V(18.5, 3.2, 4), 1.1, 1.0), C.board);
  for (const z of [-11.8, 11.8]) for (let k = 0; k < (lod === 0 ? 6 : 3); k++) m.add(box(0.3, 3, 0.3, -12 + k * 5, 1.5, z), C.timberOld); // foundation posts showing
  return m;
}

export function tramTower(lod = 0) {
  const m = new Model('Tram tower');
  // an A-frame 18 m tall with a crossarm carrying the full and return cables 2.6 m apart
  const H = 18;
  for (const sz of [-1, 1]) { m.add(beam(V(-2.6, 0, sz * 2.2), V(0, H, sz * 1.2), 0.35), C.timberOld); m.add(beam(V(2.6, 0, sz * 2.2), V(0, H, sz * 1.2), 0.35), C.timberOld); }
  m.add(beam(V(0, H, -2.2), V(0, H, 2.2), 0.4), C.timberOld);
  if (lod === 0) for (const y of [5, 11]) { const s = 2.6 * (1 - y / H); m.add(beam(V(-s, y, -2.2 + y / 18), V(s, y, -2.2 + y / 18), 0.22), C.timberOld); m.add(beam(V(-s, y, 2.2 - y / 18), V(s, y, 2.2 - y / 18), 0.22), C.timberOld); }
  for (const sz of [-1.3, 1.3]) m.add(box(0.5, 0.35, 0.5, 0, H + 0.35, sz), C.iron);
  return m;
}

export function bucket() {
  const m = new Model('Ore bucket');
  m.add(lathe([[0.35, 0], [0.55, 0.85], [0.58, 0.9]], 8), C.rust);
  m.add(rod(V(0, 0.9, 0), V(0, 2.2, 0), 0.04, 4), C.iron);
  m.add(box(0.5, 0.12, 0.12, 0, 2.25, 0), C.iron);
  return m;
}

export function oreCart() {
  const m = new Model('Ore cart');
  m.add(lathe([[0.45, 0], [0.62, 0.75]], 4, Math.PI / 4).scale(1.3, 1, 0.9).translate(0, 0.45, 0), C.rust);
  for (const x of [-0.45, 0.45]) for (const z of [-0.33, 0.33]) m.add(discWheel(0.2, 0.08, 8).translate(x, 0.2, z), C.iron);
  return m;
}

/** Last Chance Tunnel portal: legs at ±12.8 m (inner faces 2.7 m beyond the east portal's wall line, ±9.66), a polygonal
 *  timber cap 8.6 m clear at the centre and 7.4 m over the corridor's edges. */
export function tunnelPortal(lod = 0) {
  const m = new Model('Tunnel portal');
  const legX = 12.8, legTop = 6.4, capY = 8.6, capX = 7.2;
  for (const s of [-1, 1]) {
    m.add(box(0.8, legTop + 0.6, 0.8, s * legX, (legTop + 0.6) / 2 - 0.6, 0), C.timber);
    m.add(beam(V(s * legX, legTop, 0), V(s * capX, capY, 0), 0.75), C.timber);
    m.add(box(0.9, 0.6, 1.0, s * legX, legTop + 0.1, 0), C.timber); // corbel
  }
  m.add(box(capX * 2 + 0.8, 0.9, 0.9, 0, capY + 0.45, 0), C.timber);
  // lagging boards above the cap and the rock collar (rough boulders hide the seam with the cliff face)
  m.add(box(legX * 2 + 1.2, 4.2, 0.25, 0, capY + 2.6, 0.5), C.boardDark);
  for (const s of [-1, 1]) m.add(box(legX - 9.5, legTop, 0.25, s * (9.5 + (legX - 9.5) / 2), legTop / 2, 0.5), C.boardDark);
  for (const s of [-1, 1]) { const g = new THREE.DodecahedronGeometry(1, 0); g.scale(2.4, 1.6, 2.0); g.translate(s * (legX + 2.0), 0.8, 0.8); m.add(g, C.rock3); }
  // diagonal lagging struts and a header plank band (no lettering)
  for (const s of [-1, 1]) m.add(beam(V(s * legX, 0.4, -0.5), V(s * (legX - 1.6), 4.4, -0.5), 0.3), C.timber);
  // lanterns on iron hooks at both legs (glow sprites in the game)
  for (const s of [-1, 1]) { m.add(rod(V(s * legX, 5.2, -0.4), V(s * legX, 5.2, -1.1), 0.03, 4), C.iron); m.add(box(0.3, 0.45, 0.3, s * legX, 4.85, -1.1), C.glassLit); }
  return m;
}

/** One tunnel set (merged every 4 m), drawn for a ±9.1 m corridor (wall line ±9.5): post centres at the wall line + 0.475,
 *  so their faces stand 0.25 m behind the collision wall; a full-width cap (underside 7.2 m) and short knee braces from
 *  6.65 m on the posts. The bore shell's lagging stands behind the posts. */
export function tunnelSet() {
  const m = new Model('Tunnel set');
  const px = 9.5 + 0.475;
  for (const s of [-1, 1]) { m.add(box(0.45, 7.225, 0.45, s * px, 7.225 / 2, 0), C.timberOld); m.add(beam(V(s * px, 6.65, 0), V(s * 8.2, 7.225, 0), 0.4), C.timberOld); }
  m.add(box(px * 2 + 0.45, 0.45, 0.45, 0, 7.45, 0), C.timberOld);
  return m;
}

// ---------------------------------------------------------------- 6. Railway: trestle bents, Howe trusses, the train
/** A trestle bent from the cap (y = 0, under the stringers) down `h` metres; outer posts battered 1:6. */
export function trestleBent(h: number, lod = 0, storey = 8) {
  const m = new Model('bent');
  const top = 1.6; // half spacing of the outer posts at the cap
  const half = (y: number) => top + (-y) / 6;
  const bottom = -h;
  m.add(box(0.4, 0.4, top * 2 + 1.2, 0, -0.2, 0), C.timber); // cap
  for (const s of [-1, 1]) {
    m.add(beam(V(0, 0, s * top), V(0, bottom, s * half(bottom)), 0.36), C.timber);     // battered outer post
    m.add(beam(V(0, 0, s * 0.55), V(0, bottom, s * 0.55), 0.34), C.timber);           // plumb inner post
  }
  const n = Math.max(1, Math.round(h / storey));
  const ys: number[] = [];
  for (let k = 1; k <= n; k++) ys.push(-Math.min(h, (h / n) * k));
  let yPrev = 0;
  for (const y of ys) {
    m.add(beam(V(0, y, -half(y) - 0.3), V(0, y, half(y) + 0.3), 0.3, 0.25), C.timber); // sash
    if (lod === 0 || y > -40) {
      m.add(beam(V(0.2, yPrev, -half(yPrev)), V(0.2, y, half(y)), 0.22, 0.12), C.timber); // X-brace, both faces
      m.add(beam(V(-0.2, yPrev, half(yPrev)), V(-0.2, y, -half(y)), 0.22, 0.12), C.timber);
    }
    yPrev = y;
  }
  m.add(box(0.6, 0.5, half(bottom) * 2 + 1.0, 0, bottom + 0.25, 0), C.stone); // sill on a stone footing
  return m;
}

/** A trestle along x from x0 to x1 with the ground function g(x) (world y), rail top at `rail`; bents every `spacing`. */
export function trestle(x0: number, x1: number, rail: number, ground: (x: number) => number, lod = 0, spacing = 5, skip?: [number, number]) {
  const m = new Model('trestle');
  const cap = rail - 1.3;
  const xs: number[] = [];
  for (let x = x0; x <= x1 + 0.01; x += spacing) xs.push(x);
  for (const x of xs) {
    if (skip && x > skip[0] && x < skip[1]) continue;
    const h = cap - ground(x) + 1.0; // footing 1 m into the ground
    if (h < 0.8) continue;
    m.addAll(trestleBent(h, lod), mat4(x, cap, 0));
  }
  // stringers (4), ties as a slab (tie cell), guard timbers and rails
  const L = x1 - x0, cx = (x0 + x1) / 2;
  for (const z of [-0.9, -0.3, 0.3, 0.9]) m.add(box(L, 0.55, 0.28, cx, cap + 0.28, z), C.timber);
  m.add(box(L, 0.18, 2.6, cx, cap + 0.64, 0), C.boardDark);
  for (const z of [-1.25, 1.25]) m.add(box(L, 0.22, 0.2, cx, cap + 0.84, z), C.timber);
  for (const z of [-0.46, 0.46]) m.add(box(L, 0.14, 0.07, cx, rail - 0.07, z), C.iron);
  // longitudinal struts between bents at the upper sashes (only the top two storeys on LOD 1)
  if (lod === 0) for (const z of [-1.4, 1.4]) for (const dy of [8, 16, 24, 32, 40, 48, 56, 64]) {
    const y = cap - dy;
    const segs: number[] = xs.filter((x) => cap - ground(x) > dy + 0.5 && !(skip && x > skip[0] && x < skip[1]));
    for (let i = 0; i + 1 < segs.length; i++) if (segs[i + 1] - segs[i] < spacing + 0.1) m.add(beam(V(segs[i], y, z * (1 + dy / 30)), V(segs[i + 1], y, z * (1 + dy / 30)), 0.2), C.timber);
  }
  return m;
}

/** A Howe truss: two planes at z = ±halfW, length L along x, height H; timber chords and diagonals, iron rods. */
export function howeTruss(L: number, H: number, halfW: number, panels: number, lod = 0, through = true) {
  const m = new Model('Howe truss');
  const p = L / panels;
  for (const s of [-1, 1]) {
    const z = s * halfW;
    m.add(box(L + 0.6, 0.55, 0.45, 0, 0.3, z), C.timber);       // bottom chord
    m.add(box(L - 2 * p + 0.4, 0.55, 0.45, 0, H, z), C.timber); // top chord
    m.add(beam(V(-L / 2, 0.3, z), V(-L / 2 + p, H, z), 0.5, 0.45), C.timber); // end posts (inclined)
    m.add(beam(V(L / 2, 0.3, z), V(L / 2 - p, H, z), 0.5, 0.45), C.timber);
    for (let k = 1; k < panels; k++) {
      const x = -L / 2 + k * p;
      if (k < panels - 1 && k > 0) {
        // Howe: timber diagonals in compression slope toward mid-span from the top; X-braced panels
        if (k >= 1 && k <= panels - 2) {
          m.add(beam(V(x, 0.55, z), V(x + p, H - 0.25, z), 0.3, 0.3), C.timber);
          if (lod === 0) m.add(beam(V(x + p, 0.55, z), V(x, H - 0.25, z), 0.22, 0.22), C.timber);
        }
      }
      m.add(rod(V(x - 0.18, 0, z), V(x - 0.18, H + 0.3, z), 0.045, 4), C.iron); // paired vertical rods
      if (lod === 0) m.add(rod(V(x + 0.18, 0, z), V(x + 0.18, H + 0.3, z), 0.045, 4), C.iron);
    }
  }
  if (through) {
    // portal struts with knee braces at each end, top lateral X-bracing between the top chords
    for (const e of [-1, 1]) {
      const x = e * (L / 2 - p);
      m.add(box(0.4, 0.5, halfW * 2, x, H, 0), C.timber);
      m.add(box(0.3, 0.4, halfW * 2, x, H - 1.6, 0), C.timber); // the portal strut, 6.5 m+ clear in the game
      for (const s of [-1, 1]) m.add(beam(V(x, H - 3.2, s * halfW), V(x, H - 1.6, s * (halfW - 1.6)), 0.25), C.timber);
    }
    for (let k = 1; k < panels - 1; k++) {
      const x = -L / 2 + k * p;
      m.add(box(0.25, 0.3, halfW * 2, x, H, 0), C.timber);
      if (lod === 0 && k < panels - 2) { m.add(rod(V(x, H + 0.1, -halfW), V(x + p, H + 0.1, halfW), 0.05, 4), C.iron); m.add(rod(V(x, H + 0.1, halfW), V(x + p, H + 0.1, -halfW), 0.05, 4), C.iron); }
    }
  }
  return m;
}

/** A narrow-gauge 4-4-0 (3 ft gauge), facing +x; rail top y = 0. About 9.6 m long over the pilot. */
export function loco(lod = 0) {
  const m = new Model('Locomotive');
  const seg = lod === 0 ? 16 : 10;
  // frame, running boards
  m.add(box(7.4, 0.45, 1.0, 1.5, 0.85, 0), C.black);
  for (const s of [-1, 1]) m.add(box(5.2, 0.06, 0.45, 2.1, 1.42, s * 1.0), C.black);
  // driving wheels (1.12 m) and pilot wheels (0.66 m), red (counterweights in production); side rod
  for (const x of [-0.9, 0.9]) for (const s of [-1, 1]) {
    if (lod === 0) for (const g of wheel(0.56, 0.12, 10, 20, 0.07)) m.add(g.translate(x, 0.56, s * 0.62), C.red);
    else m.add(discWheel(0.56, 0.12, 12).translate(x, 0.56, s * 0.62), C.red);
  }
  for (const x of [3.5, 4.4]) for (const s of [-1, 1]) m.add(discWheel(0.33, 0.1, 10).translate(x, 0.33, s * 0.55), C.red);
  for (const s of [-1, 1]) m.add(box(2.0, 0.12, 0.06, 0, 0.56, s * 0.72), C.iron);
  // boiler (bottle green, brass bands), smokebox (black) and its door
  m.add(cyl(0.64, 0.64, 4.6, seg).rotateZ(Math.PI / 2).translate(1.7, 1.95, 0), C.bottle);
  if (lod === 0) for (const x of [0.2, 1.4, 2.6, 3.6]) m.add(cyl(0.655, 0.655, 0.08, seg, 0, 0, 0, true).rotateZ(Math.PI / 2).translate(x, 1.95, 0), C.brass);
  m.add(cyl(0.68, 0.68, 1.1, seg).rotateZ(Math.PI / 2).translate(4.55, 1.95, 0), C.black);
  m.add(cyl(0.5, 0.5, 0.06, seg).rotateZ(Math.PI / 2).translate(5.12, 1.95, 0), C.iron);
  // balloon stack, sand dome, steam dome (brass), bell, whistle
  m.add(lathe([[0.2, 0], [0.22, 0.55], [0.45, 0.95], [0.66, 1.3], [0.64, 1.55], [0.5, 1.62], [0.01, 1.66]], seg).translate(4.55, 2.55, 0), C.black);
  m.add(lathe([[0.36, 0], [0.34, 0.35], [0.24, 0.55], [0.01, 0.6]], seg).translate(3.3, 2.5, 0), C.brass);
  m.add(lathe([[0.42, 0], [0.4, 0.45], [0.3, 0.68], [0.01, 0.74]], seg).translate(1.9, 2.5, 0), C.brass);
  m.add(lathe([[0.01, 0.5], [0.12, 0.45], [0.2, 0.15], [0.24, 0]], 10).translate(2.6, 2.62, 0), C.brass);
  m.add(box(0.06, 0.4, 0.5, 2.6, 2.95, 0), C.iron);
  // the big box headlamp on the smokebox and its lens (emissive cell)
  m.add(box(0.75, 0.85, 0.7, 4.75, 3.0, 0), C.black);
  m.add(box(0.06, 0.5, 0.5, 5.14, 3.0, 0), C.glassLit);
  m.add(lathe([[0.34, 0], [0.3, 0.12], [0.01, 0.14]], 8).translate(4.75, 3.42, 0), C.black);
  // cylinders and steam chests
  for (const s of [-1, 1]) { m.add(cyl(0.26, 0.26, 1.1, 10).rotateZ(Math.PI / 2).translate(3.9, 1.05, s * 0.95), C.black); m.add(box(1.0, 0.4, 0.4, 3.9, 1.45, s * 0.92), C.black); }
  // pilot (cowcatcher): a wedge with slats (cell)
  m.add(extrude([[0, 0], [1.25, 0], [0, 0.95]], 1.9).rotateY(0).translate(5.2, 0.12, 0), C.red);
  m.add(box(0.3, 0.3, 2.0, 5.2, 1.15, 0), C.red);
  // cab: oxblood, with windows, arched roof
  m.add(box(2.5, 2.3, 2.3, -1.6, 2.45, 0), C.oxblood);
  for (const s of [-1, 1]) { m.add(box(0.7, 0.75, 0.04, -1.1, 2.85, s * 1.16), C.glass); m.add(box(0.7, 0.75, 0.04, -2.1, 2.85, s * 1.16), C.glass); }
  m.add(box(0.04, 0.7, 0.55, -0.34, 2.85, -0.5), C.glass); m.add(box(0.04, 0.7, 0.55, -0.34, 2.85, 0.5), C.glass);
  m.add(box(2.9, 0.1, 2.8, -1.6, 3.63, 0), C.black);
  m.add(box(2.9, 0.12, 1.7, -1.6, 3.72, 0), C.black);
  m.add(box(2.4, 0.1, 0.12, -1.6, 3.6, 1.18), C.brass);
  return m;
}

export function tender(lod = 0) {
  const m = new Model('Tender');
  m.add(box(5.2, 1.6, 2.3, 0, 1.95, 0), C.bottle);
  m.add(box(5.25, 0.12, 2.35, 0, 2.7, 0), C.gold); // lining band
  m.add(box(3.8, 0.5, 1.9, 0.5, 2.9, 0), C.boardDark); // wood load
  m.add(box(5.4, 0.35, 1.1, 0, 1.0, 0), C.black);
  for (const x of [-1.6, 1.6]) { m.add(box(1.6, 0.35, 1.6, x, 0.65, 0), C.black); for (const dx of [-0.5, 0.5]) for (const s of [-1, 1]) m.add(discWheel(0.38, 0.1, lod === 0 ? 12 : 8).translate(x + dx, 0.38, s * 0.55), C.red); }
  return m;
}

export function coach(lod = 0, caboose = false) {
  const m = new Model(caboose ? 'Caboose' : 'Coach');
  const L = caboose ? 8 : 13.5, col = caboose ? C.mustard : C.bottle;
  m.add(box(L, 2.35, 2.55, 0, 2.35, 0), col);
  m.add(box(L + 0.05, 0.5, 2.6, 0, 2.5, 0), caboose ? C.red : C.cream); // window band
  const n = caboose ? 3 : 9;
  for (let k = 0; k < n; k++) { const x = -L / 2 + 1.0 + ((L - 2) * (k + 0.5)) / n; for (const s of [-1, 1]) m.add(box(0.6, 0.7, 0.04, x, 2.55, s * 1.29), C.glass); }
  // clerestory roof: a low curved lower roof and the raised centre with small windows
  m.add(cyl(1.45, 1.45, L + 0.8, lod === 0 ? 12 : 8, 0, 0, 0, false).rotateZ(Math.PI / 2).scale(1, 0.16, 1).translate(0, 3.55, 0), C.black); // a shallow arched roof along the car
  if (!caboose) { m.add(box(L - 1, 0.42, 1.1, 0, 3.95, 0), C.black); if (lod === 0) for (let k = 0; k < 8; k++) for (const s of [-1, 1]) m.add(box(0.5, 0.2, 0.03, -L / 2 + 1.2 + k * ((L - 2.4) / 7), 3.95, s * 0.56), C.glass); }
  else { m.add(box(2.4, 1.1, 1.9, 0, 4.25, 0), col); for (const s of [-1, 1]) m.add(box(1.6, 0.45, 0.04, 0, 4.35, s * 0.96), C.glass); m.add(box(2.7, 0.1, 2.1, 0, 4.85, 0), C.black); m.add(cyl(0.08, 0.08, 0.9, 6, 1.8, 4.1, 0.6), C.iron); }
  // end platforms with railings and steps
  for (const e of [-1, 1]) {
    m.add(box(1.0, 0.15, 2.4, e * (L / 2 + 0.5), 1.15, 0), C.boardDark);
    if (lod === 0) { m.add(box(0.06, 0.06, 2.3, e * (L / 2 + 0.95), 2.15, 0), C.brass); for (const s of [-1, 1]) m.add(box(0.06, 1.0, 0.06, e * (L / 2 + 0.95), 1.65, s * 1.12), C.brass); }
  }
  m.add(box(L, 0.3, 1.2, 0, 1.05, 0), C.black);
  for (const x of [-L / 2 + 2.2, L / 2 - 2.2]) { m.add(box(2.2, 0.35, 1.6, x, 0.65, 0), C.black); for (const dx of [-0.6, 0.6]) for (const s of [-1, 1]) m.add(discWheel(0.38, 0.1, lod === 0 ? 12 : 8).translate(x + dx, 0.38, s * 0.55), C.iron); }
  return m;
}

// ---------------------------------------------------------------- 7. Plants, animals, props
/** A saguaro: ribbed trunk with a rounded crown; arms [height on trunk, bearing, reach out, rise] leave the trunk
 *  horizontally, turn up through a broad elbow and climb, each with its own rounded crown. */
export function saguaro(H: number, arms: [number, number, number, number][], lod = 0, r = 0.36) {
  const m = new Model('Saguaro');
  const around = lod === 0 ? 24 : lod === 1 ? 12 : 6, ribs = lod === 0 ? 12 : 6;
  const ribbed = (h: number, rr: number) => {
    const pts: [number, number][] = [];
    const n = lod === 0 ? 8 : 4;
    for (let k = 0; k <= n; k++) { const t = k / n; pts.push([rr * (1 - 0.05 * t), t * (h - rr)]); }
    const cap = lod === 0 ? 5 : 3;                       // a rounded crown, not a point
    for (let k = 1; k <= cap; k++) { const a = (k / cap) * (Math.PI / 2); pts.push([rr * 0.95 * Math.cos(a), h - rr + rr * 0.9 * Math.sin(a)]); }
    const g = lathe(pts, around);
    if (lod < 2) { const p = g.getAttribute('position'); for (let q = 0; q < p.count; q++) { const x = p.getX(q), z = p.getZ(q); const a = Math.atan2(z, x); const k = 1 + 0.09 * Math.cos(a * ribs); p.setX(q, x * k); p.setZ(q, z * k); } g.computeVertexNormals(); }
    return g;
  };
  m.add(ribbed(H, r), C.saguaro);
  for (const [y, ang, out, rise] of arms) {
    const ar = r * 0.74, Re = Math.max(0.55, ar * 1.7);
    const dir = V(Math.cos(ang), 0, Math.sin(ang));
    const q = new THREE.Matrix4().makeRotationY(-ang);
    const stub = Math.max(0.05, out - Re);
    const hz = cyl(ar, ar, stub, lod === 0 ? 12 : 6, 0, 0, 0, true).rotateZ(-Math.PI / 2).translate(stub / 2, 0, 0);
    m.add(hz.applyMatrix4(q).translate(0, y, 0), C.saguaro);
    const tor = new THREE.TorusGeometry(Re, ar, lod === 0 ? 12 : 6, lod === 0 ? 6 : 3, Math.PI / 2);
    tor.rotateZ(-Math.PI / 2).translate(stub, Re, 0);   // from (stub, 0) heading +x to (stub + Re, Re) heading up
    m.add(tor.applyMatrix4(q).translate(0, y, 0), C.saguaroDark);
    m.add(ribbed(rise, ar).translate(dir.x * out, y + Re, dir.z * out), C.saguaro);
  }
  return m;
}

export function tumbleweed(lod = 0) {
  const m = new Model('Tumbleweed');
  m.add(new THREE.IcosahedronGeometry(0.75, lod === 0 ? 1 : 0), C.tumble);
  m.add(new THREE.IcosahedronGeometry(0.55, lod === 0 ? 1 : 0).rotateY(0.6), C.tumble);
  return m;
}

export function windmill(lod = 0) {
  const m = new Model('Windmill');
  const H = 10.6;
  const P = (sx: number, sz: number, y: number) => { const s = 2.2 - (1.75 * y) / H; return V(sx * s, y, sz * s); };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.add(beam(P(sx, sz, 0), P(sx, sz, H), 0.2), C.timberOld);
  for (const y of [0.4, 3.8, 7.2, 10.4]) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as const) m.add(beam(P(a[0], a[1], y), P(b[0], b[1], y), 0.12), C.timberOld);
  m.add(box(1.4, 0.12, 1.4, 0, H + 0.1, 0), C.board);
  // the head, the wheel (3.6 m, 18 blades: a separate spinning part in the game), the tail vane
  m.add(box(1.1, 0.5, 0.5, 0.1, H + 0.7, 0), C.iron);
  const wheelM = new Model('wheel');
  const nb = lod === 0 ? 18 : 9;
  for (let k = 0; k < nb; k++) { const a = (k / nb) * Math.PI * 2; const g = new THREE.BoxGeometry(0.03, 1.25, 0.32); g.rotateY(0.45).translate(0, 1.15, 0).rotateX(a); wheelM.add(g, C.boardGrey); }
  wheelM.add(new THREE.TorusGeometry(1.75, 0.04, 3, 18).rotateY(Math.PI / 2), C.iron);
  wheelM.add(new THREE.TorusGeometry(0.6, 0.04, 3, 12).rotateY(Math.PI / 2), C.iron);
  m.addAll(wheelM, mat4(0.8, H + 0.75, 0));
  m.add(beam(V(-0.3, H + 0.75, 0), V(-2.6, H + 0.9, 0), 0.08), C.iron);
  m.add(box(1.6, 1.0, 0.04, -2.9, H + 1.0, 0), C.boardGrey);
  m.add(rod(V(0.1, H, 0), V(0.1, 0, 0), 0.03, 4), C.iron); // pump rod
  // the stock tank: round, 6 m across, 1 m high, beside the tower
  m.add(cyl(3, 3, 1, lod === 0 ? 24 : 12, 4.5, 0.5, 0, true), C.iron);
  m.add(cyl(2.95, 2.95, 0.05, lod === 0 ? 24 : 12, 4.5, 0.85, 0), C.water);
  return m;
}

export function wagon(lod = 0) {
  const m = new Model('Covered wagon');
  m.add(box(3.6, 0.7, 1.3, 0, 1.25, 0), C.board);
  // bonnet: hoops and canvas (half cylinder, flared at the ends)
  const bonnet = new THREE.CylinderGeometry(0.95, 0.95, 3.9, lod === 0 ? 12 : 8, 1, true, -Math.PI / 2, Math.PI);
  bonnet.rotateX(-Math.PI / 2).rotateY(Math.PI / 2); // the half shell arches up over the bed
  const p = bonnet.getAttribute('position');
  for (let q = 0; q < p.count; q++) { const x = p.getX(q); const k = 1 + 0.12 * Math.pow(Math.abs(x) / 1.95, 3); p.setY(q, p.getY(q) * k); p.setZ(q, p.getZ(q) * k); }
  bonnet.computeVertexNormals();
  m.add(bonnet.translate(0, 1.6, 0), C.canvas);
  for (const [x, r] of [[-1.2, 0.75], [1.2, 0.55]] as const) for (const s of [-1, 1]) {
    if (lod === 0) for (const g of wheel(r, 0.08, 12, 16, 0.06)) m.add(g.translate(x, r, s * 0.82), C.boardDark);
    else m.add(discWheel(r, 0.08, 10).translate(x, r, s * 0.82), C.boardDark);
  }
  m.add(beam(V(1.8, 0.8, 0), V(4.4, 0.55, 0), 0.08), C.boardDark); // tongue
  return m;
}

export function horse(lod = 0, col = C.horseBay) {
  const m = new Model('Horse');
  // a stylised standing horse 2.4 m long, withers 1.55 m: barrel, chest, neck, head, legs, tail
  m.add(new THREE.CapsuleGeometry(0.36, 1.15, 4, 8).rotateZ(Math.PI / 2).translate(0, 1.22, 0), col);
  m.add(beam(V(0.7, 1.35, 0), V(1.08, 1.98, 0), 0.32, 0.26), col);
  m.add(beam(V(1.02, 2.0, 0), V(1.42, 1.62, 0), 0.24, 0.2), col);
  for (const [x, s] of [[0.62, -1], [0.62, 1], [-0.62, -1], [-0.62, 1]] as const) m.add(beam(V(x, 1.02, s * 0.17), V(x + 0.02, 0, s * 0.16), 0.12), col);
  m.add(beam(V(-0.86, 1.32, 0), V(-1.02, 0.6, 0), 0.1, 0.06), C.black);
  if (lod === 0) m.add(box(0.55, 0.12, 0.62, 0.05, 1.6, 0), C.boardDark); // saddle blanket
  return m;
}

export function steer(lod = 0) {
  const m = new Model('Longhorn');
  m.add(new THREE.CapsuleGeometry(0.42, 1.1, 4, 8).rotateZ(Math.PI / 2).translate(0, 1.05, 0), C.hide);
  m.add(beam(V(0.75, 1.15, 0), V(1.1, 0.95, 0), 0.3, 0.26), C.hide);
  m.add(beam(V(1.0, 1.08, -0.05), V(1.05, 1.32, -0.9), 0.05), C.horn); m.add(beam(V(1.0, 1.08, 0.05), V(1.05, 1.32, 0.9), 0.05), C.horn);
  for (const [x, s] of [[0.55, -1], [0.55, 1], [-0.55, -1], [-0.55, 1]] as const) m.add(beam(V(x, 0.85, s * 0.2), V(x, 0, s * 0.2), 0.12), C.hide);
  return m;
}

export function cross(lod = 0) {
  const m = new Model('Cross');
  m.add(box(0.1, 1.3, 0.06, 0, 0.65, 0), C.boardGrey);
  m.add(box(0.1, 0.08, 0.6, 0, 1.0, 0), C.boardGrey);
  return m;
}

export function barrel() { const m = new Model('Barrel'); m.add(lathe([[0.27, 0], [0.32, 0.45], [0.27, 0.9]], 8), C.board); return m; }
export function crate() { const m = new Model('Crate'); m.add(box(0.8, 0.7, 0.8, 0, 0.35, 0), C.board); return m; }

/** A telegraph pole with crossarm and glass insulators. */
export function telegraphPole(lod = 0) {
  const m = new Model('Telegraph pole');
  m.add(cyl(0.11, 0.15, 7.5, lod === 0 ? 6 : 4, 0, 3.75, 0, true), C.timberOld);
  m.add(box(0.1, 0.12, 1.6, 0, 7.0, 0), C.timberOld);
  if (lod === 0) for (const z of [-0.65, -0.25, 0.25, 0.65]) m.add(box(0.08, 0.14, 0.08, 0, 7.13, z), C.teal);
  return m;
}

export function depot(lod = 0) {
  const m = new Model('Depot');
  // board-and-batten station 30 m long along x, 8 m deep, platform canopy on brackets, bay window, semaphore
  const L = 30, D = 8, H = 4.4;
  m.add(box(L, H, D, 0, H / 2, 0, 0, true), C.cream);
  for (const g of roofSheets(D, 2.2, L, 0.15, 0, H, 0, 0.3)) m.add(g.rotateY(Math.PI / 2).rotateY(Math.PI / 2), C.oxblood);
  // deep canopy on the track side (+z) on brackets
  const cg = new THREE.BoxGeometry(L + 2, 0.15, 4.6); cg.rotateX(0.14).translate(0, H + 0.1, D / 2 + 2.2); m.add(cg, C.oxblood);
  if (lod === 0) for (let k = 0; k <= 8; k++) m.add(beam(V(-L / 2 + k * (L / 8), H - 1.4, D / 2), V(-L / 2 + k * (L / 8), H + 0.1, D / 2 + 1.6), 0.14), C.oxblood);
  // bay window (the operator's) on the track side with the semaphore mast above
  m.add(box(3, 3.2, 1.2, 2, 1.9, D / 2 + 0.6), C.cream);
  m.add(box(2.6, 1.5, 0.04, 2, 2.2, D / 2 + 1.22), C.glass);
  m.add(box(0.2, 9, 0.2, 2, 4.5, D / 2 + 1.0), C.white);
  m.add(box(0.05, 0.25, 1.6, 2.0, 8.0, D / 2 + 1.8), C.red);
  for (let k = 0; k < 7; k++) m.add(box(1.2, 2.0, 0.04, -L / 2 + 2.5 + k * 4, 2.0, D / 2 + 0.02), C.glass);
  // platform 0.9 m high, 4.6 m deep: its edge 1.55 m from the track's centre line
  m.add(box(100, 0.9, 4.6, 0, 0.45, D / 2 + 2.3), C.boardGrey);
  return m;
}

export function waterStop(lod = 0) {
  const m = new Model('Water stop');
  // tank 8 m across, 5 m high, on a 6 m timber tower; spout over the track
  const R = 4, base = 6;
  m.add(cyl(R, R, 5, lod === 0 ? 20 : 12, 0, base + 2.5, 0), C.boardDark);
  if (lod === 0) for (let k = 0; k < 4; k++) m.add(cyl(R + 0.05, R + 0.05, 0.12, 20, 0, base + 0.6 + k * 1.3, 0, true), C.iron);
  m.add(lathe([[R + 0.3, 0], [0.2, 1.3], [0.01, 1.4]], lod === 0 ? 20 : 12).translate(0, base + 5, 0), C.shingle);
  for (const x of [-3.5, -1.2, 1.2, 3.5]) for (const z of [-3.5, -1.2, 1.2, 3.5]) if (Math.abs(x) > 2 || Math.abs(z) > 2) m.add(box(0.35, base, 0.35, x, base / 2, z), C.timber);
  m.add(box(8.6, 0.4, 8.6, 0, base - 0.2, 0), C.timber);
  m.add(rod(V(0, base + 0.3, -R + 0.4), V(0, 7.4, -8), 0.3, 8), C.iron); // stowed raised, clear of the train
  return m;
}

export function bootHillBits(lod = 0) {
  const m = new Model('Boot Hill');
  // a dead tree: trunk and three crooked limbs
  m.add(beam(V(0, 0, 0), V(0.4, 3.2, 0.2), 0.32), C.boardGrey);
  for (const [a, b] of [[[0.4, 3.2, 0.2], [1.8, 4.6, 0.8]], [[0.3, 2.6, 0.1], [-1.4, 3.9, -0.5]], [[0.4, 3.2, 0.2], [0.2, 5.0, -0.7]], [[1.8, 4.6, 0.8], [2.6, 4.9, 0.4]]] as const) m.add(beam(V(...a), V(...b), 0.14), C.boardGrey);
  return m;
}
