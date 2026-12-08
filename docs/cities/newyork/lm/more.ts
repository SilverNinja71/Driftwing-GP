// New York landmarks scratch: the secondary landmarks, the working waterfront and the set-piece dress.
import { Kit, THREE, V, sbox, tubeBox, cyl, cone, sphere, lathe, prism, slab, quad, tube } from './geo';

type Lod = 0 | 1 | 2;
const V2 = (x: number, y: number) => new THREE.Vector2(x, y);

/** The Courthouse: a granite temple front of ten columns on the north face (towards the approach),
 *  a body behind, a stepped podium. Local frame: centre of the footprint, ground 0, north = -z. */
export function courthouse(lod: Lod): Kit {
  const k = new Kit('courthouse');
  for (let s = 0; s < 3; s++) k.add(sbox(60 - s * 1.6, 0.8, 50 - s * 1.6, 0, s * 0.8, s * 0.8), 'granitePale');
  k.add(sbox(56, 26, 36, 0, 2.4, 5), 'bayLimestone');
  k.add(sbox(57, 2.2, 37, 0, 28.4, 5), 'granitePale');
  k.add(sbox(52, 5, 32, 0, 30.6, 5), 'granite'); // the attic
  const cols = 10, span = 50, segs = [12, 6, 4][lod];
  for (let c = 0; c < cols; c++) {
    const x = -span / 2 + (c * span) / (cols - 1);
    k.add(cyl(0.95, 1.1, 20, segs, x, 3.4, -18), 'granitePale');
    if (lod === 0) { k.add(sbox(2.6, 0.8, 2.6, x, 2.4, -18), 'granite'); k.add(sbox(2.6, 1.0, 2.6, x, 23.4, -18), 'granite'); }
  }
  k.add(sbox(54, 3.2, 6.4, 0, 24.4, -17.6), 'granitePale'); // the entablature
  const ped = new THREE.Shape([V2(-27, 0), V2(27, 0), V2(0, 7.6)]);
  k.add(slab(ped, 6.0, 1).translate(0, 27.6, -17.6), 'granite');
  if (lod < 2) k.add(prism([[-18, -6], [18, -6], [18, 16], [-18, 16]], 0.5, 0.5), 'tar');
  return k;
}

/** The Terrace Building: a 22 m civic block beside the Leap's lip whose roof terrace holds the Leap
 *  crowd. Local frame: centre, ground 0. North (the Leap side) = -z. */
export function terraceBuilding(lod: Lod): Kit {
  const k = new Kit('terrace');
  k.add(sbox(46, 5, 26, 0, 0, 0), 'bayShop');
  k.add(tubeBox(46, 17, 26, 0, 5, 0), 'bayLimestone');
  k.add(quad(V(-23, 22, -13), V(23, 22, -13), V(23, 22, 13), V(-23, 22, 13)), 'concrete');
  k.add(sbox(47, 1.1, 27, 0, 21, 0), 'limestoneWarm');
  // a balustrade round the terrace (alpha) and a glass pavilion at the back
  for (const [a, b] of [[V(-23, 22, -13), V(23, 22, -13)], [V(23, 22, -13), V(23, 22, 13)], [V(-23, 22, 13), V(-23, 22, -13)]] as const)
    k.add(quad(a, b, b.clone().setY(23.1), a.clone().setY(23.1)), 'railing', 'A');
  k.add(sbox(20, 4, 8, 0, 22, 8), 'glassWarm', 'G');
  if (lod === 0) for (let i = 0; i < 10; i++) k.add(lathe([[0.1, 0], [0.1, 3.2], [0.0, 3.4]], 4, -21 + i * 4.67, 22, -12.6), 'ironBlack', 'M'); // pennant poles
  return k;
}

/** The Orbella Sugar refinery: a six-storey brick block (52 x 40 x 30) with the 10 m neon sign on a
 *  steel frame facing west (-x). The letters live in the neon atlas (one strip quad per word). */
