import { describe, it, expect, vi, beforeAll } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { DT } from '../src/car/physics';
import { CAR_BY_ID, CARS } from '../src/car/carDefs';
import { AIDriver, PILOT } from '../src/game/ai';
import { Race, type EventDef, type Racer } from '../src/game/race';
import { EVENTS, isRace } from '../src/game/events';
import { RIVAL_BY_ID, rivalCar, playerCar } from '../src/game/roster';
import { routePlacements } from '../src/world/placements';
import { defaultCarSetup } from '../src/core/save';
import { mulberry32 } from '../src/core/rng';
import { careerRaceIndex, careerRaces, startingBar } from '../src/game/careerRules';
import type { DriveInput } from '../src/core/input';

// Rivals use all of it (A6). In full races (three seeds) on the first race event whose route has a
// kicker, with the rivals' tune at DEFAULT_TUNE and the bar the game starts that event with (the
// whole field's, so career race 1's part-filled one): every rival boosts at least twice, flies the
// kicker on every pass, and (airWill 1) at least one glides a wing gate if the route has one; no
// flight ends in a respawn. And the boost is worth something: alone on that route, a rival that
// boosts finishes well ahead of the same rival never boosting. B's tuneRival sets the tune in the
// game, so it is mocked here.

const pace = vi.hoisted(() => ({ tune: {} as Partial<import('../src/game/gameplay').RivalTune>, ai: 0 }));
vi.mock('../src/game/rivalPace', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/game/rivalPace')>();
  const { DEFAULT_TUNE } = await import('../src/game/gameplay');
  return {
    ...real,
    tuneRival: (...a: Parameters<typeof real.tuneRival>) => {
      real.tuneRival(...a);
      Object.assign(a[1].tune, DEFAULT_TUNE, pace.tune);
      // (a fixed pace, set by the solo runs: no rubber band round a player parked on the grid)
      if (pace.ai > 0) a[1].ai!.pace = pace.ai;
    },
  };
});

const IDLE: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
const def = EVENTS.find((e) => isRace(e.type) && e.rivals.length > 0 && routePlacements(ROUTES[e.route]()).ramps.some((r) => r.kind === 'kicker'));

/** What one racer did in the race. */
interface Log {
  boosts: number;
  /** times it crossed a kicker's lip on the road, and the flights it took off a kicker */
  passes: number;
  kickerFlights: number;
  glides: number;
  rescued: number;
  /** respawns during a flight or within 3 s of its landing */
  flightRespawns: number;
}

/** A full race, every car to the line, on the route the autopilot drives for the player: `d`
 *  (the first race event with a kicker), from the bar the game starts it with (or `bar`). */
