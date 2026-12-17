// Plan-view layout of the Everest routes, built with the turtle. Exports the turtles so the
// terrain can be shaped around them, plus the named marks.
import { Turtle } from './turtle';

/** Detour round the head of a slot (crevasse / rift / bay) that crosses the line of travel, as the
 *  coast's gorgeDetour: off the line with a quarter turn, along the near rim, round the head, back
 *  along the far rim, and a quarter turn back onto the same line. side +1 = detour to the right. */
export function slotDetour(t: Turtle, side: 1 | -1, turn: number, rim: number, head: number, name: string) {
  const before = t.here();
  t.mark(`${name} detour from`);
  t.T(90 * side, turn).S(rim, 30).T(-180 * side, head, 10).S(rim, 30).T(90 * side, turn);
  t.mark(`${name} detour to`);
  const after = t.here();
  const ux = Math.cos(before.a), uz = Math.sin(before.a);
  const rx = -uz * side, rz = ux * side; // unit vector towards the detour side
  const off = turn + rim, along = turn + head;
  return {
    // the glide: straight along the line, launching 14 m before the detour and landing 24 m after it
    launch: [before.x - ux * 14, before.z - uz * 14] as [number, number],
    land: [after.x + ux * 24, after.z + uz * 24] as [number, number],
    /** centre of the head bend: the slot's closed end lies inside it */
    headCentre: [before.x + rx * off + ux * along, before.z + rz * off + uz * along] as [number, number],
    /** where the slot's axis crosses the line of travel */
    lineCross: [before.x + ux * along, before.z + uz * along] as [number, number],
    /** unit vector from the line towards the head */
    toHead: [rx, rz] as [number, number],
    lineFrom: [before.x, before.z] as [number, number],
    lineTo: [after.x, after.z] as [number, number],
    heading: before.a,
    headR: head,
  };
}

export type Detour = ReturnType<typeof slotDetour>;

/** The Yak Bends, shared by both routes: from the T1 exit (heading -35) a left, a right and a left
 *  onto the base-camp straight (heading -90). Every arc is R 60 (review fix P1: the 95-degree right
 *  at R 50 threw cars into its outside wall); the free straights are solved so the bends end on the
 *  base-camp straight's x (197.5), the Moraine Kicker's lip keeps its z and every metre of road
 *  after them keeps its s (see DECISIONS, 'Review fixes: track'). */
export const YAK = {
  /** from the T1 exit to the first left (was 60) */
  lead: 33.936,
  /** the straights between the arcs: the second, out of the right, is the long one (were 25, 25) */
  legs: [16.077, 35] as const,
  /** the three arcs' radii (were 55, 50, 60) */
  R: [60, 60, 60] as const,
  /** from the last left to 'base camp from' on the sprint (was 80) */
  campRun: 81.861,
};
export function yakBends(t: Turtle) {
  t.S(YAK.lead).mark('Yak Bends from');
  t.T(-75, YAK.R[0]).S(YAK.legs[0]).T(95, YAK.R[1], 14).S(YAK.legs[1]).T(-75, YAK.R[2]);
  t.mark('Yak Bends to');
}

/** The sprint: Windhorse Ascent. Monastery -> base camp -> glacier -> the Stairs -> the Blue
 *  Cathedral -> Sky Gate -> Roof Col. */
export function sprintTurtle() {
  const t = new Turtle(0, 60, -90);
  t.mark('route start');
  t.S(36, 36).mark('grid front row');
  t.S(120).mark('white stupa abeam (right)');
  t.S(360).mark('T1 braking board');
  t.T(55, 80).mark('T1 exit');
  yakBends(t);
  t.S(YAK.campRun).mark('base camp from');
  t.S(300).mark('Moraine Kicker lip');
  t.S(110).mark('kicker landing');
  // glacier run on the east margin of the glacier: sweepers between the valley wall and the ice pinnacles
  t.T(-22, 230).S(90).T(34, 180).S(110).T(-12, 220);
  t.S(50).mark('Crevasse Gate run-up');
  const crevasse = slotDetour(t, 1, 30, 50, 45, 'Crevasse');
  t.S(60).mark('the Stairs from');
  // the Stairs: a zig-zag up the rib east of the icefall, legs 25 degrees off the contours
  t.T(65, 60).S(160).mark('hairpin 1 (left)');
  t.T(-130, 24, 8).S(170).mark('hairpin 2 (right)');
  t.T(130, 24, 8).S(170).mark('hairpin 3 (left)');
  t.T(-130, 24, 8).S(100).T(65, 60);
  t.mark('the Stairs to');
  t.S(40).mark('portal');
  t.S(70).mark('the Blue Cathedral from');
  t.T(-28, 120).S(50).T(40, 110).S(40).T(-22, 160);
  t.mark('the Blue Cathedral to');
  t.S(50).mark('cave mouth arch');
  t.S(10).mark('Sky Gate lip region');
  const sky = slotDetour(t, 1, 32, 60, 48, 'Sky');
  t.S(50).T(14, 200).S(40).T(-10, 220);
  t.S(60).mark('finish line (Roof Col)');
  t.S(30).mark('route end (raceEnd)');
  return { t, crevasse, sky };
}

/** The circuit: Base Camp Circuit. Anticlockwise round the base-camp basin: the base-camp straight
 *  and the Moraine Kicker, the Snout Hairpin under the glacier's ice cliff, down the west side past
 *  the turquoise tarn (the Tarn Gate glides across its bay), the Mani Sweep, the Yak Bends. */
export function circuitTurtle() {
  // the circuit shares the sprint's base-camp straight (x 197.5), the Moraine Kicker and the Yak Bends;
  // the Mani Sweep ends exactly on the sprint's T1 exit, heading -35 degrees
  const sprint = sprintTurtle().t;
  const join = sprint.marks.find((m) => m.name === 'T1 exit')!;
  const kick = sprint.marks.find((m) => m.name === 'Moraine Kicker lip')!;
  const t = new Turtle(kick.x, -960, -90);
  t.mark('start/finish line');
  t.S(-960 - kick.z).mark('Moraine Kicker lip');
  t.S(110).mark('kicker landing');
  t.S(40).mark('Snout Hairpin from');
  t.T(-180, 50, 8).mark('Snout Hairpin to');
  // across to the west side: a right-left S
  const R1 = 90;
  const sweepR = 60;
  const lx = Math.sin(join.a), lz = -Math.cos(join.a); // left of the join heading
  const cx = join.x + sweepR * lx, cz = join.z + sweepR * lz; // the sweep's centre
  const xLine = cx - sweepR; // heading south, the centre is due east of the sweep's start
  const shift = t.x - xLine;
  const L = (shift - 2 * R1 * (1 - Math.cos((50 * Math.PI) / 180))) / Math.sin((50 * Math.PI) / 180);
  t.S(30).T(50, R1).S(L).T(-50, R1).mark('west road');
  t.S(80).mark('Tarn Gate run-up');
  const tarn = slotDetour(t, -1, 28, 40, 42, 'Tarn');
  t.S(cz - t.z, 40).mark('Mani Sweep from');
  t.T(-125, sweepR, 10).mark('Mani Sweep to (sprint T1 exit)');
  // now the sprint's road exactly
  yakBends(t);
  t.S(t.z - -960, 40);
  t.mark('lap end');
  return { t, tarn, check: { cx, cz, xLine } };
}
