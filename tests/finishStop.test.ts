import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { Vehicle, DT } from '../src/car/physics';
import { CAR_BY_ID, CARS } from '../src/car/carDefs';
import { AIDriver, PILOT } from '../src/game/ai';
import { Race, type Racer } from '../src/game/race';
import { EVENT_BY_ID } from '../src/game/events';
import { RIVAL_BY_ID, rivalCar, playerCar } from '../src/game/roster';
import { defaultCarSetup } from '../src/core/save';
import { FinishStop, STOP, alongS } from '../src/game/finishStop';
import { wrapAngle } from '../src/core/math';

// After the finish on an open route every car drives to its own spot on the run-off and stops
// there smoothly, in a lane, without smoke, without reversing and without touching another car.

const sprint = new Track(ROUTES['japan-gates']());
const sLine = sprint.sAt(sprint.finishIndex);
const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };

let seed = 1;
const random = () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
Math.random = random;

/** what a stopping car did: watched every step until it has been at rest for a second */
interface Watch { maxBrake: number; slip: number; backwards: number; reverse: boolean; rest: number; lat: number; s: number }
function watch(r: Racer): Watch {
  return { maxBrake: 0, slip: 0, backwards: 0, reverse: false, rest: -1, lat: NaN, s: NaN };
}
function observe(w: Watch, r: Racer, time: number) {
  const c = r.car;
  w.maxBrake = Math.max(w.maxBrake, r.stop?.input.brake ?? 0);
  for (const wh of c.wheels) if (wh.contact) w.slip = Math.max(w.slip, wh.slip);
  w.backwards = Math.min(w.backwards, c.forwardSpeed);
  if (c.gear < 0) w.reverse = true;
  if (c.speed < 0.3) { if (w.rest < 0) w.rest = time; } else w.rest = -1;
  w.lat = c.lat; w.s = alongS(sprint, c);
}

/** A golden-sprint race already on its last stretch: each car placed `before` m short of the
 *  line at `lat`, at `speed`, with only the finish left to cross. */
function lastStretch(cars: { id: string; car: string; before: number; lat: number; speed: number }[]) {
  const def = EVENT_BY_ID['japan-golden-gates'];
  const race = new Race({ ...def, rivals: [] }, sprint);
  const racers = cars.map((c, k) => {
    const rv = RIVAL_BY_ID[c.id];
    const r = rv
      ? race.addRacer(rv.id, rv.short, CAR_BY_ID[c.car], defaultCarSetup(rv.colour), rv.colour, rv.style, k)
      : race.addRacer('player', 'You', CAR_BY_ID[c.car], defaultCarSetup(), '#fff', null, k);
    r.car.placeOnRoad(sprint.finishIndex - Math.round(c.before / sprint.ds), c.lat, c.speed);
    r.lastIndex = r.car.index;
    r.nextCp = sprint.checkpoints.length - 1;
    return r;
  });
  race.state = 'racing';
  race.countdown = 0;
  return { race, racers };
}

describe('finish stop: one car', () => {
  it('a car crossing at 77 m/s stops 500 m past the line in its lane, smoothly, and stays there', () => {
    const { race, racers: [p] } = lastStretch([{ id: 'player', car: 'petrel', before: 4, lat: 1.5, speed: 77 }]);
    const w = watch(p);
    let finished = -1;
    for (let n = 0; n < 45 / DT; n++) {
      race.step(idle);
      if (p.finished && finished < 0) finished = race.time;
      if (p.stop) observe(w, p, race.time);
    }
    expect(finished).toBeGreaterThan(0);
    expect(p.stop!.spot.s - sLine).toBe(500);
    expect(w.rest, 'at rest').toBeGreaterThan(0);
    expect(Math.abs(w.s - (sLine + 500)), 'stop error (m)').toBeLessThanOrEqual(1);
    expect(Math.abs(w.lat - STOP.lane), 'lane').toBeLessThanOrEqual(0.2);
    expect(w.maxBrake, 'brake').toBeLessThanOrEqual(STOP.brakeMax + 1e-9);
    expect(w.slip, 'wheel slip (smoke and marks above 0.18)').toBeLessThanOrEqual(0.18);
    expect(w.reverse, 'reverse gear').toBe(false);
    expect(w.backwards, 'rolling backwards (m/s)').toBeGreaterThan(-0.2);
    // race progress stops at the old road end, as it always did
    expect(p.progress).toBe(sprint.sAt(sprint.raceEnd) - sprint.sAt(sprint.startIndex));
    expect(sprint.sAt(sprint.n - 1) - w.s, 'road left ahead (m)').toBeGreaterThanOrEqual(100);
  });

  it('a car slowed to 3 m/s 60 m short of its spot rolls on to it', () => {
    const car = new Vehicle(CAR_BY_ID.albatross, sprint);
    const spotS = sLine + 300;
    car.placeOnRoad(Math.round((spotS - 60) / sprint.ds), STOP.lane, 3);
    const stop = new FinishStop(car, sprint, { s: spotS, lane: STOP.lane }, 0);
    let rest = -1;
    for (let n = 0; n < 10 / DT && rest < 0; n++) {
      car.step(stop.update(DT, [car]));
      if (stop.atRest) rest = n * DT;
    }
    expect(rest, 'at rest within 10 s').toBeGreaterThan(0);
    expect(Math.abs(alongS(sprint, car) - spotS)).toBeLessThanOrEqual(3);
  });
});

