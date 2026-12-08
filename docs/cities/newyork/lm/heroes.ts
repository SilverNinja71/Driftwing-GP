// New York landmarks scratch: the hero and landmark recipes, built from primitives exactly as
// LANDMARKS.md describes them (dimensions in metres). Local frames are noted per builder.
import { Kit, THREE, V, sbox, tubeBox, cyl, cone, sphere, lathe, prism, slab, grid, loft, fan, tube, quad, pointedArch } from './geo';
import { GRANITE, graniteDeckY, EL } from '../scripts/nycLand';

type Lod = 0 | 1 | 2;
const V2 = (x: number, y: number) => new THREE.Vector2(x, y);

// =====================================================================================================
// THE GRANITE BRIDGE
// =====================================================================================================
/** Proposed arch: equilateral pointed arch, 26 m clear, apex 62 (LAYOUT keeps both); spring 39.5 (was 48). */
export const ARCH = { clear: 26, apex: 62, spring: 39.5, r: 26, sill: 23.5 };
export const TOWER = { base: 6, shaftTop: 74, halfX: 9, halfZ: 20, topHalfX: 8, topHalfZ: 18.7, jamb: 13.4 };

/** One tower. Local frame: origin on the water at the tower's centre, x along the bridge (the road
 *  runs through the arch along x), z across, y up (absolute, water = 0). */
