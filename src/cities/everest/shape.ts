// Shapes the Everest terrain takes from the roads: the road spine on the north side (ledges, the
// arete, the col), the Stairs' rib, the crevasse, the Sky Rift and the tarn's bay. Computed from the
// route plan, so road and land always agree. In the game these come from the route's points.
import { sprintTurtle, circuitTurtle } from './plan';
import { sprintY, STAIRS_FROM, RUNOFF_LEGS } from './profile';

const sp = sprintTurtle();
const ci = circuitTurtle();
const D = sp.t.dense;

function sub(from: number, to: number, every: number) {
  const out: [number, number, number][] = [];
  for (let s = from; s <= to; s += every) {
    const p = D[Math.min(D.length - 1, Math.round(s))];
    out.push([p.x, p.z, sprintY(p.s)]);
  }
  return out;
}

/** The north side's road, from just inside the cave mouth to past the run-off's end (x, z, y). */
const spinePts = sub(3640, 4308, 6);
{
  // the run-off, integrated as the Track builds it: curvature (1/km) and grade ramp linearly over
  // each leg from where the last one left them (at the road's end: the road's own, ~0 and 1/30)
  const last = D[D.length - 1];
  let a = last.a, x = last.x, z = last.z, y = sprintY(4308);
  let c = 0, g = (sprintY(4308) - sprintY(4278)) / 30, s = 0;
  for (const leg of RUNOFF_LEGS) {
    const c0 = c, g0 = g;
    for (let k = 1; k <= leg.len; k++) {
      const u = k / leg.len;
      a += (c0 + (leg.curv - c0) * u) / 1000; x += Math.cos(a); z += Math.sin(a); y += g0 + (leg.grade - g0) * u;
      if (++s % 6 === 0) spinePts.push([x, z, y]);
    }
    c = leg.curv; g = leg.grade;
  }
}
const FINISH = sp.t.marks.find((m) => m.name.startsWith('finish line'))!;
export const ROAD_SPINE = {
  pts: spinePts,
  minx: Math.min(...spinePts.map((p) => p[0])), maxx: Math.max(...spinePts.map((p) => p[0])),
  minz: Math.min(...spinePts.map((p) => p[1])), maxz: Math.max(...spinePts.map((p) => p[1])),
  /** 1 on the Roof Col (40 m shelves for the crowd and the gantry), 0 elsewhere */
  wideAt(x: number, z: number) {
    const d = Math.hypot(x - (FINISH.x - 2), z - (FINISH.z - 10));
    return 1 - Math.min(1, Math.max(0, (d - 35) / 40));
  },
};

/** The Stairs' road (x, z, y) every 6 m: the rib's ground is interpolated from it. */
export const STAIRS = { pts: sub(STAIRS_FROM - 30, 3262, 6) };

export interface Slot {
  /** the closed, rounded head */
  from: [number, number];
  /** the far end (open into a basin, or pinched out) */
  to: [number, number];
  /** half width (m) along the slot, t = 0 at the head, 1 at the far end */
  width: [number, number][];
  /** height of the slot's floor */
  floor: number;
}

const cv = sp.crevasse, sk = sp.sky;
/** The crevasse across the glacier: its head inside the detour's head bend, running west across the
 *  glide line into the glacier, where it pinches out. */
export const CREVASSE: Slot = {
  from: [cv.headCentre[0] + 4, cv.headCentre[1]],
  to: [cv.headCentre[0] - 360, cv.headCentre[1] - 14],
  width: [[0, 27], [0.25, 29], [0.6, 22], [1, 3]],
  floor: 98,
};
/** The Sky Rift: its head inside the Sky Ledge's head bend, running west under the glide and out
 *  into the Cwm, where it opens wide. Its floor is far under the cloud deck. */
const rdx = sk.lineCross[0] - sk.headCentre[0], rdz = sk.lineCross[1] - sk.headCentre[1];
const rl = Math.hypot(rdx, rdz);
export const SKY_RIFT: Slot = {
  from: [sk.headCentre[0] + 2 * rdx / rl, sk.headCentre[1] + 2 * rdz / rl],
  to: [sk.headCentre[0] + 420 * rdx / rl, sk.headCentre[1] + 420 * rdz / rl],
  width: [[0, 27], [0.3, 29], [0.55, 40], [1, 120]],
  floor: -220,
};
const tn = ci.tarn;
/** The tarn's bay: from the lake east under the Tarn Gate's glide to its head inside the detour. */
export const TARN_BAY: Slot = {
  from: [tn.headCentre[0] + 2, tn.headCentre[1]],
  to: [tn.headCentre[0] - 150, tn.headCentre[1]],
  width: [[0, 25], [0.5, 27], [1, 40]],
  floor: 0, // unused: the bay is shaped by the tarn's bowl
};
/** The Tarn Gate's run-out (review fixes, track): the strip under the glide from the bay's far
 *  shore towards the landing straight, kept below the valley floor so a diving glide (as the AI
 *  flies every glide) is not caught on the shore's lip short of the road. The west road runs due
 *  south here, so the strip is axis-aligned: x within `half` (+ `fade`) of the glide line, z from
 *  `z0` (inside the bay) to `z1` (full depth) fading out by `z2`, `drop` m under the floor. */
export const TARN_RUNOUT = {
  x: tn.lineCross[0] - 3, half: 16, fade: 10,
  z0: tn.lineCross[1] + 10, z1: tn.lineCross[1] + 46, z2: tn.lineTo[1] - 12,
  drop: 2.5,
};
export const PLAN = { sprint: sp, circuit: ci };
