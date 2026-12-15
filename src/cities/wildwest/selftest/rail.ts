// The railway's checks (CITY.md §15.3, P4's rows), run by tests/cities/wildwest.test.ts: the zones under
// their ceilings, the footprints, the Washout's span, the Mail's driver, and §9.6's beats in a real race
// (the critic's method, critic/train.ts: the AI pilot on the real physics, the chase camera's field of view).
// docs/cities/wildwest/scripts/train-beats.ts runs the same race at three pilot skills and prints it.

import { expect } from 'vitest';
import type { Track } from '../../../world/track';
import { CARS as CAR_DEFS, CAR_BY_ID } from '../../../car/carDefs';
import { Race, type EventDef } from '../../../game/race';
import { AIDriver, PILOT } from '../../../game/ai';
import { mulberry32 } from '../../../core/rng';
import { placeProps } from '../../../world/propsLayout';
import { PROP_SIZE } from '../props';
import { corridorGap } from '../fixed/util';
import * as rail from '../fixed/rail';
import {
  washModel, sundownTrestleModel, mailTriangles, ribbonModels, MailDriver, mailTarget, focusProgress, MAIL_DRIVE,
  CARS, CAR_BACK, TRAIN_LENGTH, telegraphPole, idlerModel, idlerSteam, IDLER_CHUNK, RAIL_NEAR,
} from '../art/rail';
import { LINE_CUM as CUM } from '../fixed/rail';
import { tracks } from './routes';

const sprint = () => tracks()['wildwest-sundown'];
const loop = () => tracks()['wildwest-goldspur'];

/** The declared footprints that placeProps keeps, by kind and position. */
export function survivors(track: Track, declared: { kind: string; x: number; z: number }[]) {
  const key = (p: { kind: string; x: number; z: number }) => `${p.kind}@${p.x.toFixed(3)},${p.z.toFixed(3)}`;
  const have = new Set(placeProps(track).map(key));
  return declared.filter((p) => !have.has(key(p)));
}

/** The line metre where the railway passes over the road at the Washout (s 870). */
export function washoutCrossing(track: Track) {
  const i = Math.round(870 / track.ds);
  let best = { d: Infinity, m: 0 };
  for (let m = 400; m < 1100; m += 0.5) {
    const p = rail.railAt(m);
    const d = Math.hypot(p.x - track.x[i], p.z - track.z[i]);
    if (d < best.d) best = { d, m };
  }
  return best.m;
}

export interface Beats {
  finish: number;
  /** at p 870: the train's position, its target, and the road's line metre */
  washout: { pos: number; target: number; road: number; underCoaches: boolean };
  glide: { time: number; inFrame169: number; inFrame43: number; aheadMin: number; aheadMax: number; angles: number[] };
  /** at p 2,484: the train's position less its target */
  landing: number;
  lines: string[];
}

/** The critic's method: the real race with the player on the AI pilot (gates on: they launch for free, and
 *  the pilot fires its nitro as its drifts fill the bar), the Mail driven by MailDriver from the focus car, and
 *  where the locomotive sits in the chase camera's frame (camera.ts: fov 60 + 0.15 × min(speed, 90) + 9 while
 *  gliding) while the car glides. The drivers draw on Math.random (ai.ts), so it runs on `seed`: the same
 *  race every time. */
export function runBeats(track: Track, skill = 1, seed = 1): Beats {
  const random = Math.random;
  Math.random = mulberry32(seed);
  try {
    return beatsRace(track, skill);
  } finally {
    Math.random = random;
  }
}

