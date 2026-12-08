import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Track } from '../src/world/track';
import { DT } from '../src/car/physics';
import { Race, type RaceEvent, type Racer } from '../src/game/race';
import { BOOST } from '../src/game/boost';
import { STARTER_CAR, traitsFor } from '../src/game/gameplay';
import { RIVAL_BY_ID } from '../src/game/roster';
import { CAR_BY_ID } from '../src/car/carDefs';
import { defaultCarSetup } from '../src/core/save';
import { mulberry32 } from '../src/core/rng';
import type { DriveInput } from '../src/core/input';
import { FLAT_OUT, IDLE, SPRINT, placeAt, soloRace, straightRoute } from './flightFixtures';

// The boost bar (A1): only drifting fills it, the boost key burns it, and it adds about 13 % to the
// starter's top speed. On fixture roads, so the tests hold for every city.

const road = new Track(straightRoute({ length: 3000 }));
const BOOSTING: DriveInput = { ...FLAT_OUT, wing: true };
const realRandom = Math.random;
beforeEach(() => { Math.random = mulberry32(5); });
afterEach(() => { Math.random = realRandom; });

/** The starter on the fixture road at road metres s and speed v, already racing. */
function onRoad(s = 300, v = 32, t = road) {
  const r = soloRace(t, STARTER_CAR);
  placeAt(r.race, r.player, s, v);
  return r;
}

/** Hold the car in a full slide after every physics step (the race then sees a drift), while
 *  the returned switch is on. */
function holdDrift(car: Racer['car'], angle = 0.5) {
  const slide = { on: true };
  const step = car.step.bind(car);
  car.step = (inp: DriveInput) => {
    step(inp);
    if (slide.on) { car.drifting = true; car.driftAngle = angle; }
  };
  return slide;
}

/** Run the race for `seconds`, gathering its events. */
function run(race: Race, input: DriveInput, seconds: number, each?: () => void) {
  const events: RaceEvent[] = [];
  for (let n = 0; n < Math.round(seconds / DT); n++) {
    each?.();
    race.step(input);
    events.push(...race.events);
  }
  return events;
}

const count = (events: RaceEvent[], type: RaceEvent['type']) => events.filter((e) => e.type === type).length;
const skills = (events: RaceEvent[]) => events.flatMap((e) => (e.type === 'skill' ? [e.kind] : []));

describe('filling the bar', () => {
  it('a held drift fills BOOST.fill a second × the car\'s boostFill', () => {
    const { race, car } = onRoad();
    holdDrift(car);
    const want = BOOST.fill * traitsFor(car.def.id).boostFill;
    run(race, FLAT_OUT, 1);
    expect(race.meter).toBeGreaterThan(want * 0.9);
    expect(race.meter).toBeLessThan(want * 1.1);
    run(race, FLAT_OUT, 1);
    expect(race.meter).toBeGreaterThan(2 * want * 0.9);
    expect(race.meter).toBeLessThan(2 * want * 1.1);
    expect(car.speed).toBeGreaterThan(BOOST.driftSpeed[1]);
  });

  it('a shallow or slow slide fills little or nothing, and the bar stops at 1', () => {
    const shallow = onRoad();
    holdDrift(shallow.car, BOOST.driftAngle[0]);
    run(shallow.race, FLAT_OUT, 1);
    expect(shallow.race.meter).toBe(0);
    const slow = onRoad(300, 8);
    holdDrift(slow.car);
    run(slow.race, IDLE, 1);
    expect(slow.car.speed).toBeLessThan(BOOST.driftSpeed[0]);
    expect(slow.race.meter).toBe(0);
    const full = onRoad();
    holdDrift(full.car);
    full.race.meter = 0.95;
    run(full.race, FLAT_OUT, 1);
    expect(full.race.meter).toBe(1);
  });

  it('nothing else fills it: airtime, near misses and slipstream score but add nothing', () => {
    // airtime: a sharp hump (not a ramp) throws the car for over a second
    const hump = new Track(straightRoute({ hump: { s: 600, rise: 3.5, half: 35 } }));
    const air = onRoad(400, 45, hump);
    let flew = 0;
    const airEvents = run(air.race, FLAT_OUT, 8, () => { flew = Math.max(flew, air.car.airTime); });
    expect(flew).toBeGreaterThan(0.6);
    expect(air.car.glideGate).toBe(null);
    expect(skills(airEvents)).toContain('air');
    expect(air.race.meter).toBe(0);

    // a near miss and a slipstream, beside and behind a rival that holds its own pace
    const pair = (lat: number, ahead: number, rivalSpeed: number, rivalInput: DriveInput) => {
      const race = new Race({ ...SPRINT, rivals: ['mags'] }, road);
      const m = RIVAL_BY_ID.mags;
      const rival = race.addRacer(m.id, m.short, CAR_BY_ID[STARTER_CAR], defaultCarSetup(m.colour), m.colour, m.style, 0);
      const player = race.addRacer('player', 'You', CAR_BY_ID[STARTER_CAR], defaultCarSetup(), '#fff', null, 1);
      race.state = 'racing';
      race.countdown = 0;
      for (const r of race.racers) r.car.frozen = false;
      placeAt(race, player, 300, 34);
      placeAt(race, rival, 300 + ahead, rivalSpeed, lat);
      rival.ai!.update = () => ({ ...rivalInput });
      return { race, player };
    };
    const miss = pair(2.6, 4, 18, { ...IDLE, throttle: 0.15 });
    const missEvents = run(miss.race, FLAT_OUT, 2);
    expect(skills(missEvents)).toContain('nearMiss');
    expect(miss.race.meter).toBe(0);

    const tow = pair(0, 9, 34, FLAT_OUT);
    const towEvents = run(tow.race, FLAT_OUT, 3, () => expect(tow.player.car.boost).toBe(0));
    expect(skills(towEvents)).toContain('slipstream');
    expect(tow.race.meter).toBe(0);
    expect(count(towEvents, 'impact')).toBe(0);
  });
});

