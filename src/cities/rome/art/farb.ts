// Tier 1b far masses (CITY.md 15.9 item 5; LANDMARKS 4.6): the cathedral's facade with its line of 15
// colossal statues at FAR_AT.lateran, turned to face the city (LAYOUT 4.4 sees it to the ESE), and the
// great baths' ruined brick masses with their arched openings and the caldarium's broken drum, moved
// south-east of FAR_AT.caracalla (only 248 m from the sprint's run-off there) to keep 290 m from both
// corridors. One part of the far group: one level, no shadow. Both are generic far shapes. They
// replace far.ts's two stand-ins in FAR_SPOTS (the dome at FAR_AT.lateran and the one at (730, 1340)).

import type { GroupPart, PartContext } from './groups';
import { FAR_AT } from '../places';
import { campanile, lowGround } from './far';
import { Kit, THREE, archOutline, face, gableRoof, kitGeometry, cyl } from './geo';
import { boxR, fanTo, qd } from './g3b';

type Land = PartContext['land'];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const hash = (i: number) => { const s = Math.sin(i * 57.3 + 11.1) * 43758.5453; return s - Math.floor(s); };

/** a dark arched opening on a face: width w, from y0, springing at ys, at local x on the plane z = zf,
 *  facing +z (dir 1) or -z (dir -1) */
function darkArch(k: Kit, x: number, zf: number, w: number, y0: number, ys: number, dir: 1 | -1, glow = 0) {
  const g = face(archOutline(w, y0, ys, 4));
  if (dir < 0) g.rotateY(Math.PI);
  k.add(g.translate(x, 0, zf + dir * 0.12), 'dark', '#ffffff', glow);
}
/** the same on a face of constant x (facing +x or -x), centred at local z */
function darkArchX(k: Kit, xf: number, z: number, w: number, y0: number, ys: number, dir: 1 | -1) {
  const g = face(archOutline(w, y0, ys, 4)).rotateY(dir * Math.PI / 2);
  k.add(g.translate(xf + dir * 0.12, 0, z), 'dark');
}

// ---------- the cathedral (FAR_AT.lateran) ----------

/** the facade's yaw: local +z (its front) faces the amphitheatre, the city's heart */
export const LATERAN_YAW = Math.atan2(563.6 - FAR_AT.lateran.x, 419.4 - FAR_AT.lateran.z);

function lateran(k: Kit, land: Land) {
  const { x, z } = FAR_AT.lateran;
  const y0 = land.height(x, z), foot = y0 - lowGround(land, x, z, 70, 70, LATERAN_YAW, 4) + 1;
  const c = new Kit('lateran');
  const st = '#ece2cc', trav = '#e4d8bc';
  // the facade block: 70 m wide, 8 m deep, to the balustrade at 36.5
  boxR(c, -35, 35, 0, 8, -foot, [36.5, 36.5, 36.5, 36.5], 'trav', st, 0.4);
  // the giant order: six pilasters, the entablature, five bays of two tiers of dark loggia arches
  for (const px of [-33.2, -20.5, -7, 7, 20.5, 33.2]) boxR(c, px - 1.2, px + 1.2, 8, 8.9, 0, [31, 31, 31, 31], 'trav', trav, 0.4, [0]);
  boxR(c, -35.6, 35.6, 8, 9.3, 31, [34, 34, 34, 34], 'trav', '#e9dfc8', 0.4, [0]);
  for (const [bx, w] of [[-26.9, 9], [-13.8, 9], [0, 10.5], [13.8, 9], [26.9, 9]] as [number, number][]) {
    darkArch(c, bx, 8, w * 0.72, 1, 10, 1, 0.3);
    darkArch(c, bx, 8, w * 0.72, 16.5, 24, 1, 0.3);
  }
  // the central pediment over the middle bay
  c.add(fanTo([V(-8, 34, 9.3), V(8, 34, 9.3), V(0, 39.5, 9.3)], [0, 0, 1]), 'trav', trav, 0.4);
  qd(c, V(-8.6, 34, 9.6), V(0, 39.9, 9.6), V(0, 39.9, 7), V(-8.6, 34, 7), [-0.54, 0.84, 0], 'trav', trav, 0.4);
  qd(c, V(8.6, 34, 9.6), V(0, 39.9, 9.6), V(0, 39.9, 7), V(8.6, 34, 7), [0.54, 0.84, 0], 'trav', trav, 0.4);
  // the 15 colossal statues on the balustrade (the middle one over the pediment's apex, higher)
  for (let i = 0; i < 15; i++) {
    const sx = -33 + (66 * i) / 14, mid = i === 7;
    const yb = mid ? 39.9 : 36.5, h = 5.8 + hash(i) * 0.6;
    boxR(c, sx - 0.65, sx + 0.65, 6.2, 7.5, yb, [yb + h, yb + h, yb + h, yb + h], 'marble', '#eeeae0', 0.3);
  }
  // the nave, the transept and the apse behind; the twin bell towers at the transept's end
  boxR(c, -22, 22, -95, 0, -foot, [30, 30, 30, 30], 'stucco', '#e2d3b4', 0, [2]);
  c.add(gableRoof(95, 44, 8, 0, 30, 0, 0.3).rotateY(Math.PI / 2).translate(0, 0, -47.5), 'tiles');
  boxR(c, -48, 48, -82, -62, -foot, [32, 32, 32, 32], 'stucco', '#e2d3b4');
  c.add(cyl(18, 18, 26 + foot, 8, 0, -foot, -95, true, Math.PI / 2, Math.PI), 'stucco', '#dccdae');
  for (const sx of [-1, 1]) campanile(c, sx * 40, 32, -62, 30, 7, false, 0);
  c.place(x, y0, z, LATERAN_YAW);
  k.take(c);
}