export function orbella(lod: Lod): { kit: Kit; neon: Kit } {
  const k = new Kit('orbella'), n = new Kit('orbella-neon');
  k.add(tubeBox(52, 30, 40, 0, 0, 0), 'bayWarehouse');
  k.add(quad(V(-26, 30, -20), V(26, 30, -20), V(26, 30, 20), V(-26, 30, 20)), 'tar');
  k.add(sbox(53, 1.2, 41, 0, 29, 0), 'brickBrown');
  // the frame: 6 legs and a lattice back, 36 -> 46 m
  for (let i = 0; i < 6; i++) k.add(tubeBox(0.5, 16, 0.5, -10, 30, -20 + i * 8), 'steelBlack', 'M');
  k.add(quad(V(-10.2, 31, -20.5), V(-10.2, 31, 20.5), V(-10.2, 46, 20.5), V(-10.2, 46, -20.5)), 'lattice', 'A');
  n.add(quad(V(-10.6, 39.5, 20), V(-10.6, 39.5, -20), V(-10.6, 46, -20), V(-10.6, 46, 20)), 'neonRed', 'E'); // ORBELLA
  n.add(quad(V(-10.6, 35.6, 12), V(-10.6, 35.6, -12), V(-10.6, 39.0, -12), V(-10.6, 39.0, 12)), 'neonRed', 'E'); // SUGAR + cube
  if (lod === 0) k.add(sbox(4, 4, 4, 14, 30, -12), 'brickBrown');
  return { kit: k, neon: n };
}

/** The Cannon Street El station: platforms each side, a gabled iron station house over the tracks,
 *  stairs to both kerbs. Local frame: on the El's axis, z along the line, absolute y. */
export function elStation(lod: Lod): Kit {
  const k = new Kit('el-station');
  const yR = 11.8;
  for (const sx of [-1, 1]) {
    k.add(sbox(3.4, 0.4, 60, sx * 6.9, yR + 0.6, 0), 'concrete');
    const cols = lod === 0 ? 7 : 3;
    for (let i = 0; i < cols; i++) k.add(tubeBox(0.25, 3.2, 0.25, sx * 7.8, yR + 1, -27 + (54 * i) / (cols - 1)), 'castIronGrey', 'M');
    // the canopy: a monopitch iron roof
    k.add(quad(V(sx * 5.4, yR + 4.0, -28), V(sx * 5.4, yR + 4.0, 28), V(sx * 8.8, yR + 4.6, 28), V(sx * 8.8, yR + 4.6, -28)), 'slate', 'M');
    k.add(quad(V(sx * 8.6, yR + 1.0, -28), V(sx * 8.6, yR + 1.0, 28), V(sx * 8.6, yR + 2.1, 28), V(sx * 8.6, yR + 2.1, -28)), 'railing', 'A');
    // the stair down to the kerb at the north end
    k.add(quad(V(sx * 9.4, 5.5, -36), V(sx * 9.4, yR + 1, -26), V(sx * 11.4, yR + 1, -26), V(sx * 11.4, 5.5, -36)), 'castIronGrey', 'M');
  }
  // the station house: 14 x 16 over the tracks, a gable roof with a ridge lantern
  k.add(tubeBox(14, 4.4, 16, 0, yR + 1, 18), 'bayCastIron');
  const gable = new THREE.Shape([V2(-7.6, 0), V2(7.6, 0), V2(0, 3.2)]);
  k.add(slab(gable, 17, 1).translate(0, yR + 5.4, 18), 'slate');
  if (lod === 0) k.add(sbox(1.6, 1.2, 8, 0, yR + 8.6, 18), 'lantern', 'E');
  return k;
}

/** The Flyover: one riveted-steel trestle bent (two battered columns, a cap and X bracing) and one 18 m
 *  span of plate girders. Local frame: the bent on the road's axis, x across; `h` = the deck's
 *  underside above the ground. */