function fullRace(seed: number, d = def!, bar = startingBar(careerRaceIndex(d.id))) {
  const realRandom = Math.random;
  Math.random = mulberry32(seed);
  try {
    const track = new Track(ROUTES[d.route]());
    const ramps = routePlacements(track.def).ramps;
    const lips = ramps.filter((r) => r.kind === 'kicker').map((r) => r.s);
    const race = new Race(d, track);
    race.difficulty = 'normal';
    race.meter = bar;
    const car = playerCar(CARS.map((c) => c.id), 'albatross', d.classes).id;
    d.rivals.forEach((id, k) => {
      const r = RIVAL_BY_ID[id];
      race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, d.classes, CAR_BY_ID[car].cls)], defaultCarSetup(r.colour), r.colour, r.style, k);
    });
    const player = race.addRacer('player', 'You', CAR_BY_ID[car], defaultCarSetup(), '#ffffff', null, d.rivals.length);
    race.autopilot = new AIDriver(player.car, track, { ...PILOT, drift: 0.6 });
    race.autopilot.useGates = true;
    player.car.holoSolid = false;
    player.car.driftEnabled = true;
    const log = new Map<string, Log>(race.racers.map((r) => [r.id, { boosts: 0, passes: 0, kickerFlights: 0, glides: 0, rescued: 0, flightRespawns: 0 }]));
    const landed = new Map<string, number>();
    const respawn = race.respawn.bind(race);
    race.respawn = (r: Racer) => {
      if (r.car.glideGate || race.time - (landed.get(r.id) ?? -Infinity) < 3) log.get(r.id)!.flightRespawns++;
      respawn(r);
    };
    const was = new Map(race.racers.map((r) => [r.id, false]));
    const roadS = new Map(race.racers.map((r) => [r.id, track.sAt(r.car.index)]));
    for (let n = 0; n < 300 / DT && !race.racers.every((r) => r.finished); n++) {
      race.step(IDLE);
      for (const e of race.events) {
        if (e.type === 'launch') {
          const r = race.racers.find((q) => q.id === e.racer)!, l = log.get(e.racer)!;
          if (e.via === 'gate') l.glides++;
          else if (ramps[r.rampSite].kind === 'kicker') l.kickerFlights++;
        }
        if (e.type === 'land') {
          landed.set(e.racer, race.time);
          if (e.rescued) log.get(e.racer)!.rescued++;
        }
      }
      for (const r of race.racers) {
        const l = log.get(r.id)!;
        if (r.car.boosting && !was.get(r.id)) l.boosts++;
        was.set(r.id, r.car.boosting);
        // a pass: its road metres cross a lip on the road (not gliding over it, not stopping past the line)
        const s0 = roadS.get(r.id)!, s1 = track.sAt(r.car.index);
        const gliding = r.car.glideGate !== null && r.car.glideGateIndex < track.gates.length;
        if (!r.stop && !gliding) for (const lip of lips) if (s0 < lip && s1 >= lip && s1 - s0 < 50) l.passes++;
        roadS.set(r.id, s1);
      }
    }
    return { race, log };
  } finally {
    Math.random = realRandom;
  }
}

// the seed the finish tests race on, and two more
const SEEDS = [1234, 7, 99];

describe('rivals use the boost, the ramps and the wing', () => {
  let runs: { seed: number; run: ReturnType<typeof fullRace> }[] = [];
  const rivals = (run: ReturnType<typeof fullRace>) => run.race.racers.filter((r) => r.ai);
  beforeAll(() => {
    if (def) runs = SEEDS.map((seed) => ({ seed, run: fullRace(seed) }));
  }, 360_000);

  it('a race event has a kicker to race over', () => {
    expect(def, 'no race event\'s route has a kicker').toBeTruthy();
    for (const { seed, run } of runs) expect(run.race.racers.every((r) => r.finished), `seed ${seed}: every car finished`).toBe(true);
  });

  it('every rival boosts at least twice', () => {
    for (const { seed, run } of runs) for (const r of rivals(run)) expect(run.log.get(r.id)!.boosts, `seed ${seed}: ${r.id}`).toBeGreaterThanOrEqual(2);
  });

  it('every rival flies the kicker on every pass', () => {
    for (const { seed, run } of runs) {
      for (const r of rivals(run)) {
        const l = run.log.get(r.id)!;
        expect(l.passes, `seed ${seed}: ${r.id} passes`).toBeGreaterThanOrEqual(1);
        expect(l.kickerFlights, `seed ${seed}: ${r.id} kicker flights`).toBe(l.passes);
      }
    }
  });

  it('with airWill 1, at least one rival glides a wing gate (if the route has one)', () => {
    for (const { seed, run } of runs) {
      if (!run.race.track.gates.length) return;
      expect(rivals(run).some((r) => run.log.get(r.id)!.glides > 0), `seed ${seed}`).toBe(true);
    }
  });

  it('no flight ends in a rescue or a respawn', () => {
    for (const { seed, run } of runs) {
      for (const r of run.race.racers) {
        const l = run.log.get(r.id)!;
        expect(l.rescued, `seed ${seed}: ${r.id} rescued`).toBe(0);
        expect(l.flightRespawns, `seed ${seed}: ${r.id} respawns after a flight`).toBe(0);
      }
    }
  });
});