describe('finish stop: the fastest finish in the wet', () => {
  it('Plum Rain: a car crossing flat out at 79 m/s in the wet still stops on its spot, well short of the road end', () => {
    const gw = new Track(ROUTES['japan-gates']());
    const line = gw.sAt(gw.finishIndex), spotS = line + gw.def.runoff!.stopAt;
    const car = new Vehicle(CAR_BY_ID.petrel, gw);
    car.placeOnRoad(gw.finishIndex, 1.5, 79);
    car.wetness = 0.45;
    const stop = new FinishStop(car, gw, { s: spotS, lane: STOP.lane }, 0.45);
    let slip = 0;
    for (let n = 0; n < 40 / DT; n++) {
      car.step(stop.update(DT, [car]));
      for (const w of car.wheels) if (w.contact) slip = Math.max(slip, w.slip);
    }
    expect(stop.atRest).toBe(true);
    expect(Math.abs(alongS(gw, car) - spotS), 'stop error (m)').toBeLessThanOrEqual(1);
    expect(gw.sAt(gw.n - 1) - alongS(gw, car), 'road left ahead (m)').toBeGreaterThanOrEqual(100);
    expect(stop.maxBrake).toBeLessThanOrEqual(STOP.brakeMax + 1e-9);
    expect(slip).toBeLessThanOrEqual(0.18);
  });
});

describe('finish stop: several cars', () => {
  it('two cars crossing side by side take opposite lanes and never touch', () => {
    // both right of the centre, the player on the inside, half a metre behind
    const { race, racers: [a, p] } = lastStretch([
      { id: 'mags', car: 'albatross', before: 3.5, lat: 3.6, speed: 55 },
      { id: 'player', car: 'albatross', before: 4, lat: 0.6, speed: 55 },
    ]);
    let minGap = Infinity;
    for (let n = 0; n < 40 / DT; n++) {
      race.step(idle);
      if (a.finished && p.finished) minGap = Math.min(minGap, Math.hypot(a.car.x - p.car.x, a.car.z - p.car.z));
    }
    expect(Math.sign(a.stop!.spot.lane)).toBe(1);
    expect(Math.sign(p.stop!.spot.lane)).toBe(-1);
    expect(minGap, 'closest centres (m)').toBeGreaterThan(a.car.def.width + 0.3);
    expect(a.stop!.atRest && p.stop!.atRest).toBe(true);
  });

  it('a later car stops behind the rivals at rest, in its lane, without an emergency stop', () => {
    const { race, racers } = lastStretch([
      { id: 'mags', car: 'albatross', before: 4, lat: 3, speed: 45 },
      { id: 'nyx', car: 'albatross', before: 30, lat: -3, speed: 45 },
      { id: 'dario', car: 'petrel', before: 1300, lat: 3, speed: 45 },
      { id: 'player', car: 'albatross', before: 2000, lat: -3, speed: 0 },
    ]);
    racers.pop();
    const [, , c] = racers;
    let minGap = Infinity, restBefore = false;
    for (let n = 0; n < 100 / DT; n++) {
      race.step(idle);
      if (c.finished && !restBefore) restBefore = racers[0].stop!.atRest && racers[1].stop!.atRest;
      for (const o of racers) if (o !== c && c.finished) {
        const f = (o.car.x - c.car.x) * Math.sin(c.car.heading) + (o.car.z - c.car.z) * Math.cos(c.car.heading);
        if (f > 0 && Math.abs(o.car.lat - c.car.lat) < 2) minGap = Math.min(minGap, f - (o.car.def.length + c.car.def.length) / 2);
      }
    }
    expect(restBefore, 'the two rivals were at rest when it finished').toBe(true);
    // one in each lane at the first spot; the third takes the lane it is in, a car's gap behind
    expect(racers.slice(0, 2).map((r) => r.stop!.spot.lane)).toEqual([STOP.lane, -STOP.lane]);
    expect(c.stop!.spot.s).toBe(sLine + 500 - STOP.gap);
    expect(c.stop!.emergencies, 'steps in an emergency stop').toBe(0);
    expect(minGap, 'bumper gap (m)').toBeGreaterThanOrEqual(STOP.standstill - 0.5);
    for (const r of racers) expect(r.stop!.atRest, r.id).toBe(true);
  });
});