export function flyoverBent(h: number, lod: Lod): Kit {
  const k = new Kit('flyover-bent');
  const top = 6.0, foot = 6.0 + h * 0.08;
  for (const sx of [-1, 1]) {
    const c = new Kit('c').add(tubeBox(0.9, h - 1, 0.7, sx * foot, 0, 0), 'steelBlue', 'M');
    c.warp((x, y, z) => [x + (sx * top - sx * foot) * (y / (h - 1)), y, z]);
    k.take(c);
  }
  k.add(sbox(2 * top + 1.6, 1.0, 1.0, 0, h - 1, 0), 'steelBlue', 'M');
  if (lod < 2) k.add(quad(V(-foot, 0.6, 0), V(foot, 0.6, 0), V(top, h - 1.2, 0), V(-top, h - 1.2, 0)), 'truss', 'A');
  return k;
}
export function flyoverSpan(lod: Lod): Kit {
  const k = new Kit('flyover-span');
  for (const sx of [-1, 1]) {
    k.add(tubeBox(0.4, 1.8, 18, sx * 5.4, -1.8, 0), 'steelBlue', 'M');
    if (lod === 0) for (let i = 0; i < 6; i++) k.add(sbox(0.08, 1.8, 0.2, sx * 5.62, -1.8, -7.5 + i * 3), 'steelBlue', 'M'); // stiffeners
  }
  return k;
}

/** The Gowan Canal bascule: the leaf's two side girders and its counterweight, the pit wall and the
 *  operator hut. Local frame: the hinge on the road's axis (x along the leaf, +x to its tip). */
export function bascule(lod: Lod): Kit {
  const k = new Kit('bascule');
  const L = 40, lift = 2.6, ang = Math.atan2(lift, L);
  const leaf = new Kit('leaf');
  for (const sz of [-1, 1]) {
    const s = new THREE.Shape([V2(-8, -2.4), V2(L, -0.6), V2(L, 0.9), V2(-8, 0.9)]);
    leaf.add(slab(s, 0.7, 1).translate(0, 0, sz * 8.2), 'steelGreen', 'M');
    if (lod === 0) leaf.add(quad(V(0, 0.9, sz * 8.2), V(L, 0.9, sz * 8.2), V(L, 2.0, sz * 8.2), V(0, 2.0, sz * 8.2)), 'railing', 'A');
  }
  leaf.add(sbox(8, 5, 15, -4, -7, 0), 'concrete'); // the counterweight under the hinge
  leaf.apply(new THREE.Matrix4().makeRotationZ(ang));
  k.take(leaf);
  k.add(sbox(14, 9, 22, -4, -9, 0), 'granite'); // the pit / abutment
  return k;
}
export function operatorHut(lod: Lod): Kit {
  const k = new Kit('operator-hut');
  k.add(sbox(6, 6, 6, 0, 0, 0), 'brickRed');
  k.add(sbox(7, 3.2, 7, 0, 6, 0), 'glassWarm', 'G');
  k.add(cone(5.4, 2.0, 4, 0, 9.2, 0).rotateY(Math.PI / 4), 'copper', 'M');
  if (lod === 0) for (const sz of [-1, 1]) { k.add(tubeBox(0.3, 1.2, 0.3, 4, 0, sz * 9), 'white'); k.add(sbox(0.2, 0.2, 9, 4, 1.1, sz * 4.5), 'red'); }
  k.add(sphere(0.3, 6, 4, 3.6, 10.8, 0), 'aviation', 'E');
  return k;
}

// ---------- the working waterfront ----------
/** A ship-to-shore container crane: a portal on four legs, the A-frame and the boom out over the
 *  water (+x). Horizon object: one LOD. */
export function containerCrane(): Kit {
  const k = new Kit('crane');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(tubeBox(1.6, 46, 1.6, sx * 9, 0, sz * 14), 'red');
  k.add(sbox(22, 3, 32, 0, 44, 0), 'red');
  for (const sz of [-1, 1]) {
    k.add(quad(V(-12, 46, sz * 13), V(-8, 82, sz * 3), V(-6, 82, sz * 3), V(-4, 46, sz * 13)), 'lattice', 'A');
  }
  k.add(sbox(110, 3, 4, 24, 52, 0), 'red'); // boom: 60 m out over the water, 50 m back
  k.add(sbox(8, 4, 6, 0, 47, 0), 'white'); // machinery house
  k.add(sphere(0.6, 4, 3, 79, 55, 0), 'aviation', 'E');
  k.add(sphere(0.6, 4, 3, -7, 82.5, 0), 'aviation', 'E');
  return k;
}
export function containerShip(): Kit {
  const k = new Kit('ship');
  const hull = new THREE.Shape([V2(-120, 0), V2(110, 0), V2(125, 6), V2(128, 14), V2(-124, 14), V2(-125, 6)]);
  k.add(slab(hull, 38, 2).translate(0, -6, 0), 'hullBlack');
  k.add(sbox(200, 14, 36, 10, 8, 0), 'terracotta'); // the container stacks (atlas: container ends)
  k.add(sbox(14, 26, 36, -108, 8, 0), 'white'); // the bridge house at the stern
  k.add(sbox(4, 10, 4, -112, 34, 0), 'hullRed');
  return k;
}