// ---------- the great baths ----------

/** where the baths stand (moved from FAR_AT.caracalla) and their yaw (layout rot 0.5) */
export const BATHS = { x: 760, z: 1400, yaw: -0.5 };

function baths(k: Kit, land: Land) {
  const { x, z, yaw } = BATHS;
  const y0 = land.height(x, z), foot = y0 - lowGround(land, x, z, 90, 60, yaw, 4) + 1;
  const b = new Kit('baths');
  const brick = '#b87250', dk = '#a4623f';
  // ragged brick wall masses [x0, x1, z0, z1, four top heights, arches on the long faces]
  const masses: [number, number, number, number, number[], number][] = [
    [-40, 40, -13, -7, [34, 31, 33, 30], 3],     // the great hall's north wall
    [-40, 40, 7, 13, [29, 33, 27, 31], 3],       // its south wall
    [-74, -50, -18, 12, [30, 26, 22, 28], 2],    // the west wing
    [50, 74, -18, 12, [27, 31, 29, 24], 2],      // the east wing
    [-85, -55, 28, 34, [22, 17, 19, 23], 2],     // the west palaestra
    [55, 85, 28, 34, [18, 23, 21, 16], 2],       // the east palaestra
    [-46, 46, -44, -40, [24, 20, 23, 21], 5],    // the natatio's back wall with its niches
  ];
  masses.forEach(([x0, x1, z0, z1, tops, n], m) => {
    boxR(b, x0, x1, z0, z1, -foot, tops, 'brick', m % 2 ? dk : brick);
    const low = Math.min(...tops), w = (x1 - x0) / n, d = z1 - z0;
    const aw = Math.min(w * 0.55, 12), ys = Math.min(low - aw / 2 - 3, m < 2 ? 16 : 10);
    for (let i = 0; i < n; i++) {
      const ax = x0 + w * (i + 0.5);
      darkArch(b, ax, z1, aw, 0, ys, 1);
      darkArch(b, ax, z0, aw, 0, ys, -1);
    }
    // the wings: arches on their ends too
    if (d > 20) for (const [xf, dir] of [[x0, -1], [x1, 1]] as [number, 1 | -1][]) darkArchX(b, xf, (z0 + z1) / 2, 9, 0, 9, dir);
  });
  // the caldarium's broken drum south of the hall: 260 degrees of wall standing, ragged
  {
    const R = 17, Tn = 2.5, cz = 40, segs = 12, p0 = 0.6, p1 = 0.6 + (260 / 180) * Math.PI;
    const ht = (i: number) => 22 + 8 * Math.sin((i / segs) * Math.PI) + hash(i) * 3;
    const P = (r: number, p: number, y: number) => V(r * Math.cos(p), y, cz + r * Math.sin(p));
    for (let i = 0; i < segs; i++) {
      const pa = p0 + ((p1 - p0) * i) / segs, pb = p0 + ((p1 - p0) * (i + 1)) / segs, pm = (pa + pb) / 2;
      const ya = ht(i), yb = ht(i + 1);
      qd(b, P(R + Tn, pa, -foot), P(R + Tn, pb, -foot), P(R + Tn, pb, yb), P(R + Tn, pa, ya), [Math.cos(pm), 0, Math.sin(pm)], 'brick', brick);
      qd(b, P(R, pa, -foot), P(R, pb, -foot), P(R, pb, yb), P(R, pa, ya), [-Math.cos(pm), 0, -Math.sin(pm)], 'brick', dk);
      qd(b, P(R, pa, ya), P(R, pb, yb), P(R + Tn, pb, yb), P(R + Tn, pa, ya), [0, 1, 0], 'brick', dk);
      // a tall dark window in every other bay of the drum
      if (i % 2 === 1) {
        const r = R + Tn + 0.12, w = 0.11, yA = 8, yB = 17;
        qd(b, P(r, pm - w, yA), P(r, pm + w, yA), P(r, pm + w, yB), P(r, pm - w, yB), [Math.cos(pm), 0, Math.sin(pm)], 'dark');
      }
    }
    for (const [p, ya, s] of [[p0, ht(0), -1], [p1, ht(segs), 1]] as [number, number, number][]) {
      qd(b, P(R, p, -foot), P(R + Tn, p, -foot), P(R + Tn, p, ya), P(R, p, ya), [s * -Math.sin(p), 0, s * Math.cos(p)], 'brick', dk);
    }
  }
  b.place(x, y0, z, yaw);
  k.take(b);
}

/** both masses as one kit */
export function farbKit(land: Land): Kit {
  const k = new Kit('farb');
  lateran(k, land);
  baths(k, land);
  return k;
}

export function parts(): GroupPart[] {
  return [{
    group: 'far',
    name: 'far-lateran-baths',
    shadow: false,
    build(lod, ctx) {
      return lod === 0 ? kitGeometry(farbKit(ctx.land)) : null;
    },
  }];
}