describe('burning the bar', () => {
  it('the boost key burns BOOST.burn a second', () => {
    const { race, car } = onRoad();
    race.meter = 0.8;
    run(race, BOOSTING, 1, () => { if (race.time > 0.01) expect(car.boosting).toBe(true); });
    expect(race.meter).toBeCloseTo(0.8 - BOOST.burn, 2);
    // released, the bar keeps what is left
    run(race, FLAT_OUT, 0.5);
    expect(car.boosting).toBe(false);
    expect(race.meter).toBeCloseTo(0.8 - BOOST.burn, 2);
  });

  it('a boost needs BOOST.minStart to start, then runs until the bar is empty', () => {
    const low = onRoad();
    low.race.meter = BOOST.minStart - 0.01;
    run(low.race, BOOSTING, 0.5);
    expect(low.car.boosting).toBe(false);
    expect(low.race.meter).toBeCloseTo(BOOST.minStart - 0.01, 6);

    const { race, car } = onRoad();
    race.meter = BOOST.minStart;
    const events = run(race, BOOSTING, 0.2);
    expect(car.boosting).toBe(true);
    expect(race.meter).toBeLessThan(BOOST.minStart);
    // on past the start threshold, to empty
    events.push(...run(race, BOOSTING, BOOST.minStart / BOOST.burn + 0.1));
    expect(race.meter).toBe(0);
    expect(car.boosting).toBe(false);
    expect(count(events, 'boostOn')).toBe(1);
    expect(count(events, 'boostOff')).toBe(1);
  });

  it('a boost starts only on the ground, and never in a flight', () => {
    // off a hump: the key held only once in the air starts nothing until the wheels are down
    const hump = new Track(straightRoute({ hump: { s: 600, rise: 3.5, half: 35 } }));
    const { race, car } = onRoad(500, 45, hump);
    race.meter = 1;
    let input = FLAT_OUT, inAir = 0, landedBoost = false;
    for (let n = 0; n < 8 / DT && !landedBoost; n++) {
      if (car.airborne && car.airTime > 0.1) input = BOOSTING;
      race.step(input);
      if (input === BOOSTING && car.airborne) {
        inAir++;
        expect(car.boosting).toBe(false);
      }
      if (input === BOOSTING && !car.airborne && car.boosting) landedBoost = true;
    }
    expect(inAir).toBeGreaterThan(30);
    expect(landedBoost).toBe(true);

    // a kicker's flight: the key held all the way doesn't boost (or burn the bar) in the air
    const kick = new Track(straightRoute({ ramps: [{ s: 600, kind: 'kicker' }] }));
    const k = onRoad(540, 40, kick);
    k.race.meter = 1;
    let flew = 0, barAtLift = -1;
    for (let n = 0; n < 8 / DT; n++) {
      k.race.step(BOOSTING);
      if (k.car.glideGate) {
        if (barAtLift < 0) barAtLift = k.race.meter;
        flew++;
        expect(k.car.boosting).toBe(false);
        expect(k.race.meter).toBe(barAtLift);
      } else if (flew) break;
    }
    expect(flew).toBeGreaterThan(60);
    expect(barAtLift).toBeGreaterThan(0.2);
  });
});