function beatsRace(track: Track, skill: number): Beats {
  const def = { id: 'test', name: 'Test', type: 'sprint', route: track.def.id, laps: 1, sweep: { from: 18.55, to: 19.15 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' } as unknown as EventDef;
  const race = new Race(def, track);
  race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#d9342b', null, 5);
  for (let k = 0; k < 5; k++) race.addRacer('r' + k, 'r' + k, CAR_DEFS[k % CAR_DEFS.length], undefined, '#888', { id: 'r' + k, name: 'r' + k, skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
  const pilot = new AIDriver(race.player.car, track, skill < 1 ? { ...PILOT, skill } as typeof PILOT : PILOT);
  pilot.useGates = true;
  race.player.car.holoSolid = false;
  race.autopilot = pilot;
  const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  const driver = new MailDriver();
  const road = washoutCrossing(track);
  // "the coaches over the road": any car behind the tender (both coaches and the caboose), as the critic's
  // critic/washout.ts counts them
  const coachFront = CAR_BACK[2] - CARS[2].front, coachBack = TRAIN_LENGTH;
  const out: Beats = { finish: 0, washout: { pos: 0, target: 0, road, underCoaches: false }, glide: { time: 0, inFrame169: 0, inFrame43: 0, aheadMin: Infinity, aheadMax: -Infinity, angles: [] }, landing: NaN, lines: [] };
  let gliding = false, lastT = 0, wash = false, land = false, glideT0 = 0;
  const loco = { x: 0, y: 0, z: 0, dx: 0, dz: 0, seg: 0 };
  while (race.state !== 'finished' && race.time < 200) {
    race.step(noInput);
    const dt = race.time - lastT;
    lastT = race.time;
    // the gorge gate's glide only: the player's ramp flights send glideStart and glideEnd too
    for (const e of race.events) {
      if (e.type === 'launch' && e.racer === 'player' && e.via === 'gate') { gliding = true; glideT0 = race.time; }
      if (e.type === 'glideEnd') gliding = false;
    }
    const c = race.player.car;
    const p = focusProgress(track, c.x, c.y, c.z);
    driver.update(race.time, p);
    if (!wash && p >= 870) {
      wash = true;
      const under = driver.pos - road;
      out.washout = { pos: driver.pos, target: mailTarget(p), road, underCoaches: under >= coachFront && under <= coachBack };
      out.lines.push(`  p 870 at ${race.time.toFixed(1)} s: target ${mailTarget(p).toFixed(0)}, loco ${driver.pos.toFixed(0)}; the road (line metre ${road.toFixed(0)}) is ${under.toFixed(0)} m behind the loco's front (the cars behind the tender: ${coachFront.toFixed(1)}–${coachBack.toFixed(1)})`);
    }
    if (!land && p >= 2484) {
      land = true;
      out.landing = driver.pos - mailTarget(p);
      out.lines.push(`  p 2484 at ${race.time.toFixed(1)} s: target ${mailTarget(p).toFixed(0)}, loco ${driver.pos.toFixed(0)} (${out.landing.toFixed(0)} m), ${driver.v.toFixed(1)} m/s`);
    }
    if (gliding) {
      rail.railAt(driver.pos, loco);
      const fx = Math.sin(c.heading), fz = Math.cos(c.heading);
      const rx = loco.x - c.x, rz = loco.z - c.z;
      const a = (Math.atan2(fx * rz - fz * rx, fx * rx + fz * rz) * 180) / Math.PI;
      const vf = 60 + 0.15 * Math.min(c.speed, 90) + 9;
      const h169 = (Math.atan(Math.tan(((vf / 2) * Math.PI) / 180) * 16 / 9) * 180) / Math.PI;
      const h43 = (Math.atan(Math.tan(((vf / 2) * Math.PI) / 180) * 4 / 3) * 180) / Math.PI;
      const ahead = Math.cos((a * Math.PI) / 180) * Math.hypot(rx, rz);
      const g = out.glide;
      g.time += dt;
      if (Math.abs(a) < h169) g.inFrame169 += dt;
      if (Math.abs(a) < h43) g.inFrame43 += dt;
      g.aheadMin = Math.min(g.aheadMin, ahead);
      g.aheadMax = Math.max(g.aheadMax, ahead);
      g.angles.push(a);
      if (Math.floor((race.time - glideT0) / 0.5) !== Math.floor((race.time - glideT0 - dt) / 0.5)) {
        out.lines.push(`  glide +${(race.time - glideT0).toFixed(1)} s: p ${p.toFixed(0)}, loco ${a.toFixed(0)}° (half fov ${h169.toFixed(0)}° / ${h43.toFixed(0)}°), ${ahead.toFixed(0)} m ahead, ${driver.v.toFixed(1)} m/s (car ${c.speed.toFixed(1)} m/s)`);
      }
    }
  }
  out.finish = race.time;
  return out;
}

export const TESTS: [string, () => void][] = [
  ['the railway\'s zones and the Mail are under their ceilings (§9.3)', () => {
    const t = sprint();
    expect(washModel(t, 0).triangles()).toBeLessThanOrEqual(3700);
    expect(washModel(t, 1).triangles()).toBeLessThanOrEqual(2300);
    expect(sundownTrestleModel(t, 0).triangles()).toBeLessThanOrEqual(7204);
    expect(sundownTrestleModel(t, 1).triangles()).toBeLessThanOrEqual(4020);
    expect(mailTriangles(0)).toBeLessThanOrEqual(5588);
    expect(mailTriangles(1)).toBeLessThanOrEqual(3188);
    expect(CARS.reduce((n, c) => n + c.wheels.length, 0)).toBe(40);
    expect(TRAIN_LENGTH).toBeGreaterThan(55);
    expect(TRAIN_LENGTH).toBeLessThan(60);
    // the ribbon leaves the trestles to their decks
    const [near] = ribbonModels(rail.LINE_CUM[rail.SUNDOWN_TRESTLE.seg] + 5, rail.LINE_CUM[rail.SUNDOWN_TRESTLE.seg + 1] - 5);
    expect(near.parts.length).toBe(0);
  }],
  ['the trestles: 22 bents rim to rim, caps at 149.2, the tallest 74.7 m; the Washout clears the road by 10.5 m', () => {
    const t = sprint();
    const b = rail.sundownBents(t);
    expect(b.length).toBe(22);
    expect(b[0].cap).toBeCloseTo(149.2, 5);
    expect(Math.max(...b.map((x) => x.h))).toBeCloseTo(74.7, 0);
    // check-world's beam rule for a span that isn't an arch prop
    expect(rail.washoutSpan(t)).toBeGreaterThanOrEqual(6.5);
    expect(rail.washoutSpan(t)).toBeCloseTo(10.5, 0);
    expect(rail.washoutBents(t).filter((x) => x.pier).length).toBe(4);
  }],
  ['every footprint has a size and survives placeProps on the sprint; the loop builds none', () => {
    const t = sprint();
    const f = rail.fixed(t);
    expect(f.length).toBeGreaterThan(100);
    for (const p of f) {
      expect(PROP_SIZE[p.kind], p.kind).toBeDefined();
      expect(p.arch).toBeUndefined();
      if (!p.water) expect(corridorGap(t, p.x, p.z, p.radius ?? 0), `${p.kind} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(survivors(t, f)).toEqual([]);
    // the bents' feet in the river stand in the water, as their footprints say
    expect(f.filter((p) => p.water).length).toBeGreaterThan(10);
    // the loop builds only the line's own: the telegraph poles and the idling engine
    const lf = rail.fixed(loop());
    expect(lf.every((p) => p.kind === 'ww-telegraph' || p.kind === 'ww-idler')).toBe(true);
    expect(lf.length).toBe(f.filter((p) => p.kind === 'ww-telegraph' || p.kind === 'ww-idler').length);
    for (const p of lf) expect(corridorGap(loop(), p.x, p.z, p.radius ?? 0)).toBeGreaterThanOrEqual(4.5);
    expect(survivors(loop(), lf)).toEqual([]);
    // one light: the idling engine's headlamp
    expect(rail.lights(t).map((l) => l.kind)).toEqual(['lantern']);
  }],
  ['the telegraph: about 86 poles of 72 triangles every 50 m, away from the road, none on a trestle (LANDMARKS 4.5)', () => {
    const poles = rail.telegraphPoles();
    expect(poles.length).toBeGreaterThanOrEqual(80);
    expect(poles.length).toBeLessThanOrEqual(86);
    expect(telegraphPole().triangles()).toBe(72);
    for (const p of poles) {
      const q = rail.railAt(p.m);
      expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeCloseTo(rail.poleOff(p.x, p.side), 3);
      // clear of the depot's siding (z -241) and the idling engine on it
      if (Math.abs(p.x - rail.IDLER.x) < 45) expect(Math.abs(p.z - rail.IDLER.z)).toBeGreaterThan(3);
      for (const v of [p.m - 4, p.m, p.m + 4]) expect(rail.LINE[rail.railAt(v).seg].kind).not.toBe('trestle');
      // on the side away from the sprint's road: the mirrored spot would be nearer it
      const mx = 2 * q.x - p.x, mz = 2 * q.z - p.z;
      expect(corridorGap(sprint(), p.x, p.z), `pole at line metre ${p.m}`).toBeGreaterThan(corridorGap(sprint(), mx, mz));
      expect(corridorGap(sprint(), p.x, p.z)).toBeGreaterThan(30);
      expect(corridorGap(loop(), p.x, p.z)).toBeGreaterThan(30);
    }
    // the wires break over both trestles and at the end
    expect(poles.filter((p) => !p.wired).length).toBe(3);
  }],
  ['the idling engine: the loco and tender at LOD1 on the siding, in the depot\'s ribbon chunk (§9.6)', () => {
    const t = sprint();
    expect(idlerModel(t).triangles()).toBeLessThanOrEqual(1472);
    expect((CAR_BACK[1] - CARS[1].back) / 2).toBeCloseTo(rail.IDLER.half, 6);
    // the chunk holding x 150 is the depot's
    const L = rail.LINE_ZERO - (rail.IDLER.x - 100);
    expect(L).toBeGreaterThanOrEqual(IDLER_CHUNK);
    expect(L).toBeLessThan(IDLER_CHUNK + 1000);
    expect(CUM[CUM.length - 1]).toBeGreaterThan(IDLER_CHUNK);
    // the steam rises from its stack, over the siding
    const st = idlerSteam(t);
    expect(st.z).toBe(rail.IDLER.z);
    expect(st.y - rail.sidingRail(t)).toBeCloseTo(4.2, 6);
    expect(RAIL_NEAR).toBe(400);
  }],
  ['the line: metre 0 at x +100, and the train never comes within 30 m of a corridor except over the Washout', () => {
    const p = rail.railAt(0);
    expect(p.x).toBeCloseTo(100, 6);
    expect(p.dx).toBeLessThan(0); // line metres increase westward
    for (const t of [sprint(), loop()]) {
      for (let m = -100; m < 3500; m += 4) {
        const q = rail.railAt(m);
        if (q.seg === rail.WASHOUT.seg) continue;
        expect(corridorGap(t, q.x, q.z, 2), `${t.def.id} line metre ${m}`).toBeGreaterThan(30);
      }
    }
  }],
  ['the driver: its table, 48 m/s, +3.5 / -2.5 m/s², no reverse, snaps, and progress along the glide', () => {
    expect(mailTarget(870)).toBe(745);
    expect(mailTarget(2080)).toBe(1800);
    expect(mailTarget(0)).toBe(0);
    expect(mailTarget(5000)).toBe(MAIL_DRIVE.waterStop);
    const d = new MailDriver();
    d.update(0, 0);
    let t = 0, v = 0, pos = 0;
    // a target running away (p rising 60 m/s, on the road before the gorge): accelerate at 3.5, never past 48
    let p = 0;
    for (let k = 0; k < 60 * 33; k++) {
      t += 1 / 60;
      p += 1;
      d.update(t, p);
      expect(d.v).toBeLessThanOrEqual(48 + 1e-9);
      expect(d.v - v).toBeLessThanOrEqual((2 * 3.5) / 60 + 1e-9); // a frame may hold two fixed steps
      expect(d.v).toBeLessThanOrEqual(3.5 * t + 1e-6);
      expect(d.pos).toBeGreaterThanOrEqual(pos);
      v = d.v; pos = d.pos;
    }
    expect(d.v).toBeCloseTo(48, 6);
    // the focus stops: the train closes on its target braking at 2.5 at most, and never reverses
    for (let k = 0; k < 60 * 40; k++) {
      t += 1 / 60;
      d.update(t, p);
      expect(v - d.v).toBeLessThanOrEqual((2 * 2.5) / 60 + 1e-9);
      expect(d.v).toBeGreaterThanOrEqual(0);
      expect(d.pos).toBeGreaterThanOrEqual(pos - 1e-9);
      v = d.v; pos = d.pos;
    }
    // a 200 m drop in p snaps it to its target; so does a 2 s jump in the clock
    expect(d.v).toBe(0); // stopped (past its target: it brakes gently and never backs up)
    const snaps = d.snaps;
    d.update(t + 1 / 60, p - 250);
    expect(d.snaps).toBe(snaps + 1);
    expect(d.pos).toBeCloseTo(mailTarget(p - 250), 6);
    d.update(t + 5, p - 240);
    expect(d.snaps).toBe(snaps + 2);
    // a 150 m drop doesn't
    d.update(t + 5 + 1 / 60, p - 390);
    expect(d.snaps).toBe(snaps + 2);
    // a focus point 6 m above the gate's midpoint is half way along the glide
    const s = sprint(), g = s.gates[0];
    const mx = (g.start[0] + g.target[0]) / 2, mz = (g.start[2] + g.target[2]) / 2, my = (g.start[1] + g.target[1]) / 2 + 6;
    expect(focusProgress(s, mx, my, mz)).toBeCloseTo(2282, 0);
    // on the road it is the road's s
    const i = Math.round(1500 / s.ds);
    expect(focusProgress(s, s.x[i], s.y[i] + 1, s.z[i])).toBeCloseTo(1500, 0);
  }],
  ['a snap mid-route (a capture script\'s placement) starts the train at its target\'s pace, not from a standstill', () => {
    const d = new MailDriver();
    d.update(0, 1900); // first call: a snap
    const t0 = d.target;
    d.update(1 / 30, 1900 + 35 / 30); // the car at 35 m/s
    expect(d.v).toBeGreaterThan(20);
    expect(d.v).toBeLessThanOrEqual(MAIL_DRIVE.cap);
    expect(d.pos).toBeGreaterThan(t0);
    // at the platform (a race's start) it still pulls away from rest
    const e = new MailDriver();
    e.update(0, 0);
    e.update(1 / 30, 1);
    expect(e.v).toBeLessThanOrEqual(3.5 / 30 * 2 + 1e-9);
  }],
  ['§9.6\'s beats with the AI pilot (skill 1): coaches over the road at s 870, the loco 30-75 m ahead and in frame through the glide, near its target at s 2,484', () => {
    const b = runBeats(sprint(), 1);
    expect(b.finish).toBeLessThan(110);
    expect(b.washout.underCoaches, b.lines.join('\n')).toBe(true);
    expect(Math.abs(b.washout.pos - b.washout.target)).toBeLessThan(20);
    // a clean glide over the gorge: on the merged flight the pilot glides at its launch speed, then dives
    // from a third of the line, across in ~5.3 s (main's pilot dived at once, 3.8 s; the critic's glide was
    // 6.8 s at 121 km/h); §9.6's beat is the loco in frame for the whole glide
    expect(b.glide.time).toBeGreaterThan(3);
    expect(b.glide.aheadMin, b.lines.join('\n')).toBeGreaterThanOrEqual(30);
    expect(b.glide.aheadMax, b.lines.join('\n')).toBeLessThanOrEqual(75);
    // in the 16:9 frame for at least 95 % of the glide (the critic's 6.5 s of a 6.8 s glide)
    expect(b.glide.inFrame169 / b.glide.time, b.lines.join('\n')).toBeGreaterThanOrEqual(0.95);
    expect(Math.abs(b.landing), b.lines.join('\n')).toBeLessThanOrEqual(40);
  }],
];