export function graniteTower(lod: Lod): Kit {
  const k = new Kit('granite-tower');
  const segs = [10, 5, 3][lod];
  const T = TOWER, A = ARCH;
  // 1. the pier and its cutwaters (pointed up- and downstream), wet dark below 4 m
  k.add(prism([[-11, -20.5], [0, -28], [11, -20.5], [11, 20.5], [0, 28], [-11, 20.5]], -3, 7), 'graniteDark');
  k.add(prism([[-10, -20], [0, -26.5], [10, -20], [10, 20], [0, 26.5], [-10, 20]], 4, 2), 'granite');
  // 2. the shaft: the face shape (z across, y up) with the arch opening, extruded through the tower
  const face = new THREE.Shape([V2(-T.halfZ, T.base), V2(T.halfZ, T.base), V2(T.halfZ, T.shaftTop), V2(-T.halfZ, T.shaftTop)]);
  const archPts = pointedArch(A.clear, A.spring, A.r, segs);
  const hole = new THREE.Path([V2(-A.clear / 2, A.sill), V2(A.clear / 2, A.sill), ...archPts.slice().reverse().map(([x, y]) => V2(x, y))]);
  face.holes.push(hole);
  const shaft = new Kit('shaft');
  shaft.add(slab(face, 2 * T.halfX, 1).rotateY(Math.PI / 2), 'granite');
  // 3. on both river faces: the archivolt (a moulded band round the opening), corner buttresses,
  //    the blind lancets on the legs and the medallion over the apex
  for (const sx of [-1, 1]) {
    const band = new THREE.Shape();
    const outer = pointedArch(A.clear + 2.8, A.spring, A.r + 1.4, segs);
    band.moveTo(-A.clear / 2 - 1.4, A.sill);
    for (const [x, y] of outer) band.lineTo(x, y);
    band.lineTo(A.clear / 2 + 1.4, A.sill);
    band.lineTo(A.clear / 2, A.sill);
    for (const [x, y] of archPts.slice().reverse()) band.lineTo(x, y);
    band.lineTo(-A.clear / 2, A.sill);
    shaft.add(slab(band, 0.7, 1).rotateY(Math.PI / 2).translate(sx * (T.halfX + 0.3), 0, 0), 'granitePale');
    for (const sz of [-1, 1]) {
      // corner buttress: 2.2 m wide, proud 0.8 of the face and 0.4 of the side
      shaft.add(sbox(2 * T.halfX + 1.6, T.shaftTop - T.base - 2, 2.2, 0, T.base, sz * (T.halfZ - 0.7)), 'granite');
      if (lod === 0) {
        // a blind lancet on each leg: 3.2 m wide, 28 -> 52 m plus its pointed head
        const lan = new THREE.Shape();
        const head = pointedArch(3.2, 52, 3.2, 3);
        lan.moveTo(-1.6, 28);
        for (const [x, y] of head) lan.lineTo(x, y);
        lan.lineTo(1.6, 28);
        shaft.add(slab(lan, 0.4, 1).rotateY(Math.PI / 2).translate(sx * (T.halfX + 0.1), 0, sz * 16.6), 'graniteDark');
      }
    }
    if (lod === 0) shaft.add(cyl(1.9, 1.9, 0.5, 16, 0, 0, 0).rotateZ(Math.PI / 2).translate(sx * (T.halfX + 0.2), 68, 0), 'granitePale');
    // the string course at the spring line, across both legs (not across the opening)
    for (const sz of [-1, 1]) shaft.add(sbox(2 * T.halfX + 1.0, 0.8, T.halfZ - A.clear / 2 - 1.4, 0, A.spring, sz * (A.clear / 2 + 1.4 + (T.halfZ - A.clear / 2 - 1.4) / 2)), 'granitePale');
  }
  // the batter: the legs' outer faces lean in 1.3 m and the river faces 1 m by the top of the shaft;
  // the opening's jambs stay plumb, so the clear width stays 26 m
  shaft.warp((x, y, z) => {
    const t = Math.min(1, Math.max(0, (y - T.base) / (T.shaftTop - T.base)));
    const ax = x * (1 - (1 - T.topHalfX / T.halfX) * t);
    const az = Math.abs(z) > T.jamb + 0.01 ? Math.sign(z) * (T.jamb + (Math.abs(z) - T.jamb) * (1 - (1 - (T.topHalfZ - T.jamb) / (T.halfZ - T.jamb)) * t)) : z;
    return [ax, y, az];
  });
  k.take(shaft);
  // 4. the crown: corbel table, cornice, attic with its cap, two saddle houses, four lanterns
  const hx = T.topHalfX, hz = T.topHalfZ;
  k.add(sbox(2 * hx + 1.0, 1.5, 2 * hz + 1.0, 0, 74, 0), 'granitePale');
  k.add(sbox(2 * hx + 2.6, 2.0, 2 * hz + 2.6, 0, 75.5, 0), 'granite');
  k.add(sbox(2 * hx - 1.2, 7, 2 * hz - 1.2, 0, 77.5, 0), 'granite');
  k.add(sbox(2 * hx - 0.4, 1, 2 * hz - 0.4, 0, 84.5, 0), 'granitePale');
  // the attic's blind arcade: five small lancets on each river face
  if (lod === 0) for (const sx of [-1, 1]) for (const zz of [-12, -6, 0, 6, 12]) {
    const lan = new THREE.Shape();
    lan.moveTo(-1.2, 78.6);
    for (const [x, y] of pointedArch(2.4, 81.6, 2.4, 3)) lan.lineTo(x, y);
    lan.lineTo(1.2, 78.6);
    k.add(slab(lan, 0.3, 1).rotateY(Math.PI / 2).translate(sx * (hx - 0.6 + 0.05), 0, zz), 'graniteDark');
  }
  for (const sz of [-1, 1]) {
    k.add(sbox(12, 3, 3.4, 0, 85.5, sz * GRANITE.cablePlanes[1]), 'granite');
    if (lod < 2) k.add(cyl(1.7, 1.7, 12, lod === 0 ? 10 : 4, 0, 0, 0, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(6, 88.5, sz * 11), 'copperDark');
    k.add(sphere(0.45, 6, 4, 0, 90.4, sz * 11), 'aviation', 'E');
    for (const sx of [-1, 1]) {
      const px = sx * (hx - 0.9), pz = sz * (hz - 0.9);
      if (lod === 0) {
        k.add(cyl(0.16, 0.22, 2.6, 6, px, 85.5, pz), 'ironBlack', 'M');
        k.add(sbox(0.9, 1.2, 0.9, px, 88.1, pz), 'lantern', 'E');
        k.add(cone(0.75, 0.6, 4, px, 89.3, pz), 'ironBlack', 'M');
      } else if (lod === 1) k.add(sbox(0.9, 3.8, 0.9, px, 85.5, pz), 'lantern', 'E');
    }
  }
  return k;
}

/** An anchorage. Local frame: origin on the ground at its centre (x along the bridge); `deck` is the
 *  road's height over it relative to the ground, `top` the masonry's (2 m above the road). */
export function anchorage(top: number, deck: number, lod: Lod, shoreSide: 1 | -1): Kit {
  const k = new Kit('anchorage');
  k.add(sbox(46, 4, 46, 0, -1, 0), 'graniteDark');
  // the two side masses either side of the roadway, battered 1 m
  for (const sz of [-1, 1]) {
    const m = new Kit('mass').add(sbox(44, top - 3 - 2.5, 12.5, 0, 3, sz * 15.75), 'granite');
    m.warp((x, y, z) => { const t = Math.min(1, Math.max(0, (y - 3) / (top - 5.5))); return [x * (1 - 0.023 * t), y, Math.abs(z) > 15 ? z - Math.sign(z) * t * 1.0 : z]; });
    k.take(m);
    k.add(sbox(44, 1.0, 13.6, 0, top - 2.5, sz * 15.4), 'granitePale'); // cornice band
    k.add(sbox(43, 1.5, 12.4, 0, top - 1.5, sz * 15.6), 'granite'); // coping
    k.add(sbox(5, 1.4, 2.2, -shoreSide * 6, top, sz * 11), 'ironBlack', 'M'); // cable shoe
    // a blind round arch on each side face: 18 m wide, its crown 17 m up
    if (lod === 0) {
      const s = new THREE.Shape();
      s.moveTo(-9, 3);
      for (let a = 0; a <= 12; a++) s.lineTo(-9 * Math.cos((a / 12) * Math.PI), 8 + 9 * Math.sin((a / 12) * Math.PI));
      s.lineTo(9, 3);
      k.add(slab(s, 0.6).translate(0, 0, sz * 22.3), 'graniteDark');
    }
  }
  // the core under the road
  k.add(sbox(44, deck - 1.3 - 3, 19, 0, 3, 0), 'granite');
  return k;
}

/** Bridge steel: deck walkways, stiffening trusses, floor beams, the two main cables and the hangers.
 *  World frame (the bridge axis is z = 0). */
export function bridgeSteel(lod: Lod): { kit: Kit; hangers: number; lamps: [number, number, number][]; necklace: number } {
  const k = new Kit('bridge-steel');
  const G = GRANITE;
  const shoeE = 386, shoeW = -286, saddle = G.cableSaddle, low = G.cableLow;
  const cableY = (x: number) => {
    if (Math.abs(x) <= G.towerX[1]) return low + (saddle - low) * (x / G.towerX[1]) ** 2;
    if (x > 0) { const t = (x - 215) / (shoeE - 215); return saddle + (26.5 - saddle) * t - 5 * 4 * t * (1 - t); }
    const t = (-215 - x) / (-215 - shoeW); return saddle + (27 - saddle) * t - 2 * 4 * t * (1 - t);
  };
  const step = 6;
  const xs: number[] = [];
  for (let x = shoeE; x >= shoeW - 0.01; x -= step) xs.push(x);
  let hangers = 0;
  const lamps: [number, number, number][] = [];
  for (const sz of [-1, 1]) {
    const zc = sz * 11;
    // the main cable through its saddles (one tube per span so it kinks over the saddles)
    for (const [a, b] of [[shoeE, 215], [215, -215], [-215, shoeW]] as const) {
      const pts: THREE.Vector3[] = [];
      const n = Math.max(4, Math.round(Math.abs(a - b) / (lod === 0 ? 7 : 18)));
      for (let i = 0; i <= n; i++) { const x = a + (b - a) * (i / n); pts.push(V(x, cableY(x), zc)); }
      k.add(tube(pts, 0.55, lod === 0 ? 8 : 5), 'steelBlack', 'M');
    }
    // hangers every 6 m (none within 5 m of a tower or where the cable meets the deck)
    for (const x of xs) {
      if (Math.abs(Math.abs(x) - 215) < 5) continue;
      const top = cableY(x), bot = graniteDeckY(x) + 0.1;
      if (top - bot < 1.2) continue;
      k.add(tubeBox(0.14, top - bot, 0.14, x, bot, zc), 'steelBlack', 'M');
      hangers++;
    }
    // deck edge: walkway, its outer railing (alpha), the stiffening truss (alpha), per 6 m
    for (let i = 0; i + 1 < xs.length; i++) {
      const x0 = xs[i], x1 = xs[i + 1], y0 = graniteDeckY(x0), y1 = graniteDeckY(x1);
      const zi = sz * 9.3, zo = sz * 12;
      k.add(quad(V(x0, y0 - 0.1, zi), V(x1, y1 - 0.1, zi), V(x1, y1 - 0.1, zo), V(x0, y0 - 0.1, zo)), 'granitePale');
      k.add(quad(V(x0, y0, zo), V(x1, y1, zo), V(x1, y1 + 1.1, zo), V(x0, y0 + 1.1, zo)), 'railing', 'A');
      k.add(quad(V(x0, y0 - 0.2, zo), V(x1, y1 - 0.2, zo), V(x1, y1 - 3.8, zo), V(x0, y0 - 3.8, zo)), 'truss', 'A');
    }
    for (let x = 380; x > shoeW; x -= 30) if (Math.abs(Math.abs(x) - 215) > 12) lamps.push([x, graniteDeckY(x), sz * 10.6]);
  }
  // under the deck: the bottom plate and a floor beam every 6 m (seen from the Quay)
  for (let i = 0; i + 1 < xs.length; i++) {
    const x0 = xs[i], x1 = xs[i + 1], y0 = graniteDeckY(x0) - 3.8, y1 = graniteDeckY(x1) - 3.8;
    k.add(quad(V(x0, y0, -12), V(x1, y1, -12), V(x1, y1, 12), V(x0, y0, 12)), 'steelBlue', 'M');
    if (lod === 0) k.add(sbox(0.5, 1.1, 24, x0, y0 - 1.1, 0), 'steelBlue', 'M');
  }
  return { kit: k, hangers, lamps, necklace: hangers };
}

/** One stone-arch approach bay: 24 m along the road (x), 26 m across (z). Local frame: ground at
 *  y = 0, the deck's underside at `h`. An arch bay for h >= 12 (semicircular arch, 18 m span), a
 *  walled embankment bay below that. */
export function approachBay(h: number, lod: Lod): Kit {
  const k = new Kit('approach-bay');
  if (h < 12) {
    for (const sz of [-1, 1]) k.add(sbox(24, h, 1.2, 0, 0, sz * 12.4), 'granite');
    k.add(sbox(24, 0.8, 27.4, 0, h - 0.8, 0), 'granitePale');
    return k;
  }
  const spring = h - 9 - 2;
  const s = new THREE.Shape();
  s.moveTo(-12, 0); s.lineTo(-9, 0); s.lineTo(-9, spring);
  const n = [10, 6, 4][lod];
  for (let a = 1; a < n; a++) s.lineTo(-9 * Math.cos((a / n) * Math.PI), spring + 9 * Math.sin((a / n) * Math.PI));
  s.lineTo(9, spring); s.lineTo(9, 0); s.lineTo(12, 0); s.lineTo(12, h); s.lineTo(-12, h); s.closePath();
  k.add(slab(s, 26, 1), 'granite');
  k.add(sbox(24, 0.8, 27.4, 0, h - 0.8, 0), 'granitePale'); // string course under the road's own skirt
  if (lod === 0) for (const sz of [-1, 1]) {
    // voussoir ring and the pier pilasters on both faces
    const ring = new THREE.Shape();
    ring.moveTo(-10.4, spring);
    for (let a = 0; a <= n; a++) ring.lineTo(-10.4 * Math.cos((a / n) * Math.PI), spring + 10.4 * Math.sin((a / n) * Math.PI));
    for (let a = n; a >= 0; a--) ring.lineTo(-9 * Math.cos((a / n) * Math.PI), spring + 9 * Math.sin((a / n) * Math.PI));
    k.add(slab(ring, 0.3).translate(0, 0, sz * 13.1), 'granitePale');
    for (const sx of [-1, 1]) k.add(sbox(2.4, h - 0.8, 0.5, sx * 10.8, 0, sz * 13.2), 'granite');
  }
  return k;
}

// =====================================================================================================
// THE AURELIAN BUILDING (Art Deco hero tower, 380 m)
// =====================================================================================================
/** cross plan: a square of half-size a with each corner notched n x n (12 points) */
export const notched = (a: number, n: number): [number, number][] => [
  [a, -(a - n)], [a, a - n], [a - n, a - n], [a - n, a], [-(a - n), a], [-(a - n), a - n], [-a, a - n], [-a, -(a - n)],
  [-(a - n), -(a - n)], [-(a - n), -a], [a - n, -a], [a - n, -(a - n)],
];
const octagon = (r: number, rot = Math.PI / 8): [number, number][] => Array.from({ length: 8 }, (_, i) => [r * Math.cos(rot + (i * Math.PI) / 4), r * Math.sin(rot + (i * Math.PI) / 4)] as [number, number]);

/** Local frame: origin at the foot (ground), y up relative to the ground. */
export function aurelian(lod: Lod): Kit {
  const k = new Kit('aurelian');
  // podium: 70 x 70 x 30 with a cornice and a bronze portal on each face
  k.add(prism(notched(35, 4), 0, 28), 'limestone');
  k.add(prism(notched(35.8, 4.4), 28, 2), 'limestoneWarm');
  if (lod === 0) for (let f = 0; f < 4; f++) k.add(sbox(14, 18, 1.2, 0, 0, 35.4).rotateY((f * Math.PI) / 2), 'bronze', 'M');
  // the shaft: 54 m cross plan, 30 -> 236, deco piers; a central spine on each face rising to 244
  k.add(prism(notched(31.5, 6.5), 30, 36, false), 'bayDeco', 'S'); // the lower stage, 63 m, to 66
  k.add(prism(notched(32.2, 6.8), 66, 2), 'limestoneWarm');
  k.add(prism(notched(27, 6), 68, 168, false), 'bayDeco', 'S');
  for (let f = 0; f < 4; f++) {
    k.add(sbox(12, 176, 1.4, 0, 68, 27.6).rotateY((f * Math.PI) / 2), 'limestoneWarm');
    k.add(cone(4.2, 7, 4, 0, 244, 27.6).rotateY(Math.PI / 4).rotateY((f * Math.PI) / 2), 'copper', 'M');
  }
  // copper parapet band at the top of the shaft, then the two setbacks with copper crowns
  k.add(prism(notched(27.6, 6.2), 232, 4), 'copper', 'M');
  k.add(prism(notched(21, 5), 236, 40, false), 'bayDeco');
  k.add(prism(notched(21.6, 5.2), 272, 4), 'copper', 'M');
  k.add(prism(notched(16, 4), 276, 28, false), 'bayDeco');
  k.add(prism(notched(16.6, 4.2), 300, 4), 'copper', 'M');
  // square to octagon, then the copper skirt
  k.add(prism(octagon(15.5), 304, 12, false), 'limestoneWarm');
  k.add(lathe([[16.5, 0], [13, 4]], 8, 0, 316, 0).rotateY(Math.PI / 8), 'copper', 'M');
  // the Lantern Crown: four stacked octagonal drums of tall amber windows, copper skirts between,
  // copper fins on the drum corners; then the beacon spire
  const drums: [number, number][] = [[12.5, 12], [10, 10.5], [7.8, 9], [5.6, 7.5]];
  let y = 320;
  drums.forEach(([r, h], i) => {
    k.add(prism(octagon(r), y, h, false), 'lantern', 'E');
    if (lod === 0) for (let c = 0; c < 8; c++) {
      const a = Math.PI / 8 + (c * Math.PI) / 4;
      k.add(sbox(0.7, h, 1.4, (r + 0.3) * Math.cos(a), y, (r + 0.3) * Math.sin(a), -a), 'copper', 'M');
    }
    y += h;
    const next = i + 1 < drums.length ? drums[i + 1][0] : 1.6;
    k.add(lathe([[r + 0.9, 0], [next, 2.5]], 8, 0, y, 0).rotateY(Math.PI / 8), 'copper', 'M');
    y += 2.5;
  });
  k.add(lathe([[1.6, 0], [0.9, 6], [0.15, 11]], 8, 0, y, 0), 'gold', 'M');
  k.add(sphere(0.8, 8, 6, 0, y + 11.6, 0), 'lampWhite', 'E');
  return k;
}

// =====================================================================================================
// VELA TOWER (glass hero tower, 420 m)
// =====================================================================================================
const rot = (p: [number, number][], a: number, sx = 1, sz = 1): [number, number][] =>
  p.map(([x, z]) => [(x * Math.cos(a) - z * Math.sin(a)) * sx, (x * Math.sin(a) + z * Math.cos(a)) * sz]);
/** Local frame: origin at the foot. North is -z. */
export function vela(lod: Lod): Kit {
  const k = new Kit('vela');
  // base plan: 60 m square with 12 m chamfers on the NE and SW corners
  const B: [number, number][] = [[30, -18], [30, 30], [-18, 30], [-30, 18], [-30, -30], [18, -30]];
  const M = rot(B, 0.14, 0.86, 0.86);
  const T = rot(B, 0.38, 0.62, 0.62);
  k.add(prism(rot(B, 0, 0.9, 0.9), 0, 24), 'bayLobby', 'G');
  k.add(prism(B, 22, 2), 'aluminium', 'M');
  k.add(loft(B, 24, M, 210), 'bayGlass', 'G');
  k.add(loft(M, 210, T, 366), 'bayGlass', 'G');
  k.add(fan(T.map(([x, z]) => V(x, 366, z))), 'tar');
  // LED seams up the six corners, so the twist reads at night
  for (let i = 0; i < B.length; i++) k.add(tube([V(B[i][0], 24, B[i][1]), V(M[i][0], 210, M[i][1]), V(T[i][0], 366, T[i][1])], 0.35, 3), 'lampWhite', 'E');
  // the sail: a bowed glass fin on the roof's long diagonal (NW-SE), its leech rising from the SE
  // corner to the tip over the NW corner at 414 m (420 m above the street)
  const se = T[1], nw = T[4];
  const ax = nw[0] - se[0], az = nw[1] - se[1], L = Math.hypot(ax, az);
  const px = -az / L, pz = ax / L; // the bow's side (south-west)
  const rowsF: THREE.Vector3[][] = [], rowsB: THREE.Vector3[][] = [];
  const nu = lod === 0 ? 10 : 5, nv = lod === 0 ? 6 : 3;
  for (let j = 0; j <= nv; j++) {
    const v = j / nv;
    const rf: THREE.Vector3[] = [], rb: THREE.Vector3[] = [];
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const top = 48 * Math.pow(u, 1.7);
      const bow = 4.5 * Math.sin(Math.PI * u) * (1 - 0.6 * v);
      const x = se[0] + ax * u + px * bow, z = se[1] + az * u + pz * bow, yy = 366 + top * v;
      rf.push(V(x + px * 0.8, yy, z + pz * 0.8)); rb.push(V(x - px * 0.8, yy, z - pz * 0.8));
    }
    rowsF.push(rf); rowsB.push(rb);
  }
  k.add(grid(rowsF), 'lampWhite', 'E');
  k.add(grid(rowsB), 'lampWhite', 'E');
  // the luff (the vertical NW edge) and the leech as spars
  k.add(tube([V(nw[0], 366, nw[1]), V(nw[0], 414, nw[1])], 0.7, 6), 'aluminium', 'M');
  const leech: THREE.Vector3[] = [];
  for (let i = 0; i <= nu; i++) { const u = i / nu; leech.push(V(se[0] + ax * u + px * 4.5 * Math.sin(Math.PI * u) * 0.4, 366 + 48 * Math.pow(u, 1.7), se[1] + az * u + pz * 4.5 * Math.sin(Math.PI * u) * 0.4)); }
  k.add(tube(leech, 0.6, 6), 'aluminium', 'M');
  k.add(sphere(0.6, 6, 4, nw[0], 414.8, nw[1]), 'aviation', 'E');
  return k;
}