// Every boost from a drift (A6, against the merge's finding that most rivals hardly slid on the
// F1 handling): in each city, its career circuit with the most laps (where there are corners to
// drift), from an empty bar, every rival boosts at least twice. Some sprints have no corner a car
// slides through between 17 and 45 m/s, so nobody (the test pilot included) fills the bar there.
const drifty = (() => {
  const best = new Map<string, EventDef>();
  for (const e of careerRaces()) {
    if (e.type !== 'circuit' || e.rivals.length === 0) continue;
    const city = ROUTES[e.route]().city ?? e.route;
    const b = best.get(city);
    if (!b || e.laps > b.laps) best.set(city, e);
  }
  return [...best.values()];
})();

describe('rivals fill the bar by drifting, and boost from it', () => {
  it.each(drifty.map((e) => [e.id, e] as const))('%s: from an empty bar, every rival boosts at least twice', (_id, e) => {
    const { race, log } = fullRace(7, e, 0);
    expect(race.racers.every((r) => r.finished), 'every car finished').toBe(true);
    const boosts = race.racers.filter((r) => r.ai).map((r) => `${r.id} ${log.get(r.id)!.boosts}`).join(', ');
    for (const r of race.racers.filter((q) => q.ai)) expect(log.get(r.id)!.boosts, `${r.id} (${boosts})`).toBeGreaterThanOrEqual(2);
  }, 120_000);
});

/** One rival alone on the route (the player parked on the grid as a ghost), at a fixed pace and
 *  driving the whole road (no glides: a gate can skip the tight corners where it drifts and fills
 *  its bar), from the event's starting bar; with `boost` false it never spends the bar (it drifts
 *  and fills it just the same). Its time (s). */
function soloTime(id: string, boost: boolean) {
  const proto = AIDriver.prototype as unknown as { wantsBoost: (...a: unknown[]) => boolean };
  const realRandom = Math.random, realWants = proto.wantsBoost;
  Math.random = mulberry32(7);
  if (!boost) proto.wantsBoost = () => false;
  pace.ai = 1;
  pace.tune = { airWill: 0 };
  try {
    const d = def!;
    const track = new Track(ROUTES[d.route]());
    const race = new Race({ ...d, rivals: [id] }, track);
    race.difficulty = 'normal';
    race.meter = startingBar(careerRaceIndex(d.id));
    const car = playerCar(CARS.map((c) => c.id), 'albatross', d.classes).id;
    const rv = RIVAL_BY_ID[id];
    const r = race.addRacer(rv.id, rv.short, CAR_BY_ID[rivalCar(rv, d.classes, CAR_BY_ID[car].cls)], defaultCarSetup(rv.colour), rv.colour, rv.style, 0);
    const player = race.addRacer('player', 'You', CAR_BY_ID[car], defaultCarSetup(), '#ffffff', null, 5);
    for (let n = 0; n < 300 / DT && !r.finished; n++) {
      player.ghostTimer = 1;
      race.step(IDLE);
    }
    expect(r.finished, `${id} finished alone`).toBe(true);
    return r.finishMs / 1000;
  } finally {
    Math.random = realRandom;
    proto.wantsBoost = realWants;
    pace.ai = 0;
    pace.tune = {};
  }
}

describe('a rival\'s boost is worth something', () => {
  it('alone on the route, boosting saves every rival 0.25 s or more, and half a second on average', () => {
    const gains = def!.rivals.map((id) => ({ id, gain: soloTime(id, false) - soloTime(id, true) }));
    for (const { id, gain } of gains) expect(gain, `${id}'s gain (s)`).toBeGreaterThanOrEqual(0.25);
    const mean = gains.reduce((a, g) => a + g.gain, 0) / gains.length;
    expect(mean, `mean gain (s): ${gains.map((g) => `${g.id} ${g.gain.toFixed(2)}`).join(', ')}`).toBeGreaterThanOrEqual(0.5);
  }, 240_000);
});