describe('what a boost does', () => {
  it('adds 13 % ± 3 % to the starter\'s top speed on a long straight', { timeout: 60_000 }, () => {
    const long = new Track(straightRoute({ length: 9000 }));
    const top = (boost: boolean) => {
      const { race, car } = onRoad(100, 20, long);
      let best = 0;
      for (let n = 0; n < 80 / DT && car.index * long.ds < 8500; n++) {
        if (boost) race.meter = 1; // a bar that never runs out
        race.step(boost ? BOOSTING : FLAT_OUT);
        best = Math.max(best, car.speed);
      }
      return best;
    };
    const plain = top(false), boosted = top(true);
    expect(boosted / plain).toBeGreaterThan(1.10);
    expect(boosted / plain).toBeLessThan(1.16);
  });

  it('a rewind puts back the bar and the boost', () => {
    const { race, car } = onRoad();
    race.meter = 0.9;
    const seen = new Map<number, { meter: number; boosting: boolean }>();
    const log = () => seen.set(race.time, { meter: race.meter, boosting: car.boosting });
    for (let n = 0; n < 1 / DT; n++) { race.step(FLAT_OUT); log(); }
    for (let n = 0; n < 1.5 / DT; n++) { race.step(BOOSTING); log(); }
    expect(race.meter).toBeLessThan(0.4);
    // back 1 s: into the boost, the bar fuller
    race.rewindStep(1);
    race.endRewind();
    const then = seen.get(race.time)!;
    expect(then).toBeDefined();
    expect(race.meter).toBeCloseTo(then.meter, 9);
    expect(race.meter).toBeGreaterThan(0.6);
    expect(car.boosting).toBe(then.boosting);
    expect(car.boosting).toBe(true);
    // back further: before the boost, the bar full again, no boost
    race.rewindStep(1);
    race.endRewind();
    expect(race.meter).toBeCloseTo(0.9, 9);
    expect(car.boosting).toBe(false);
  });
});

describe('boost events', () => {
  it('boostOn, boostOff and boostFull fire once per edge', () => {
    const { race, car } = onRoad();
    race.meter = 0.5;
    let events = run(race, BOOSTING, 0.5);
    expect(count(events, 'boostOn')).toBe(1);
    expect(count(events, 'boostOff')).toBe(0);
    events = run(race, FLAT_OUT, 0.3);
    expect(count(events, 'boostOff')).toBe(1);
    expect(count(events, 'boostOn')).toBe(0);
    events = run(race, BOOSTING, 0.2);
    expect(count(events, 'boostOn')).toBe(1);
    events = run(race, FLAT_OUT, 0.1);
    expect(count(events, 'boostOff')).toBe(1);

    // filling: boostFull once at 1, and again only after the bar has dropped below 0.95
    const slide = holdDrift(car);
    events = run(race, FLAT_OUT, 6);
    expect(race.meter).toBe(1);
    expect(count(events, 'boostFull')).toBe(1);
    events = run(race, FLAT_OUT, 1);
    expect(count(events, 'boostFull')).toBe(0);
    const burnTo = (seconds: number) => { slide.on = false; const e = run(race, BOOSTING, seconds); slide.on = true; return e; };
    events = burnTo(0.1); // to 0.96: not re-armed
    expect(race.meter).toBeCloseTo(0.96, 6);
    events.push(...run(race, FLAT_OUT, 1));
    expect(race.meter).toBe(1);
    expect(count(events, 'boostFull')).toBe(0);
    events = burnTo(0.25); // to 0.9: re-armed
    expect(race.meter).toBeCloseTo(0.9, 6);
    events.push(...run(race, FLAT_OUT, 1));
    expect(race.meter).toBe(1);
    expect(count(events, 'boostFull')).toBe(1);
  });
});