// =====================================================================================================
// THE LUMEN GATE (two screen towers framing the Leap)
// =====================================================================================================
/** Local frame: footprint 28 x 28 centred on the origin, ground at y = 0. The inner face (towards the
 *  Leap's axis) is +z, the face towards the arriving cars (east) is +x. Mirror z for the south tower. */
export function lumenTower(lod: Lod): { kit: Kit; screens: Kit } {
  const k = new Kit('lumen-tower'), sc = new Kit('lumen-screens');
  k.add(sbox(28, 136, 28, 0, 0, 0), 'bayGlass', 'G');
  k.add(sbox(24, 14, 24, 0, 136, 0), 'bayGlass', 'G');
  k.add(sbox(24.6, 0.8, 24.6, 0, 149.2, 0), 'neonCyan', 'E');
  k.add(sbox(29, 1.0, 29, 0, 135, 0), 'aluminium', 'M');
  // the wrap screen: 16 m on the east face, round the corner on a 6.8 m radius, 20 m on the inner face
  const path: [number, number][] = [[14.8, -8], [14.8, 8]];
  const n = lod === 0 ? 10 : 4;
  for (let i = 1; i < n; i++) { const a = (i / n) * (Math.PI / 2); path.push([8 + 6.8 * Math.cos(a), 8 + 6.8 * Math.sin(a)]); }
  path.push([8, 14.8], [-12, 14.8]);
  const rows = [10, 118].map((y) => path.map(([x, z]) => V(x, y, z)));
  sc.add(grid(rows), 'screen', 'E');
  // the ticker band round all four sides at 122-127 m
  const ring: [number, number][] = [[15, -15], [15, 15], [-15, 15], [-15, -15], [15, -15]];
  sc.add(grid([122, 127].map((y) => ring.map(([x, z]) => V(x, y, z)))), 'neonPink', 'E');
  // a billboard on the outer (-z) face and a canopy over the shopfronts on the square side
  sc.add(sbox(20, 28, 0.4, 0, 40, -14.6), 'screen', 'E');
  k.add(sbox(26, 1.0, 4, -2, 6, 16), 'neonCyan', 'E');
  return { kit: k, screens: sc };
}

