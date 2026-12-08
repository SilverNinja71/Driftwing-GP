// Last Chance Mine and Last Chance Tunnel (CITY.md §9.3, §9.5; LANDMARKS 2.6, 4.3, 5.1, 5.4-5.6). Package P4.
//
// Two zones, sprint only, built after the first frame:
//   Mine    the headframe, the hoist house, the adit with its ore rails and carts, the tailings chute, the
//           yard's timbers, water tank and lean-to, the yard's 5 lamps, the Cut's cribbing at both mouths,
//           and both of Last Chance Tunnel's portals. ≤ 7.2k / 4k triangles.
//   Tunnel  the gallery (D3): 52 timber sets every 4 m at ±12.8 m, the bore shell (lagging walls behind the
//           posts and a three-facet ceiling just above the caps) and 18 lanterns. ≤ 3.9k, one level.
// Tier 1b, in the Mine zone: the stamp mill (three steps falling south toward the railway) and the ore
// tramway (a loading terminal by the headframe, two A-frame towers either side of the road, the full and
// return cables over the road at s 1,690, and a terminal head on the mill's top step). The buckets ride the
// cables as one InstancedMesh of 12 (1 draw, no shadow), moved each frame.
//
// API: extras(track, ctx); mineModel(track, lod), tunnelModel(track) and the pieces, for the selftest;
//      bucketAt(sup, u, out) places a bucket on the cable loop (u metres round it).
import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { Model, type PartOptions } from './model';
import { box, beam, cyl, rod, lathe, extrude, roofSheets, wheel, discWheel, V, mat4 } from './geo';
import { NEAR, presetIndex, type ZoneSpec } from './zone';
import { wwMaterials } from './atlas';
import { deferZones } from './defer';
import { trestleBent } from './rail';
import { isSprint } from '../fixed/rail';
import {
  PORTAL, PORTAL_TOP, PORTAL_LANTERN, SET, SET_S, LANTERN_S, LANTERN_Y, HEADFRAME, HOIST, ADIT, ORE_RAILS, CHUTE, CARTS,
  TIMBERS, TANK, LEANTO, CRIBS, YARD_LAMP_S, LAMP, frameAt, lamps, MILL, TRAM, millBase, tramSupports, cableY,
} from '../fixed/mine';
import { TUNNEL } from '../routes';

const T: PartOptions = { tile: [2, 2] };
const LAMP_GLOW = '#ffa64d';

// ---------------------------------------------------------------- the pieces