describe('finish stop: following', () => {
  it('a fast car that finishes behind a slow one in its lane follows it calmly, without hitting it', () => {
    // nyx and mags cross side by side at 30 m/s and roll on down both lanes; dario crosses at
    // 50 m/s, 5 s later, and takes a lane behind one of them
    const { race, racers } = lastStretch([
      { id: 'nyx', car: 'albatross', before: 1, lat: -3, speed: 30 },
      { id: 'mags', car: 'albatross', before: 4, lat: 3, speed: 30 },
      { id: 'dario', car: 'petrel', before: 150, lat: 3, speed: 50 },
      { id: 'player', car: 'albatross', before: 2000, lat: -3, speed: 0 },
    ]);
    const c = racers[2];
    const a = () => racers.find((r) => r !== c && r.stop && Math.sign(r.stop.spot.lane) === Math.sign(c.stop!.spot.lane))!;
    let minGap = Infinity;
    for (let n = 0; n < 60 / DT; n++) {
      race.step(idle);
      if (!c.finished) continue;
      const l = a().car;
      const f = (l.x - c.car.x) * Math.sin(c.car.heading) + (l.z - c.car.z) * Math.cos(c.car.heading);
      minGap = Math.min(minGap, f - (l.def.length + c.car.def.length) / 2);
    }
    expect(minGap, 'bumper gap (m)').toBeGreaterThan(STOP.standstill);
    expect(c.stop!.emergencies, 'steps in an emergency stop').toBe(0);
    expect(c.stop!.maxBrake).toBeLessThanOrEqual(STOP.brakeMax + 1e-9);
    expect(a().stop!.atRest && c.stop!.atRest).toBe(true);
  });
});

describe('finish stop: the race before the line is unchanged', () => {
  it('Golden Gates, seed 1234: every finishing time is what it was without the run-off', () => {
    const def = EVENT_BY_ID['japan-golden-gates'];
    const times = (t: Track) => {
      seed = 1234;
      const race = new Race(def, t);
      race.difficulty = 'normal';
      const car = playerCar(CARS.map((c) => c.id), 'albatross', def.classes).id;
      def.rivals.forEach((id, k) => {
        const r = RIVAL_BY_ID[id];
        race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, CAR_BY_ID[car].cls)], defaultCarSetup(r.colour), r.colour, r.style, k);
      });
      const player = race.addRacer('player', 'You', CAR_BY_ID[car], defaultCarSetup(), '#ffffff', null, def.rivals.length);
      race.autopilot = new AIDriver(player.car, t, { ...PILOT, drift: 0.6 });
      race.autopilot.useGates = true;
      player.car.holoSolid = false;
      player.car.driftEnabled = true;
      for (let n = 0; n < 300 / DT && !race.racers.every((r) => r.finished); n++) race.step(idle);
      return race;
    };
    // the same seed on the road as it was before run-offs: ending 30 m past the line
    const plain = times(new Track({ ...ROUTES['japan-gates'](), runoff: undefined }));
    const want: Record<string, number> = Object.fromEntries(plain.racers.map((r) => [r.id, r.finishMs]));
    const race = times(sprint);
    expect(race.racers.every((r) => r.finished)).toBe(true);
    for (const r of race.racers) expect(r.finishMs, r.id).toBeCloseTo(want[r.id], 2);
  }, 120_000); // two whole races: slow under a full parallel run
});