/** A Lumen Square screen block: podium with shopfronts and a marquee, a stack of screens on the face
 *  towards the square (+z), a tower above. Local frame: footprint centred, ground y = 0. */
export function screenBlock(w: number, d: number, top: number, seed: number, lod: Lod): { kit: Kit; screens: Kit } {
  const k = new Kit('screen-block'), sc = new Kit('screens');
  k.add(sbox(w, 12, d, 0, 0, 0), 'bayShop');
  k.add(sbox(w - 6, top - 12, d - 6, 0, 12, -1), seed % 2 ? 'bayGlass' : 'bayLimestone', seed % 2 ? 'G' : 'S');
  k.add(sbox(w - 4, 1.2, 3, 0, 5, d / 2 + 1.5), 'neonRed', 'E');
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  // three to five screens stacked up the square-facing face, each proud of the last
  let y = 14;
  const count = 3 + Math.floor(rnd() * 3);
  for (let i = 0; i < count && y < Math.min(top - 10, 96); i++) {
    const sw = w * (0.45 + rnd() * 0.5), sh = 8 + rnd() * 16, off = (rnd() - 0.5) * (w - sw);
    sc.add(sbox(sw, sh, 0.5, off, y, d / 2 - 2 + 0.6 + i * 0.35), 'screen', 'E');
    y += sh + 1 + rnd() * 3;
  }
  if (lod === 0) {
    // a rooftop sign frame (lattice) with a neon face
    k.add(sbox(w * 0.6, 8, 0.4, 0, top, 0), 'lattice', 'A');
    sc.add(sbox(w * 0.6, 6, 0.3, 0, top + 1, 0.4), 'neonCyan', 'E');
  }
  return { kit: k, screens: sc };
}