/** The timber headframe (LANDMARKS 2.6): local -x leans toward the hoist house; collar at y = 0. */
export function headframe(lod = 0) {
  const m = new Model('Headframe');
  const H = 20.2;
  const P = (sx: number, sz: number, y: number) => { const s = 3.2 - (1.8 * y) / H; return V(sx * s, y, sz * s); };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.add(beam(P(sx, sz, 0), P(sx, sz, H), 0.45), 'R2', T);
  const lv = [1.0, 5.6, 10.2, 14.8, 19.4];
  const sides = [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as const;
  for (let l = 0; l < lv.length; l++) for (const [a, b] of sides) {
    m.add(beam(P(a[0], a[1], lv[l]), P(b[0], b[1], lv[l]), 0.3), 'R2', T);
    if (l < lv.length - 1 && lod === 0) m.add(beam(P(a[0], a[1], lv[l]), P(b[0], b[1], lv[l + 1]), 0.22), 'R2', T);
  }
  // the backstays toward the hoist house, carrying the cable's pull
  m.add(beam(V(-1.4, H - 0.4, -1.2), V(-13.5, 0, -1.6), 0.4), 'R2', T);
  m.add(beam(V(-1.4, H - 0.4, 1.2), V(-13.5, 0, 1.6), 0.4), 'R2', T);
  if (lod === 0) m.add(beam(V(-7.4, 10.4, -1.4), V(-7.4, 10.4, 1.4), 0.25), 'R2', T);
  // the sheave deck and its 3 m wheel; the cables down the shaft and off to the hoist's drum
  m.add(box(3.4, 0.35, 3.4, 0, H + 0.1, 0), 'R2', T);
  for (const g of wheel(1.5, 0.25, lod === 0 ? 8 : 4, lod === 0 ? 20 : 12, 0.12)) m.add(g.translate(0, H + 1.75, 0), 'R5');
  m.add(box(0.3, 1.6, 0.3, 0, H + 0.9, -0.5), 'R2', T);
  m.add(box(0.3, 1.6, 0.3, 0, H + 0.9, 0.5), 'R2', T);
  m.add(rod(V(-1.5, H + 1.75, 0), V(-24, 3.2, 0), 0.04, 4), 'R5');
  m.add(rod(V(1.5, H + 1.75, 0), V(1.5, 2, 0), 0.04, 4), 'R5');
  // the ore bin with its chute, on four posts, and the shaft collar
  m.add(box(4.5, 4.0, 4.5, 4.6, 9.5, 0), 'R3', T);
  m.add(beam(V(4.6, 7.5, 0), V(6.8, 4.6, 0), 0.9, 0.9), 'R3', T);
  m.add(box(7.5, 0.6, 7.5, 0, 0.3, 0), 'R2', T);
  for (const [x, z] of [[2.6, -2], [6.6, -2], [2.6, 2], [6.6, 2]]) m.add(box(0.35, 7.5, 0.35, x, 3.75, z), 'R2', T);
  return m;
}

/** The hoist house (LANDMARKS 5.1): corrugated tin, rust roof, four windows toward the headframe (+x), a stack. */
export function hoistHouse(lod = 0) {
  const m = new Model('Hoist house');
  m.add(box(18, 6, 12, 0, 3, 0, 0, true), 'R6', { tile: [3, 3] });
  for (const g of roofSheets(12, 2.2, 18, 0.12, 0, 6, 0, 0.4)) m.add(g.rotateY(Math.PI / 2), 'R8', { tile: [3, 3] });
  for (let k = 0; k < 4; k++) m.add(box(0.05, 1.4, 1.4, 9.02, 3.6, -4.5 + k * 3), 'F15', { glow: '#ffb060' });
  m.add(cyl(0.55, 0.65, 12.5, lod === 0 ? 12 : 8, -6, 6.25, 3.5), 'R5');
  if (lod === 0) for (const a of [0, 1, 2]) m.add(rod(V(-6, 10.5, 3.5), V(-6 + [3, -3, 0][a], 0, 3.5 + [3, 3, -4][a]), 0.02, 3), 'R5');
  return m;
}

/** An ore cart (rust), on four small wheels; along local x. */
export function oreCart() {
  const m = new Model('Ore cart');
  m.add(lathe([[0.45, 0], [0.62, 0.75]], 4, Math.PI / 4).scale(1.3, 1, 0.9).translate(0, 0.45, 0), 'R8');
  for (const x of [-0.45, 0.45]) for (const z of [-0.33, 0.33]) m.add(discWheel(0.2, 0.08, 8).translate(x, 0.2, z), 'R5');
  return m;
}

/** The stamp mill (LANDMARKS 5.2), floor at y = 0: three steps along local x, 16 / 11.5 / 7.5 m at their
 *  uphill (-x) walls' eaves and 2.2 m more at the ridge, each a grey board shed whose rust roof falls toward +x
 *  (the railway). Clerestory bands on each step's downhill face, a sash band down both long sides, a monitor
 *  on the top step, a boiler stack, a stone plinth under the lower steps, an ore chute out of the low end and
 *  water pipes. Local x -14..14, z -12..12. */
export function stampMill(lod = 0) {
  const m = new Model('Stamp mill');
  const steps: [x: number, l: number, h: number, w: number][] = [[-9, 10, 16, 24], [0.5, 9, 11.5, 24], [9.5, 9, 7.5, 22]];
  const RISE = 2.2;
  steps.forEach(([x, l, h, w], k) => {
    const x0 = x - l / 2, x1 = x + l / 2;
    // the shed: its side profile (the roof line falling toward +x) extruded across z
    const shed = extrude([[x0, 0], [x1, 0], [x1, h], [x0, h + RISE]], w);
    m.add(shed, 'F12', { tile: [3, 3] });
    const pitch = Math.atan2(RISE, l);
    const roof = new THREE.BoxGeometry(l / Math.cos(pitch) + 0.8, 0.14, w + 0.8);
    roof.rotateZ(-pitch).translate(x, h + RISE / 2 + 0.1, 0);
    m.add(roof, 'R8', { tile: [3, 3] });
    // the clerestory on the downhill face, above the next step's roof; a sash band down both long sides
    m.add(box(0.06, 1.1, w * 0.84, x1 + 0.03, h - (k < 2 ? 0.9 : 1.6), 0), 'F15', { tile: [1.4, 1.1], glow: '#ffb060' });
    if (lod === 0) for (const sz of [-1, 1]) m.add(box(l * 0.8, 1.1, 0.06, x, h * 0.55, sz * (w / 2 + 0.03)), 'F15', { tile: [1.5, 1.1], glow: '#ffb060' });
    // the lower steps stand on a stone plinth (the hill falls toward the railway)
    if (k > 0) m.add(box(l + 0.4, 1.2, w + 0.4, x, 0.2, 0), 'R16', { tile: [2, 2] });
  });
  // the monitor (a raised ventilator) on the top step, its louvred sides dark
  m.add(box(7, 1.4, 4, -9.5, 16 + RISE * 0.55 + 0.8, 0), 'R22', T);
  m.add(box(7.6, 0.12, 5.0, -9.5, 16 + RISE * 0.55 + 1.6, 0), 'R8', { tile: [3, 3] });
  // the boiler stack through the middle step's roof, and its guy wires
  const seg = lod === 0 ? 10 : 6;
  m.add(cyl(0.5, 0.62, 21, seg, 2.5, 10.5, 8.5, true), 'R5');
  if (lod === 0) for (const [dx, dz] of [[4, 3], [-4, 3], [0, -5]]) m.add(rod(V(2.5, 18, 8.5), V(2.5 + dx, 13.6, 8.5 + dz), 0.02, 3), 'R5');
  // the ore chute out of the low end, on two legs, and the water pipe up the uphill wall
  m.add(beam(V(14, 5.5, 4), V(19, 2.8, 4), 1.1, 1.0), 'R3', T);
  m.add(beam(V(18, 0, 3.5), V(18, 3.1, 3.5), 0.25), 'R1', T);
  m.add(beam(V(18, 0, 4.5), V(18, 3.1, 4.5), 0.25), 'R1', T);
  if (lod === 0) {
    m.add(rod(V(-14.3, 0, 8), V(-14.3, 16.5, 8), 0.12, 6), 'R5');
    m.add(rod(V(-14.3, 16.5, 8), V(-9.5, 17.6, 8), 0.12, 6), 'R5');
  }
  return m;
}

/** The mill's terminal head (local to the mill, floor y = 0): a timber box on the top step's uphill end,
 *  overhanging the wall where the cables come in at TRAM.southTop, on four posts down to the roof. */
function millHead(m: Model, lod: number) {
  const x = -13.0, z = -6, y = TRAM.southTop;
  m.add(box(3.6, 2.9, 4.4, x, y + 0.6, z), 'R1', T);
  m.add(box(4.2, 0.14, 5.0, x, y + 2.15, z), 'R8', { tile: [3, 3] });
  if (lod === 0) for (const [dx, dz] of [[-1.5, -1.9], [1.5, -1.9], [-1.5, 1.9], [1.5, 1.9]]) m.add(box(0.25, 1.4, 0.25, x + dx, y - 1.4, z + dz), 'R1', T);
}

/** A tramway tower (LANDMARKS 5.3), ground at y = 0: an 18 m A-frame whose legs spread along local x (the
 *  cable), 5.2 m at the foot; a crossarm across it carrying both cables' saddles 1.3 m either side. */
export function tramTower(lod = 0) {
  const m = new Model('Tram tower');
  const H = 18, A = TRAM.foot.along, C = TRAM.foot.across;
  for (const sz of [-1, 1]) {
    m.add(beam(V(-A, -0.4, sz * C), V(0, H, sz * 1.2), 0.35), 'R2', T);
    m.add(beam(V(A, -0.4, sz * C), V(0, H, sz * 1.2), 0.35), 'R2', T);
  }
  m.add(beam(V(0, H, -C), V(0, H, C), 0.4), 'R2', T);
  if (lod === 0) for (const y of [5, 11]) {
    const s = A * (1 - y / H);
    m.add(beam(V(-s, y, -C + y / 18), V(s, y, -C + y / 18), 0.22), 'R2', T);
    m.add(beam(V(-s, y, C - y / 18), V(s, y, C - y / 18), 0.22), 'R2', T);
  }
  for (const sz of [-TRAM.half, TRAM.half]) m.add(box(0.5, 0.35, 0.5, 0, H + 0.35, sz), 'R5');
  return m;
}

/** The loading terminal by the headframe, ground at y = 0, cable along local z: four posts to a timber shed
 *  holding the bull wheel at TRAM.northTop, braced, with a ladder. */
function tramTerminal(lod = 0) {
  const m = new Model('Tram terminal');
  const top = TRAM.northTop - 1.3;
  for (const [x, z] of [[-1.6, -2.6], [1.6, -2.6], [-1.6, 2.6], [1.6, 2.6]]) m.add(box(0.35, top, 0.35, x, top / 2 - 0.3, z), 'R2', T);
  m.add(box(3.8, 2.8, 6.4, 0, top + 1.4, 0), 'R1', T);
  const roof = new THREE.BoxGeometry(4.6, 0.12, 7.0);
  roof.rotateX(0.12).translate(0, top + 3.0, 0);
  m.add(roof, 'R8', { tile: [3, 3] });
  if (lod === 0) {
    for (const sx of [-1.6, 1.6]) {
      m.add(beam(V(sx, 0.5, -2.6), V(sx, top - 0.5, 2.6), 0.2), 'R2', T);
      m.add(beam(V(sx, 0.5, 2.6), V(sx, top - 0.5, -2.6), 0.2), 'R2', T);
    }
    m.add(beam(V(1.9, 0, 0), V(1.9, top, 0), 0.5, 0.1), 'R3', T); // the ladder
  }
  return m;
}

/** The two cables, full (west) and return (east), as thin rods along the parabolas between the supports. */
function cables(m: Model, sup: { z: number; y: number }[], lod: number) {
  for (const side of [-1, 1]) {
    const x = TRAM.x + side * TRAM.half;
    for (let k = 0; k + 1 < sup.length; k++) {
      const a = sup[k], b = sup[k + 1];
      const n = lod === 0 ? Math.max(2, Math.round((b.z - a.z) / 5)) : Math.max(1, Math.round((b.z - a.z) / 12));
      for (let j = 0; j < n; j++) {
        const z0 = a.z + ((b.z - a.z) * j) / n, z1 = a.z + ((b.z - a.z) * (j + 1)) / n;
        m.add(rod(V(x, cableY(sup, z0), z0), V(x, cableY(sup, z1), z1), 0.045, 3), 'R5');
      }
    }
  }
}

/** A bucket's place on the cable loop, u metres round it from the loading terminal: down the full (west)
 *  cable to the mill, round the mill's wheel, back up the return cable and round the loading wheel. The
 *  point is the bucket's bottom (TRAM.hang under the cable). */
export function bucketAt(sup: { z: number; y: number }[], u: number, out: { x: number; y: number; z: number }) {
  const zN = sup[0].z, zS = sup[sup.length - 1].z, run = zS - zN, turn = Math.PI * TRAM.half;
  const loop = 2 * (run + turn);
  u = ((u % loop) + loop) % loop;
  if (u < run) { out.x = TRAM.x - TRAM.half; out.z = zN + u; out.y = cableY(sup, out.z); }
  else if (u < run + turn) {
    const a = (u - run) / TRAM.half; // 0..π, west to east round the mill's wheel
    out.x = TRAM.x - TRAM.half * Math.cos(a); out.z = zS + TRAM.half * Math.sin(a) * 0.3; out.y = sup[sup.length - 1].y;
  } else if (u < 2 * run + turn) { out.x = TRAM.x + TRAM.half; out.z = zS - (u - run - turn); out.y = cableY(sup, out.z); }
  else {
    const a = (u - 2 * run - turn) / TRAM.half; // east to west round the loading wheel
    out.x = TRAM.x + TRAM.half * Math.cos(a); out.z = zN - TRAM.half * Math.sin(a) * 0.3; out.y = sup[0].y;
  }
  out.y -= TRAM.hang;
  return out;
}

/** An ore bucket (LANDMARKS 5.3): a rust lathe on a hanger, its bottom at y = 0, the hanger's bar at 2.25. */
export function bucket() {
  const m = new Model('Ore bucket');
  m.add(lathe([[0.35, 0], [0.55, 0.85], [0.58, 0.9]], 8), 'R8');
  m.add(rod(V(0, 0.9, 0), V(0, 2.2, 0), 0.04, 4), 'R5');
  m.add(box(0.5, 0.12, 0.12, 0, 2.25, 0), 'R5');
  return m;
}

/** The buckets: one InstancedMesh riding the loop at TRAM.speed (1 draw, no shadow), hidden far away. */
function buckets(track: Track, ctx: ExtrasContext): CityExtra {
  const mats = wwMaterials(ctx.preset);
  const geo = bucket().bake().opaque;
  const N = TRAM.buckets;
  const mesh = new THREE.InstancedMesh(geo, mats.arch, N);
  mesh.name = 'wildwest-tram-buckets';
  mesh.frustumCulled = false; // the matrices move each frame
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  const sup = tramSupports(track);
  const zN = sup[0].z, zS = sup[sup.length - 1].z;
  const loop = 2 * (zS - zN + Math.PI * TRAM.half);
  const far = NEAR.works[Math.max(0, presetIndex(ctx.preset))] * 3;
  const mid = new THREE.Vector3(TRAM.x, sup[1].y, (zN + zS) / 2);
  const p = { x: 0, y: 0, z: 0 }, eye = new THREE.Vector3(), mat = new THREE.Matrix4();
  const place = (time: number) => {
    for (let k = 0; k < N; k++) {
      bucketAt(sup, time * TRAM.speed + (k * loop) / N, p);
      mat.makeRotationY(Math.PI / 2).setPosition(p.x, p.y, p.z); // the hanger's bar along the cable
      mesh.setMatrixAt(k, mat);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  place(0);
  return {
    object: mesh,
    update(time, atm, camera) {
      mats.uLights.value = atm.lights;
      eye.setFromMatrixPosition(camera.matrixWorld);
      mesh.visible = eye.distanceTo(mid) < far;
      if (mesh.visible) place(time);
    },
    dispose() {
      geo.dispose();
      mesh.dispose();
      mats.release();
    },
  };
}

/** A tunnel portal (LANDMARKS 5.5) across local x, facing -z (the side the road comes from or goes to), road at
 *  y = 0: legs at ±12.8, corbels, knee beams to a polygonal cap from ±7.2 at 8.6 m, lagging above the cap up to
 *  `top`, side lagging outward from the legs, collar boulders, struts, and lanterns on hooks at 4.85 m. */
export function tunnelPortal(top: number, lod = 0) {
  const m = new Model('Tunnel portal');
  const legX = PORTAL.half, legTop = 6.4, capY = 8.6, capX = 7.2;
  for (const s of [-1, 1]) {
    m.add(box(0.8, legTop + 0.6, 0.8, s * legX, (legTop + 0.6) / 2 - 0.6, 0), 'R1', T);
    m.add(beam(V(s * legX, legTop, 0), V(s * capX, capY, 0), 0.75), 'R1', T);
    m.add(box(0.9, 0.6, 1.0, s * legX, legTop + 0.1, 0), 'R1', T); // corbel
  }
  m.add(box(capX * 2 + 0.8, 0.9, 0.9, 0, capY + 0.45, 0), 'R1', T);
  // the lagging above the cap, kept under the cliff's top, and beside the legs out into the cut's walls: lighter
  // plank boards (R3), so the face in the low sun's shade reads as timber, not a black slab (fix1)
  const lagBottom = capY + 0.5, lagH = Math.max(1, top - lagBottom);
  m.add(box(legX * 2 + 1.2, lagH, 0.25, 0, lagBottom + lagH / 2, 0.5), 'R3', T);
  for (const s of [-1, 1]) m.add(box(3.2, legTop + 1.4, 0.25, s * (legX + 2.0), (legTop + 1.4) / 2 - 0.5, 0.5), 'R3', T);
  // the collar's boulders, two or three to a leg
  const rocks = lod === 0 ? [[2.0, 0.8, 0.8, 2.4, 1.6, 2.0], [3.6, 0.6, 1.8, 1.6, 1.2, 1.5], [1.5, 2.4, 1.4, 1.3, 1.0, 1.2]] : [[2.0, 0.8, 0.8, 2.4, 1.6, 2.0]];
  for (const s of [-1, 1]) for (const [dx, y, z, sx, sy, sz] of rocks) {
    const g = new THREE.DodecahedronGeometry(1, 0);
    g.scale(sx, sy, sz).rotateY(s * 0.7 + dx).translate(s * (legX + dx), y, z);
    m.add(g, 'R11', T);
  }
  for (const s of [-1, 1]) m.add(beam(V(s * legX, 0.4, -0.5), V(s * (legX - 1.6), 4.4, -0.5), 0.3), 'R1', T);
  // lanterns on iron hooks at both legs
  for (const s of [-1, 1]) {
    m.add(rod(V(s * legX, PORTAL_LANTERN.y + 0.35, -0.4), V(s * legX, PORTAL_LANTERN.y + 0.35, -PORTAL_LANTERN.out), 0.03, 4), 'R5');
    m.add(lanternGeo(s * legX, PORTAL_LANTERN.y, -PORTAL_LANTERN.out), 'F40', { glow: LAMP_GLOW });
    m.add(box(0.36, 0.08, 0.36, s * legX, PORTAL_LANTERN.y + 0.27, -PORTAL_LANTERN.out), 'F31');
  }
  return m;
}

/** A lantern's glass (the hood is added by the caller), centred at (x, y, z). */
function lanternGeo(x: number, y: number, z: number) {
  return box(0.28, 0.4, 0.28, x, y, z);
}

/** One gallery set (§9.5): posts 0.45 m square at ±12.8 from the road up to the cap, knee braces from 6.65 m
 *  on the posts, a full-width cap whose underside is 7.225 m up. 52 triangles. Road at y = 0. */
export function tunnelSet() {
  const m = new Model('Tunnel set');
  const px = SET.half, cap = SET.capUnder;
  for (const s of [-1, 1]) {
    m.add(box(0.45, cap + 0.6, 0.45, s * px, (cap - 0.6) / 2, 0), 'R2', T);
    m.add(beam(V(s * px, SET.clear, 0), V(s * (px - 1.8), cap, 0), 0.4), 'R2', T);
  }
  m.add(box(px * 2 + 0.45, 0.45, 0.45, 0, cap + 0.225, 0), 'R2', T);
  return m;
}

/** A lamp post ("Brightwick No. 2", §8.1): a 4.2 m post, its glass at 3.9 m, a cap. Ground at y = 0. */
function lampPost(m: Model, x: number, y: number, z: number) {
  m.add(box(0.18, LAMP.h, 0.18, x, y + LAMP.h / 2, z), 'R1', T);
  m.add(box(0.34, 0.42, 0.34, x, y + LAMP.glass, z), 'F40', { glow: LAMP_GLOW });
  m.add(cyl(0.02, 0.3, 0.22, 4, x, y + LAMP.glass + 0.32, z), 'F31');
}

// ---------------------------------------------------------------- placing

const ground = (track: Track, x: number, z: number, r = 0) => {
  let h = track.terrainHeight(x, z);
  if (r > 0) for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) h = Math.min(h, track.terrainHeight(x + dx, z + dz));
  return h;
};

/** A road frame at s, as a matrix: local x across (right), y up, and local -z pointing `out` (+1 ahead, -1 back). */
function roadMatrix(track: Track, s: number, out: 1 | -1) {
  const f = frameAt(track, s);
  const Z = new THREE.Vector3(-f.tx * out, 0, -f.tz * out).normalize();
  const Y = new THREE.Vector3(0, 1, 0);
  const X = new THREE.Vector3().crossVectors(Y, Z);
  return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(f.x, f.y, f.z);
}

/** The ore rails (0.6 m gauge) on a strip of ties, from the adit to the bin, following the ground. */
function oreRails(m: Model, track: Track) {
  const a = ORE_RAILS.from, b = ORE_RAILS.to;
  const len = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / len, dz = (b.z - a.z) / len, nx = -dz, nz = dx;
  const n = Math.ceil(len / 8);
  for (let k = 0; k < n; k++) {
    const p0 = { x: a.x + dx * (len * k) / n, z: a.z + dz * (len * k) / n }, p1 = { x: a.x + dx * (len * (k + 1)) / n, z: a.z + dz * (len * (k + 1)) / n };
    const y0 = ground(track, p0.x, p0.z) + 0.06, y1 = ground(track, p1.x, p1.z) + 0.06;
    m.add(beam(V(p0.x, y0, p0.z), V(p1.x, y1, p1.z), 0.1, 1.0, false), 'R4', { tile: [3, 3.2] });
    for (const c of [-0.3, 0.3]) m.add(beam(V(p0.x + nx * c, y0 + 0.1, p0.z + nz * c), V(p1.x + nx * c, y1 + 0.1, p1.z + nz * c), 0.08, 0.05), 'R5');
  }
}

/** The tailings chute: bents every 7.5 m under an inclined plank trough, from beside the bin down toward the heap. */
function tailingsChute(m: Model, track: Track, lod: number) {
  const C = CHUTE;
  const y0 = ground(track, C.from.x, C.from.z) + C.top[0];
  const end = { x: C.from.x + C.dx * C.len, z: C.from.z + C.dz * C.len };
  const y1 = ground(track, end.x, end.z) + C.top[1];
  for (let u = 0; u <= C.len + 0.01; u += 7.5) {
    const x = C.from.x + C.dx * u, z = C.from.z + C.dz * u, top = y0 + ((y1 - y0) * u) / C.len - 0.4;
    const h = top - ground(track, x, z) + 0.5;
    if (h > 0.8) m.addModel(trestleBent(h, 1, 6), mat4(x, top, z, C.yaw));
  }
  const nx = -C.dz, nz = C.dx;
  m.add(beam(V(C.from.x, y0 - 0.2, C.from.z), V(end.x, y1 - 0.2, end.z), 0.25, 1.4), 'R3', T);
  if (lod === 0) for (const s of [-1, 1]) m.add(beam(V(C.from.x + nx * 0.7 * s, y0 + 0.2, C.from.z + nz * 0.7 * s), V(end.x + nx * 0.7 * s, y1 + 0.2, end.z + nz * 0.7 * s), 0.6, 0.1), 'R3', T);
}

/** The adit: posts, a cap and lagging round a dark 4 m-deep mouth, facing east (+x). */
function adit(m: Model, track: Track) {
  const g = ground(track, ADIT.x + 1, ADIT.z, 1.5);
  const x = ADIT.x;
  m.add(box(4, 3.4, 3.4, x - 2, g + 1.5, ADIT.z), 'R23', T);
  for (const s of [-1, 1]) m.add(box(0.35, 3.4, 0.35, x + 0.2, g + 1.5, ADIT.z + s * 1.6), 'R1', T);
  m.add(box(0.45, 0.4, 4.0, x + 0.2, g + 3.3, ADIT.z), 'R1', T);
  m.add(box(0.2, 2.0, 6.0, x - 0.1, g + 4.5, ADIT.z), 'R22', T);
  // its lantern on a hook by the north post
  m.add(lanternGeo(x + 0.6, g + 2.6, ADIT.z - 1.9), 'F40', { glow: LAMP_GLOW });
}

/** The yard's dress: a stack of mine timbers, a water tank on a stand, a smith's lean-to. */
function yardDress(m: Model, track: Track, lod: number) {
  // timbers: three layers of logs, crossing
  const tg = ground(track, TIMBERS.x, TIMBERS.z, 2);
  const tm = new Model('timbers');
  for (let l = 0; l < 3; l++) for (let k = -2; k <= 2; k++) {
    if (lod !== 0 && k % 2) continue;
    tm.add(l % 2 ? box(0.35, 0.35, 4.6, k * 0.45, 0.2 + l * 0.38, 0) : box(4.6, 0.35, 0.35, 0, 0.2 + l * 0.38, k * 0.45), 'R2', T);
  }
  m.addModel(tm, mat4(TIMBERS.x, tg, TIMBERS.z, TIMBERS.yaw));
  // the water tank: staves on four posts with a shallow cone roof
  const wg = ground(track, TANK.x, TANK.z, TANK.r);
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.add(box(0.25, 3.4, 0.25, TANK.x + dx * 1.1, wg + 1.7, TANK.z + dz * 1.1), 'R2', T);
  m.add(cyl(TANK.r, TANK.r, 2.4, lod === 0 ? 12 : 8, TANK.x, wg + 4.6, TANK.z), 'F37', { repeat: [3, 1] });
  m.add(cyl(0.05, TANK.r + 0.15, 0.6, lod === 0 ? 12 : 8, TANK.x, wg + 6.1, TANK.z), 'F21');
  // the lean-to: four posts, a back wall and a rust tin roof falling forward (south, toward the road)
  const lg = ground(track, LEANTO.x, LEANTO.z, 2);
  const lt = new Model('lean-to');
  for (const [x, z, h] of [[-LEANTO.hx, -LEANTO.hz, 3.6], [LEANTO.hx, -LEANTO.hz, 3.6], [-LEANTO.hx, LEANTO.hz, 2.6], [LEANTO.hx, LEANTO.hz, 2.6]]) lt.add(box(0.22, h, 0.22, x, h / 2, z), 'R1', T);
  lt.add(box(LEANTO.hx * 2, 3.6, 0.15, 0, 1.8, -LEANTO.hz), 'F12', T);
  const roof = new THREE.BoxGeometry(LEANTO.hx * 2 + 0.6, 0.08, LEANTO.hz * 2 + 0.8);
  roof.rotateX(Math.atan2(1.0, LEANTO.hz * 2)).translate(0, 3.15, 0);
  lt.add(roof, 'R8', { tile: [3, 3] });
  if (lod === 0) lt.add(box(1.0, 0.8, 0.6, 1.2, 0.4, -LEANTO.hz + 0.6), 'R5', T); // an anvil block on its stump
  m.addModel(lt, mat4(LEANTO.x, lg, LEANTO.z, LEANTO.yaw));
}

/** The Cut's cribbing: log crib walls beside the track at both mouths (LANDMARKS 4.3). */
function cribbing(m: Model, track: Track, lod: number) {
  for (const c of CRIBS) {
    const g = ground(track, c.x, c.z, 2);
    const cm = new Model('crib');
    for (let l = 0; l < (lod === 0 ? 4 : 2); l++) cm.add(box(8, 0.5, 0.45, 0, 0.3 + l * (lod === 0 ? 0.75 : 1.5), 0), 'R1', T);
    for (const x of [-3.6, 0, 3.6]) cm.add(box(0.45, 3, 1.4, x, 1.5, 0), 'R2', T);
    m.addModel(cm, mat4(c.x, g - 0.3, c.z, c.yaw));
  }
}

// ---------------------------------------------------------------- the zones

/** The Mine zone at a level (0 or 1). */
export function mineModel(track: Track, lod: number) {
  const m = new Model(`mine${lod}`);
  // both portals: the east one faces back down the road, the west one ahead
  PORTAL.at.forEach((s, k) => m.addModel(tunnelPortal(PORTAL_TOP[k], lod), roadMatrix(track, s, k === 0 ? -1 : 1)));
  m.addModel(headframe(lod), mat4(HEADFRAME.x, ground(track, HEADFRAME.x, HEADFRAME.z, 3.5) - 0.2, HEADFRAME.z, HEADFRAME.yaw));
  m.addModel(hoistHouse(lod), mat4(HOIST.x, ground(track, HOIST.x, HOIST.z, 6) - 0.2, HOIST.z, HOIST.yaw));
  adit(m, track);
  oreRails(m, track);
  for (const c of CARTS) {
    const g = ground(track, c.x, c.z) + (c.tipped ? 0.1 : 0.16);
    const cart = oreCart();
    const mat = mat4(c.x, g, c.z, c.yaw);
    if (c.tipped) mat.multiply(new THREE.Matrix4().makeRotationX(1.35)).multiply(new THREE.Matrix4().makeTranslation(0, -0.15, -0.5));
    m.addModel(cart, mat);
  }
  tailingsChute(m, track, lod);
  yardDress(m, track, lod);
  cribbing(m, track, lod);
  for (const sp of lamps(track).slice(0, YARD_LAMP_S.length)) lampPost(m, sp.x, sp.y!, sp.z);
  // Tier 1b: the stamp mill with its terminal head, the tramway's towers, the loading terminal and the cables
  const mill = stampMill(lod);
  millHead(mill, lod);
  m.addModel(mill, mat4(MILL.x, millBase(track), MILL.z, MILL.yaw));
  const sup = tramSupports(track);
  for (const z of TRAM.towers) m.addModel(tramTower(lod), mat4(TRAM.x, track.terrainHeight(TRAM.x, z), z, Math.PI / 2));
  m.addModel(tramTerminal(lod), mat4(TRAM.x, ground(track, TRAM.x, TRAM.north, 2.6), TRAM.north));
  cables(m, sup, lod);
  return m;
}

/** The Tunnel zone: 52 sets, the bore shell, 18 lanterns. One level. */
export function tunnelModel(track: Track) {
  const m = new Model('tunnel');
  const set = tunnelSet();
  for (const s of SET_S) m.addModel(set, roadMatrix(track, s, 1));
  // the shell, every 8 m from portal to portal: lagging walls (R22 inside, R1 weathered boards behind) on the posts' outer
  // faces from below the road up to the caps, and three ceiling facets just above the caps
  const W = SET.half + 0.25, wallTop = SET.capUnder + 0.45, peak = 8.7, flat = 6.5;
  const prof: [number, number][] = [[-W, -1.5], [-W, wallTop], [-flat, peak], [flat, peak], [W, wallTop], [W, -1.5]];
  const pos: number[] = [], back: number[] = [];
  const quad = (arr: number[], a: number[], b: number[], c: number[], d: number[]) => arr.push(...a, ...b, ...c, ...a, ...c, ...d);
  const steps = Math.round((TUNNEL.to - TUNNEL.from) / 8);
  for (let k = 0; k < steps; k++) {
    const s0 = TUNNEL.from + ((TUNNEL.to - TUNNEL.from) * k) / steps, s1 = TUNNEL.from + ((TUNNEL.to - TUNNEL.from) * (k + 1)) / steps;
    const f0 = frameAt(track, s0), f1 = frameAt(track, s1);
    const at = (f: typeof f0, [lat, y]: [number, number]) => [f.x + f.rx * lat, f.y + y, f.z + f.rz * lat];
    for (let e = 0; e + 1 < prof.length; e++) {
      const p = prof[e], q = prof[e + 1];
      const a0 = at(f0, p), b0 = at(f0, q), a1 = at(f1, p), b1 = at(f1, q);
      // inside faces the road; the outside the other way
      quad(pos, a0, a1, b1, b0);
      quad(back, a0, b0, b1, a1);
    }
  }
  const geo = (arr: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    return g;
  };
  m.add(geo(pos), 'R22', { tile: [2, 2] });
  m.add(geo(back), 'R1', { tile: [4, 4] }); // the roof's outside: weathered boards, seen from the hill
  // the lanterns, on the posts at 5.2 m, both sides, every 24 m
  for (const s of LANTERN_S) {
    const f = frameAt(track, s);
    for (const side of [-1, 1]) {
      const o = (SET.half - SET.post - 0.25) * side, x = f.x + f.rx * o, z = f.z + f.rz * o, y = f.y + LANTERN_Y;
      m.add(lanternGeo(x, y - 0.3, z), 'F40', { glow: LAMP_GLOW });
      m.add(cyl(0.02, 0.24, 0.16, 4, x, y - 0.02, z), 'F31');
    }
  }
  return m;
}

export function extras(track: Track, ctx: ExtrasContext): CityExtra[] {
  if (!isSprint(track)) return [];
  return [buckets(track, ctx), deferZones('wildwest-mine-zones', ctx, [
    (): ZoneSpec => ({ id: 'wildwest-zone-mine', lods: [mineModel(track, 0), mineModel(track, 1)], near: NEAR.works, shadows: 'lod0' }),
    (): ZoneSpec => ({ id: 'wildwest-zone-tunnel', lods: [tunnelModel(track)], near: NEAR.always, shadows: 'lod0' }),
  ])];
}