/** a lone car handed to a stop at `lat` and `speed` `before` m short of the line on `route`, with
 *  its spot `past` m past the line */
function lone(route: string, carId: string, before: number, lat: number, speed: number, past: number, lane: number) {
  const t = route === 'japan-gates' ? sprint : new Track(ROUTES[route]());
  const car = new Vehicle(CAR_BY_ID[carId], t);
  car.placeOnRoad(t.finishIndex - Math.round(before / t.ds), lat, speed);
  const spotS = t.sAt(t.finishIndex) + past;
  return { t, car, spotS, stop: new FinishStop(car, t, { s: spotS, lane }, 0) };
}

describe('finish stop: a fast lane change', () => {
  it('a car crossing at 74 m/s on the far side of its lane changes lanes without sliding', () => {
    // (the fastest finishers off a long straight: the old 90 m lane change asked for 2.3 g sideways)
    const { t, car, stop, spotS } = lone('japan-gates', 'petrel', 0, 2.5, 74, 500, -STOP.lane);
    let rear = 0, overshoot = 0, maxLat = 0;
    for (let n = 0; n < 40 / DT; n++) {
      car.step(stop.update(DT, [car]));
      for (const w of car.wheels.slice(2)) if (w.contact) rear = Math.max(rear, w.slip);
      overshoot = Math.max(overshoot, -car.lat - STOP.lane);
      maxLat = Math.max(maxLat, Math.abs(car.lat));
    }
    // marks and smoke start at 0.18; a calm lane change barely loads the rear (the old 90 m one reached 0.07)
    expect(rear, 'rear wheel slip').toBeLessThan(0.03);
    expect(maxLat, 'widest (m)').toBeLessThanOrEqual(STOP.lane + 1);
    expect(overshoot, 'past its lane (m)').toBeLessThanOrEqual(0.5);
    expect(stop.atRest).toBe(true);
    expect(Math.abs(alongS(t, car) - spotS)).toBeLessThanOrEqual(1);
  });
});

describe('finish stop: catching a slow car', () => {
  it('a car at 52 m/s that finds a car rolling at 20 m/s in its lane brakes early and smoothly for it', () => {
    const lead = new Vehicle(CAR_BY_ID.albatross, sprint);
    lead.placeOnRoad(sprint.finishIndex + Math.round(150 / sprint.ds), STOP.lane, 20);
    const { car, stop } = lone('japan-gates', 'petrel', 0, STOP.lane, 52, 500, STOP.lane);
    // the slow car rolls on at 20 m/s down its lane, then stops 200 m on
    const slow = new FinishStop(lead, sprint, { s: sLine + 360, lane: STOP.lane }, 0);
    const cars = [lead, car];
    let slip = 0, gap = Infinity;
    for (let n = 0; n < 40 / DT; n++) {
      const li = slow.update(DT, cars);
      const ci = stop.update(DT, cars);
      lead.step(li);
      car.step(ci);
      for (const w of car.wheels) if (w.contact) slip = Math.max(slip, w.slip);
      gap = Math.min(gap, alongS(sprint, lead) - alongS(sprint, car) - (lead.def.length + car.def.length) / 2);
    }
    expect(stop.maxBrake, 'brake (a lock needs more than 0.8)').toBeLessThanOrEqual(0.8);
    expect(stop.emergencies, 'steps in an emergency stop').toBe(0);
    expect(slip, 'wheel slip').toBeLessThan(0.18);
    expect(gap, 'bumper gap (m)').toBeGreaterThan(STOP.standstill - 0.5);
    expect(slow.atRest && stop.atRest).toBe(true);
  });

  it('an emergency never brakes hard enough to lock a wheel', () => {
    expect(STOP.brakeEmergency).toBeLessThanOrEqual(0.8);
    expect(STOP.brakeMax).toBeLessThanOrEqual(STOP.brakeEmergency);
  });
});