// =====================================================================================================
// THE CLOCKWORKS (cast-iron clock tower, 72 m) and the ferry terminal
// =====================================================================================================
export function clockworks(lod: Lod): Kit {
  const k = new Kit('clockworks');
  k.add(sbox(24, 40, 24, 0, 0, 0), 'bayCastIron');
  k.add(sbox(25.6, 1.5, 25.6, 0, 40, 0), 'castIron');
  k.add(sbox(16, 12, 16, 0, 41.5, 0), 'bayCastIron');
  k.add(sbox(14, 8, 14, 0, 52, 0), 'castIron');
  for (let f = 0; f < 4; f++) {
    const g = cyl(3.5, 3.5, 0.4, lod === 0 ? 24 : 10, 0, 0, 0).rotateX(Math.PI / 2).translate(0, 55.5, 7.1).rotateY((f * Math.PI) / 2);
    k.add(g, 'clockFace', 'E');
    if (lod === 0) {
      k.add(sbox(0.3, 2.4, 0.1, 0, 55.5, 7.35).rotateY((f * Math.PI) / 2), 'ironBlack', 'M');
      k.add(sbox(0.3, 3.1, 0.1, 0.8, 55.5, 7.4).rotateY((f * Math.PI) / 2), 'ironBlack', 'M');
    }
  }
  // a square copper dome, an open lantern and a finial
  k.add(lathe([[10, 0], [9.4, 2.5], [7.2, 5], [3.4, 7], [1.4, 7.6]], 4, 0, 60, 0).rotateY(Math.PI / 4), 'copper', 'M');
  k.add(cyl(1.3, 1.3, 2.8, 8, 0, 67.4, 0), 'lantern', 'E');
  k.add(cone(0.5, 1.9, 8, 0, 70.1, 0), 'gold', 'M');
  return k;
}