/** The Lume Ferries double-ender: 66 x 16, three decks, wheelhouses at both ends, original livery
 *  (cream upperworks, teal band, dark hull). Local frame: centre at the waterline, x along it. */
export function ferry(lod: Lod): Kit {
  const k = new Kit('ferry');
  const seg = lod === 0 ? 8 : 3;
  const hullS = new THREE.Shape();
  hullS.moveTo(-25, -8); hullS.lineTo(25, -8);
  for (let i = 1; i < seg; i++) { const a = -Math.PI / 2 + (i / seg) * Math.PI; hullS.lineTo(25 + 8 * Math.cos(a), 8 * Math.sin(a)); }
  hullS.lineTo(25, 8); hullS.lineTo(-25, 8);
  for (let i = 1; i < seg; i++) { const a = Math.PI / 2 + (i / seg) * Math.PI; hullS.lineTo(-25 + 8 * Math.cos(a), 8 * Math.sin(a)); }
  const hull = new THREE.ExtrudeGeometry(hullS, { depth: 4.5, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2).translate(0, -1.5, 0);
  k.add(hull, 'hullBlack');
  k.add(sbox(64, 0.8, 15, 0, 3.0, 0), 'canvas', 'S', '#2f7d78'); // the teal rubbing band
  k.add(sbox(58, 3.2, 14, 0, 3.8, 0), 'glassWarm', 'G'); // main deck, lit windows
  k.add(sbox(52, 3.0, 12.4, 0, 7.0, 0), 'glassWarm', 'G'); // saloon deck
  k.add(sbox(60, 0.4, 15, 0, 7.0, 0), 'white');
  k.add(sbox(54, 0.4, 13.4, 0, 10.0, 0), 'white');
  for (const sx of [-1, 1]) k.add(sbox(6, 2.8, 8, sx * 22, 10.4, 0), 'white'); // wheelhouses
  k.add(cyl(1.4, 1.6, 4.6, lod === 0 ? 10 : 6, 0, 10.4, 0), 'canvas', 'S', '#2f7d78'); // funnel
  if (lod === 0) k.add(quad(V(-26, 10.4, 6.7), V(26, 10.4, 6.7), V(26, 11.5, 6.7), V(-26, 11.5, 6.7)), 'railing', 'A');
  return k;
}
export function tug(lod: Lod): Kit {
  const k = new Kit('tug');
  const s = new THREE.Shape([V2(-12, -4.6), V2(7, -4.6), V2(12, 0), V2(7, 4.6), V2(-12, 4.6), V2(-12.6, 0)]);
  k.add(new THREE.ExtrudeGeometry(s, { depth: 3.6, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -1.2, 0), 'hullRed');
  k.add(sbox(25.6, 0.9, 10, -0.5, -0.4, 0), 'tar'); // fendering
  k.add(sbox(9, 2.6, 6.6, -1, 2.4, 0), 'white');
  k.add(sbox(5, 2.6, 6, 1, 5.0, 0), 'glassWarm', 'G');
  k.add(sbox(5.4, 0.3, 6.4, 1, 7.6, 0), 'white');
  k.add(cyl(0.8, 0.9, 3.2, lod === 0 ? 8 : 5, -3.4, 5.0, 0), 'hullBlack');
  if (lod === 0) k.add(cyl(1.6, 1.6, 0.9, 8, 10, 2.0, 0).rotateZ(Math.PI / 2), 'tar');
  return k;
}
export function fireboat(lod: Lod): Kit {
  const k = new Kit('fireboat');
  const s = new THREE.Shape([V2(-15, -4), V2(9, -4), V2(15, 0), V2(9, 4), V2(-15, 4)]);
  k.add(new THREE.ExtrudeGeometry(s, { depth: 3.4, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -1.4, 0), 'hullRed');
  k.add(sbox(14, 2.6, 6.4, -3, 2.0, 0), 'white');
  k.add(sbox(7, 2.4, 5.6, -1, 4.6, 0), 'glassWarm', 'G');
  for (const [x, y] of [[8, 2.0], [-1, 7.0], [-11, 2.0]]) k.add(cyl(0.3, 0.45, 1.6, lod === 0 ? 8 : 4, x, y, 0), 'gold', 'M'); // the three monitors
  k.add(tubeBox(0.3, 6, 0.3, -6, 7.0, 0), 'white');
  return k;
}
export function barge(crane: boolean): Kit {
  const k = new Kit('barge');
  k.add(sbox(60, 4, 16, 0, -2.5, 0), 'steelRust', 'M');
  if (!crane) { k.add(cone(7, 4, 8, -14, 1.5, 0), 'concrete'); k.add(cone(7, 4, 8, 14, 1.5, 0), 'concrete'); return k; }
  k.add(sbox(10, 5, 10, 18, 1.5, 0), 'yellow');
  k.add(quad(V(18, 6, 0), V(-22, 30, 0), V(-20, 30, 0), V(22, 6, 0)), 'lattice', 'A');
  k.add(sphere(0.5, 4, 3, -21, 30.4, 0), 'aviation', 'E');
  return k;
}

// ---------- the street ----------
/** A mast-arm traffic signal (generic): a pole, an arm over the lanes and two signal heads. */
export function signalMast(lod: Lod): Kit {
  const k = new Kit('signal');
  k.add(cyl(0.14, 0.18, 6.4, lod === 0 ? 8 : 4, 0, 0, 0), 'steelBlack', 'M');
  k.add(cyl(0.08, 0.1, 7.5, 4, 0, 0, 0).rotateZ(-Math.PI / 2).translate(0, 6.1, 0), 'steelBlack', 'M');
  for (const x of [3.4, 7.0]) k.add(sbox(0.42, 1.25, 0.36, x, 4.8, 0), 'yellow', 'M');
  k.add(sbox(0.3, 0.3, 0.05, 7.0, 5.7, 0.2), 'lampWhite', 'E'); // the lit aspect (colour from a vertex uniform)
  return k;
}
/** A stair kiosk down to the underground: iron railings round a stairwell and two cream globe lamps. */
export function stairKiosk(lod: Lod): Kit {
  const k = new Kit('kiosk');
  k.add(quad(V(-1.2, 0, -3), V(-1.2, 0, 3), V(-1.2, 1.1, 3), V(-1.2, 1.1, -3)), 'railing', 'A');
  k.add(quad(V(1.2, 0, 3), V(1.2, 0, -3), V(1.2, 1.1, -3), V(1.2, 1.1, 3)), 'railing', 'A');
  k.add(quad(V(-1.2, 0, -3), V(1.2, 0, -3), V(1.2, 1.1, -3), V(-1.2, 1.1, -3)), 'railing', 'A');
  for (const sx of [-1, 1]) { k.add(cyl(0.06, 0.08, 2.4, 4, sx * 1.2, 0, 3), 'ironBlack', 'M'); k.add(sphere(0.25, lod === 0 ? 8 : 4, lod === 0 ? 6 : 3, sx * 1.2, 2.6, 3), 'lampWhite', 'E'); }
  return k;
}
export function newsstand(): Kit {
  const k = new Kit('newsstand');
  k.add(sbox(3.2, 2.4, 1.8, 0, 0, 0), 'steelGreen', 'M');
  k.add(sbox(3.6, 0.15, 2.4, 0, 2.4, 0.2), 'steelGreen', 'M');
  k.add(quad(V(-1.5, 0.9, 0.91), V(1.5, 0.9, 0.91), V(1.5, 2.2, 0.91), V(-1.5, 2.2, 0.91)), 'screen', 'E'); // magazine racks (atlas)
  return k;
}
/** An orange-and-white traffic drum (street works). */
export function drum(): Kit {
  const k = new Kit('drum');
  for (let i = 0; i < 4; i++) k.add(cyl(0.29, 0.29, 0.24, 6, 0, i * 0.24, 0, true), i % 2 ? 'white' : 'orange');
  return k;
}
/** A generic flatbed tow truck (the Clock Street ramp's dressing). Cab +x. */
export function towTruck(): Kit {
  const k = new Kit('tow');
  k.add(sbox(2.6, 2.2, 2.4, 3.2, 0.9, 0), 'white');
  k.add(sbox(1.0, 1.0, 2.42, 3.6, 2.0, 0), 'glassDark', 'G');
  k.add(sbox(9, 0.9, 2.4, -1, 0.6, 0), 'steelBlack', 'M');
  for (const x of [3.3, -1.5, -3.2]) for (const sz of [-1, 1]) k.add(cyl(0.5, 0.5, 0.3, 8, 0, 0, 0).rotateX(Math.PI / 2).translate(x, 0.5, sz * 1.05), 'steelBlack', 'M');
  k.add(sbox(0.3, 0.2, 2.0, 3.8, 3.1, 0), 'orange', 'E'); // the light bar
  return k;
}
/** A lit market stall under an approach arch. */
export function marketStall(): Kit {
  const k = new Kit('stall');
  k.add(sbox(4, 1.0, 2, 0, 0, 0), 'timber');
  for (const sx of [-1, 1]) k.add(tubeBox(0.08, 2.4, 0.08, sx * 1.9, 0, 0.9), 'ironBlack', 'M');
  k.add(quad(V(-2.2, 2.6, 1.4), V(2.2, 2.6, 1.4), V(2.2, 2.2, -1.2), V(-2.2, 2.2, -1.2)), 'canvas', 'S', '#b2503a');
  k.add(sphere(0.18, 4, 3, 0, 2.2, 0.6), 'lantern', 'E');
  return k;
}

// ---------- the road lamps (one recipe per lamp type in atmo/lights.ts ZONES) ----------
/** harbour-post: a fluted cast-iron post with one lantern, 4.6 m (the quays and River Drive). */
export function harbourPost(lod: Lod): Kit {
  const k = new Kit('harbour-post');
  k.add(lathe([[0.26, 0], [0.26, 0.7], [0.15, 1.0], [0.11, 3.6], [0.16, 3.8]], lod === 0 ? 8 : 5), 'ironBlack', 'M');
  k.add(lod === 0 ? lathe([[0.12, 0], [0.3, 0.2], [0.26, 0.7], [0.08, 0.95]], 6, 0, 3.8, 0) : sbox(0.5, 0.8, 0.5, 0, 3.8, 0), 'lampWhite', 'E');
  return k;
}
/** twin-globe: a post with a cross arm and two globes, 6 m (the approaches and the bridge). */
export function twinGlobe(lod: Lod): Kit {
  const k = new Kit('twin-globe');
  k.add(lathe([[0.3, 0], [0.3, 1.0], [0.16, 1.4], [0.1, 5.2]], lod === 0 ? 8 : 5), 'steelGreen', 'M');
  k.add(sbox(1.8, 0.12, 0.12, 0, 5.1, 0), 'steelGreen', 'M');
  for (const sx of [-1, 1]) k.add(sphere(0.3, lod === 0 ? 8 : 5, lod === 0 ? 6 : 3, sx * 0.9, 5.55, 0), 'lampWhite', 'E');
  return k;
}
/** cobra: a modern steel pole with a long arm and a cobra-head luminaire, 9 m (avenues, detours). */
export function cobra(lod: Lod): Kit {
  const k = new Kit('cobra');
  k.add(cyl(0.09, 0.15, 8.6, lod === 0 ? 8 : 4, 0, 0, 0), 'aluminium', 'M');
  k.add(tube([V(0, 8.4, 0), V(1.2, 8.9, 0), V(2.6, 9.0, 0)], 0.06, 4), 'aluminium', 'M');
  k.add(sbox(0.9, 0.22, 0.42, 3.0, 8.85, 0), 'aluminium', 'M');
  k.add(quad(V(2.6, 8.84, -0.18), V(3.4, 8.84, -0.18), V(3.4, 8.84, 0.18), V(2.6, 8.84, 0.18)), 'lampWhite', 'E');
  return k;
}