describe('finish stop: spun across the line', () => {
  for (const ev of ['japan-golden-gates', 'japan-plum-rain']) {
    it(`${ev}: a car crossing backwards at 35 m/s stops without hitting anything and ends on its spot`, () => {
      const t = sprint;
      const def = EVENT_BY_ID[ev];
      const race = new Race({ ...def, rivals: [] }, t);
      const p = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, 0);
      p.car.placeOnRoad(t.finishIndex - 2, 0, 35);
      p.car.heading += Math.PI;
      p.lastIndex = p.car.index;
      p.nextCp = t.checkpoints.length - 1;
      race.state = 'racing';
      race.countdown = 0;
      let impact = 0, reverse = false;
      for (let n = 0; n < 25 / DT; n++) {
        race.step(idle);
        if (!p.stop) continue;
        impact = Math.max(impact, p.car.events.impact);
        if (p.car.gear < 0) reverse = true;
      }
      expect(p.stop, 'stopping').toBeTruthy();
      expect(impact, 'wall impact (m/s)').toBe(0);
      expect(reverse, 'reverse gear').toBe(false);
      expect(p.stop!.atRest).toBe(true);
      expect(Math.abs(alongS(t, p.car) - p.stop!.spot.s), 'on its spot (m)').toBeLessThanOrEqual(1);
      expect(Math.abs(p.car.lat - p.stop!.spot.lane)).toBeLessThanOrEqual(0.3);
      expect(Math.abs(wrapAngle(p.car.heading - t.pointAt(p.car.index).heading)), 'facing along the road').toBeLessThan(0.2);
    });
  }
});

describe('finish stop: the safety net', () => {
  it('a stopping car shoved off the road is back on its spot within 3.5 s', () => {
    const { race, racers: [p] } = lastStretch([{ id: 'player', car: 'albatross', before: 4, lat: -3, speed: 30 }]);
    for (let n = 0; n < 1 / DT; n++) race.step(idle);
    expect(p.stop).toBeTruthy();
    // a shove 12 m off the road's side
    const i = p.car.index;
    p.car.placeOnRoad(i, -(sprint.halfW[i] + 12), 0);
    let back = -1;
    for (let n = 0; n < 5 / DT && back < 0; n++) {
      race.step(idle);
      if (Math.abs(alongS(sprint, p.car) - p.stop!.spot.s) < 1 && Math.abs(p.car.lat - p.stop!.spot.lane) < 0.3) back = n * DT;
    }
    expect(back, 'seconds until it is back on its spot').toBeGreaterThan(0);
    expect(back).toBeLessThanOrEqual(3.5);
  });

  it('a stopping car never selects reverse, even braking to rest on a downhill', () => {
    const { race, racers: [p] } = lastStretch([{ id: 'player', car: 'albatross', before: 4, lat: 3, speed: 40 }]);
    let reverse = 0;
    for (let n = 0; n < 40 / DT; n++) {
      race.step(idle);
      if (p.car.gear < 0) reverse++;
    }
    expect(reverse).toBe(0);
    expect(p.stop!.atRest).toBe(true);
  });
});

describe('finish stop: the results camera\'s room', () => {
  it('the player\'s spot keeps the orbit clear: rivals stop at least playerGap from it, in either lane', () => {
    const { race, racers } = lastStretch([
      { id: 'player', car: 'albatross', before: 4, lat: 3, speed: 45 },
      { id: 'mags', car: 'albatross', before: 60, lat: -3, speed: 45 },
      { id: 'nyx', car: 'albatross', before: 120, lat: 3, speed: 45 },
    ]);
    for (let n = 0; n < 50 / DT; n++) race.step(idle);
    const p = racers[0];
    expect(STOP.playerGap).toBeGreaterThanOrEqual(13);
    for (const r of racers.slice(1)) {
      expect(p.stop!.spot.s - r.stop!.spot.s, r.id).toBeGreaterThanOrEqual(STOP.playerGap);
      const d = Math.hypot(r.car.x - p.car.x, r.car.z - p.car.z);
      expect(d, `${r.id} from the player (m)`).toBeGreaterThan(8.5 + 1);
    }
  });
});