export function ferryTerminal(lod: Lod): Kit {
  const k = new Kit('ferry-terminal');
  // a 56 m shed (along z) with a glazed barrel roof and iron end screens, the clock turret at its head
  k.add(sbox(12, 8, 56, 0, 0, 0), 'bayCastIron');
  k.add(cyl(6, 6, 56, lod === 0 ? 14 : 6, 0, 0, 0, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, 8, 0), 'glassGreen', 'G');
  for (const sz of [-1, 1]) k.add(cyl(6.2, 6.2, 0.6, lod === 0 ? 14 : 6, 0, 0, 0, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, 8, sz * 28), 'castIronGrey', 'M');
  k.add(sbox(4.4, 16, 4.4, 0, 0, -30), 'castIron');
  k.add(sbox(4.8, 1, 4.8, 0, 16, -30), 'castIronGrey', 'M');
  for (let f = 0; f < 4; f++) k.add(cyl(1.4, 1.4, 0.2, 16, 0, 0, 0).rotateX(Math.PI / 2).translate(0, 14.2, 2.3).rotateY((f * Math.PI) / 2).translate(0, 0, -30), 'clockFace', 'E');
  k.add(lathe([[2.6, 0], [2.2, 1.6], [1.2, 3.2], [0.2, 4.6]], 8, 0, 17, -30), 'copper', 'M');
  return k;
}

// =====================================================================================================
// THE RIVETER BRIDGE (horizon), THE NORTHGATE ARCH and THE HARBOUR STATUE (backdrop)
// =====================================================================================================
export function riveterBridge(): Kit {
  const k = new Kit('riveter');
  const z0 = -1650, deckY = 40;
  for (const tx of [-200, 200]) {
    for (const sz of [-1, 1]) {
      const leg = new Kit('leg').add(sbox(5, 110, 6, tx, 0, z0 + sz * 21), 'steelBlue', 'M');
      leg.warp((x, y, z) => [tx + (x - tx) * (1 - 0.35 * y / 110), y, z0 + (z - z0) * (1 - 0.06 * y / 110)]);
      k.take(leg);
      k.add(cone(2.2, 5, 4, tx, 110, z0 + sz * 19.8).rotateY(0), 'steelBlue', 'M');
    }
    for (const [y0, y1] of [[48, 74], [78, 104]]) {
      for (const sx of [-1, 1]) k.add(quad(V(tx + sx * 1.6, y0, z0 - 20), V(tx + sx * 1.6, y0, z0 + 20), V(tx + sx * 1.4, y1, z0 + 19.5), V(tx + sx * 1.4, y1, z0 - 19.5)), 'lattice', 'A');
    }
    for (const y of [deckY - 6, 76, 106]) k.add(sbox(3, 2.5, 42, tx, y, z0), 'steelBlue', 'M');
  }
  // deck truss and slab from bank to bank
  for (const sz of [-1, 1]) k.add(quad(V(-560, deckY, z0 + sz * 20), V(560, deckY, z0 + sz * 20), V(560, deckY - 7, z0 + sz * 20), V(-560, deckY - 7, z0 + sz * 20)), 'truss', 'A');
  k.add(sbox(1120, 1.2, 40, 0, deckY - 1.2, z0), 'steelBlue', 'M');
  // two main cables (one per side) over the saddles to anchorages at x +-560
  const cy = (x: number) => (Math.abs(x) <= 200 ? deckY + 8 + (110 - deckY - 8) * (x / 200) ** 2 : 110 + (deckY + 2 - 110) * ((Math.abs(x) - 200) / 340));
  for (const sz of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let x = -540; x <= 540; x += 30) pts.push(V(x, cy(x), z0 + sz * 19));
    k.add(tube(pts, 0.7, 5), 'steelBlue', 'M');
  }
  for (const sx of [-1, 1]) k.add(sbox(40, 30, 50, sx * 560, 0, z0), 'granite');
  return k;
}

export function northgateArch(): Kit {
  const k = new Kit('northgate');
  const z0 = -3600, half = 260;
  for (const sz of [-1, 1]) {
    const top: THREE.Vector3[] = [], bot: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const x = -half + (2 * half * i) / 20, t = x / half;
      top.push(V(x, 8 + 87 * (1 - t * t), z0 + sz * 12));
      bot.push(V(x, 8 + 67 * (1 - t * t) - 0, z0 + sz * 12));
    }
    k.add(tube(top, 1.6, 5), 'steelRust', 'M');
    k.add(tube(bot, 1.2, 5), 'steelRust', 'M');
    k.add(grid([top, bot]), 'lattice', 'A');
  }
  k.add(sbox(2 * half + 300, 2.5, 26, 0, 44, z0), 'steelRust', 'M');
  for (const sx of [-1, 1]) k.add(sbox(30, 14, 34, sx * (half + 10), 0, z0), 'concrete');
  return k;
}

/** The real 1886 monument as a distant silhouette (allowed: a historic public monument), on an
 *  11-point star fort. Local frame: origin on the water at the island's centre. */
export function harbourStatue(): Kit {
  const k = new Kit('statue');
  const star: [number, number][] = [];
  for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, r = i % 2 ? 26 : 40; star.push([r * Math.cos(a), r * Math.sin(a)]); }
  k.add(prism(star, -2, 9), 'granitePale');
  k.add(lathe([[60, -2], [62, 2], [55, 3]], 16, 0, 0, 0), 'canvas'); // the island's lawn
  k.add(lathe([[19, 0], [14, 19]], 4, 0, 7, 0).rotateY(Math.PI / 4), 'granite'); // the stepped foundation
  k.add(prism([[-8.5, -8.5], [8.5, -8.5], [8.5, 8.5], [-8.5, 8.5]], 26, 14), 'granitePale'); // pedestal
  k.add(prism([[-9.5, -9.5], [9.5, -9.5], [9.5, 9.5], [-9.5, 9.5]], 40, 2), 'granite');
  k.add(prism([[-7.5, -7.5], [7.5, -7.5], [7.5, 7.5], [-7.5, 7.5]], 42, 5), 'granitePale');
  const copper = '#6fae98';
  // the robed figure: a lathe from the feet (47) to the shoulders (~78), the head and the crown's rays
  k.add(lathe([[5.6, 0], [5.9, 4], [5.0, 14], [4.2, 24], [4.4, 28], [3.4, 31], [1.4, 32.5]], 10, 0, 47, 0), 'copper', 'M', copper);
  k.add(sphere(1.9, 8, 6, 0, 81.4, -0.4), 'copper', 'M', copper);
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + ((i - 3) / 3) * 1.1; k.add(cone(0.35, 3.2, 3, 0, 0, 0).rotateZ(-Math.PI / 2).rotateY(-a).translate(0, 82.6, -0.4), 'copper', 'M', copper); }
  // the raised right arm and the torch; the tablet held in the left arm
  k.add(tube([V(2.6, 77.5, 0.2), V(3.4, 83, 0.6), V(3.9, 88.6, 0.9)], 0.75, 6), 'copper', 'M', copper);
  k.add(lathe([[0.2, 0], [1.0, 1.4], [1.25, 1.9]], 8, 3.9, 88.6, 0.9), 'gold', 'M');
  k.add(cone(0.9, 2.4, 6, 3.9, 90.5, 0.9), 'lantern', 'E');
  k.add(sbox(2.6, 6.8, 0.9, -3.4, 64.5, -1.6).rotateX(0.18), 'copper', 'M', copper);
  return k;
}

// =====================================================================================================
// THE EL (Iron Avenue Line): one 15 m bay = the deck (girders, slab, ties, rails, railings) and one bent
// (two kerb columns and the cross girder with knee braces). World frame: x along the avenue's width.
// =====================================================================================================
export function elDeckBay(lod: Lod): Kit {
  const k = new Kit('el-deck');
  // half-through plate girders: the deep fascia girders rise 1.1 m above the rails, so the train runs
  // between them (girder bottoms = EL.underside 10.7, tops 12.9; rails 11.8)
  for (const sx of [-1, 1]) {
    k.add(tubeBox(0.5, 2.2, 15, sx * 4.9, EL.underside, 0), 'steelGreen', 'M');
    k.add(sbox(0.9, 0.25, 15, sx * 4.9, EL.underside + 2.2, 0), 'steelGreen', 'M'); // top flange
    if (lod === 0) for (let i = 0; i < 5; i++) k.add(sbox(0.1, 2.2, 0.25, sx * 5.18, EL.underside, -6 + i * 3), 'steelGreen', 'M'); // stiffeners
  }
  k.add(sbox(9.3, 0.25, 15, 0, EL.rail - 0.45, 0), 'steelBlack', 'M'); // ties and the floor
  if (lod === 0) for (const rx of [-3.2, -1.8, 1.8, 3.2]) k.add(tubeBox(0.12, 0.2, 15, rx, EL.rail - 0.2, 0), 'aluminium', 'M');
  for (const sx of [-1, 1]) k.add(quad(V(sx * 5.1, 13.15, -7.5), V(sx * 5.1, 13.15, 7.5), V(sx * 5.1, 14.1, 7.5), V(sx * 5.1, 14.1, -7.5)), 'railing', 'A');
  return k;
}
export function elBent(lod: Lod): Kit {
  const k = new Kit('el-bent');
  const half = (EL.colX[1] - EL.colX[0]) / 2; // 14 m: the columns stand at the kerbs
  for (const sx of [-1, 1]) {
    k.add(lod === 0 ? lathe([[0.75, 0], [0.75, 1.0], [0.42, 1.4], [0.36, 4.4], [0.6, 5.2]], 8, sx * half, EL.street, 0) : tubeBox(0.6, EL.underside - EL.street, 0.6, sx * half, EL.street, 0), 'steelGreen', 'M');
    if (lod === 0) k.add(quad(V(sx * half, EL.underside - 2.4, 0), V(sx * (half - 2.4), EL.underside, 0), V(sx * half, EL.underside, 0), V(sx * half, EL.underside, 0)), 'steelGreen', 'M');
  }
  k.add(sbox(2 * half + 0.8, 0.95, 0.7, 0, EL.underside, 0), 'steelGreen', 'M'); // cross girder: its bottom is the El's underside
  return k;
}
export function elTrain(lod: Lod): Kit {
  const k = new Kit('el-train');
  for (let c = 0; c < 4; c++) {
    const z = c * 15.6;
    k.add(sbox(3.0, 3.3, 15, 0, EL.rail + 0.5, z), 'stainless', 'M');
    k.add(sbox(3.04, 1.1, 13.4, 0, EL.rail + 1.9, z), 'glassWarm', 'G');
    k.add(cyl(1.5, 1.5, 15, lod === 0 ? 8 : 4, 0, 0, 0, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.25, 1).translate(0, EL.rail + 3.8, z), 'aluminium', 'M');
    if (lod === 0) for (const zz of [-5, 5]) k.add(sbox(2.4, 0.8, 2.4, 0, EL.rail - 0.3, z + zz), 'steelBlack', 'M');
  }
  return k;
}
