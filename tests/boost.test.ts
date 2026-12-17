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
import { wrapAngle } from '../src/core/math';
import { FLAT_OUT, IDLE, SPRINT, loopRoute, placeAt, soloRace, straightRoute } from './flightFixtures';

// The boost bar (A1): only drifting fills it, the boost key burns it (only while it pushes the
// car), and it adds about 13 % to the starter's top speed. On fixture roads, so the tests hold for
// every city.

const road = new Track(straightRoute({ length: 3000 }));
// a round circuit 80 m across the bend, for real drifts
const loop = new Track(loopRoute(80));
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

/** A driver for the loop: a real handbrake drift. Full throttle up to `speed` (a light one
 *  above it), steering into the bend and back to the road's centre, and the handbrake pulled for
 *  0.35 s whenever the car isn't sliding. The F1 ground model holds a slide on its line with the
 *  throttle (the drive pushes along the nose, into the bend), so the default `speed` is above
 *  what the slide reaches here: a lift at 28 m/s runs the car wide off the road.
 *  With `handbrake` false it drives the bend on grip: steering at the road's centre 12 m ahead
 *  and holding `speed` on the throttle, never sliding (an open-loop steer into the bend
 *  oversteers it into a drift). Returns the controls for the next step; `boost` holds the boost key. */
function drifter(car: Racer['car'], speed = 34, handbrake = true) {
  let pull = 0;
  const d = (boost = false): DriveInput => {
    const t = car.track;
    if (!handbrake) {
      const p = t.pointAt(t.idx(car.index + Math.round(12 / t.ds)));
      const off = wrapAngle(Math.atan2(p.x - car.x, p.z - car.z) - car.heading);
      return {
        ...IDLE, throttle: Math.max(0, Math.min(1, (speed - car.speed) * 0.5)), wing: boost,
        steer: Math.max(-1, Math.min(1, -2 * off)),
      };
    }
    const bend = wrapAngle(t.pointAt(t.idx(car.index + 5)).heading - t.pointAt(car.index).heading) > 0 ? 1 : -1;
    if (!car.drifting && car.speed > speed * 0.6 && pull <= 0) pull = 0.35;
    pull -= DT;
    return {
      ...IDLE, throttle: car.speed < speed ? 1 : 0.35, wing: boost,
      steer: Math.max(-1, Math.min(1, -bend * 0.6 + car.lat * 0.15)), handbrake: pull > 0,
    };
  };
  return d;
}

/** The starter on the loop at speed v, already racing, and its drift driver. */
function onLoop(v = 22, speed = 34, handbrake = true) {
  const r = soloRace(loop, STARTER_CAR);
  placeAt(r.race, r.player, 100, v);
  return { ...r, drive: drifter(r.car, speed, handbrake) };
}

/** Run the race for `seconds` on fixed controls (or a driver's), gathering its events. */
function run(race: Race, input: DriveInput | (() => DriveInput), seconds: number, each?: () => void) {
  const events: RaceEvent[] = [];
  for (let n = 0; n < Math.round(seconds / DT); n++) {
    each?.();
    race.step(typeof input === 'function' ? input() : input);
    events.push(...race.events);
  }
  return events;
}

const count = (events: RaceEvent[], type: RaceEvent['type']) => events.filter((e) => e.type === type).length;
const skills = (events: RaceEvent[]) => events.flatMap((e) => (e.type === 'skill' ? [e.kind] : []));

describe('filling the bar', () => {
  it('a real handbrake drift round a bend fills BOOST.fill a second × the car\'s boostFill', () => {
    const { race, car, drive } = onLoop();
    const want = BOOST.fill * traitsFor(car.def.id).boostFill;
    // the flick and the slide settling in
    run(race, drive, 2);
    expect(car.drifting).toBe(true);
    const m0 = race.meter;
    let angle = Infinity;
    run(race, drive, 2, () => {
      expect(car.drifting).toBe(true);
      expect(Math.abs(car.lat)).toBeLessThan(loop.halfW[car.index]);
      angle = Math.min(angle, car.driftAngle);
    });
    expect(angle).toBeGreaterThan(BOOST.driftAngle[1]);
    expect(car.speed).toBeGreaterThan(BOOST.driftSpeed[1]);
    expect(race.meter - m0).toBeGreaterThan(2 * want * 0.9);
    expect(race.meter - m0).toBeLessThan(2 * want * 1.1);
  });

  it('the bend on grip, or a slide under 12 m/s, fills nothing, and the bar stops at 1', () => {
    const grip = onLoop(22, 22, false);
    run(grip.race, grip.drive, 4, () => expect(grip.car.drifting).toBe(false));
    expect(grip.car.speed).toBeGreaterThan(BOOST.driftSpeed[0]);
    expect(grip.race.meter).toBe(0);
    const slow = onLoop(9, 9);
    let slid = 0;
    run(slow.race, slow.drive, 3, () => {
      expect(slow.car.speed).toBeLessThan(BOOST.driftSpeed[0]);
      slid = Math.max(slid, Math.abs(slow.car.slip));
    });
    // a slide that would fill the bar at speed
    expect(slid).toBeGreaterThan(0.3);
    expect(slow.race.meter).toBe(0);
    const full = onLoop();
    full.race.meter = 0.95;
    run(full.race, full.drive, 3);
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

describe('the bar burns only while it pushes', () => {
  it('held through a landing\'s burst, the key leaves the bar alone, and the burst pushes as hard', () => {
    const go = (input: DriveInput) => {
      const { race, car } = onRoad(300, 35);
      race.meter = 1;
      car.boost = BOOST.landPerfect; // a perfect landing's burst
      let burned = false;
      run(race, input, BOOST.landPerfect - 0.05, () => { burned ||= car.boosting; });
      return { race, car, burned };
    };
    const held = go(BOOSTING), plain = go(FLAT_OUT);
    expect(held.burned).toBe(false);
    expect(held.race.meter).toBe(1);
    expect(held.car.speed).toBeCloseTo(plain.car.speed, 6);
    // the boost key alone (no throttle) still gets the burst's push
    const key = go({ ...IDLE, wing: true }), none = go(IDLE);
    expect(key.car.speed).toBeGreaterThan(none.car.speed + 1);
    expect(key.race.meter).toBe(1);
    // the burst over, the key still held burns the bar
    run(held.race, BOOSTING, 0.3);
    expect(held.car.boost).toBeLessThanOrEqual(0);
    expect(held.car.boosting).toBe(true);
    expect(held.race.meter).toBeLessThan(1);
  });

  it('in reverse the key burns nothing', () => {
    const { race, car } = onRoad(300, 0);
    race.meter = 1;
    run(race, { ...IDLE, brake: 1 }, 0.5);
    expect(car.gear).toBe(-1);
    run(race, { ...IDLE, brake: 1, wing: true }, 2, () => expect(car.boosting).toBe(false));
    expect(car.forwardSpeed).toBeLessThan(-2);
    expect(race.meter).toBe(1);
  });

  it('a boost under way pauses over a hop: the bar keeps what it had, and the boost goes on after', () => {
    const hump = new Track(straightRoute({ hump: { s: 600, rise: 3.5, half: 35 } }));
    const { race, car } = onRoad(520, 40, hump);
    race.meter = 1;
    let air = 0, barInAir = -1, after = false;
    for (let n = 0; n < 6 / DT && !after; n++) {
      race.step(BOOSTING);
      if (car.airborne && car.airTime > 2 * DT) {
        air++;
        if (barInAir < 0) barInAir = race.meter;
        expect(car.boosting).toBe(false);
        expect(race.meter).toBe(barInAir);
      } else if (air > 30 && car.boosting) after = true;
    }
    expect(air).toBeGreaterThan(30);
    expect(barInAir).toBeGreaterThan(0.2);
    expect(after).toBe(true);
  });
});

describe('what a boost does', () => {
  it('adds 13 % ± 3 % to the starter\'s top speed on a long straight', { timeout: 120_000 }, () => {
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

  it('pushes the car itself, so a boost out of a slow corner pulls hard too', () => {
    // at 12 m/s the starter's tyres are already at their limit: a push through them would add
    // nothing, and the flames would only be for show
    const gain = (boost: boolean) => {
      const { race, car } = onRoad(300, 12);
      for (let n = 0; n < 1 / DT; n++) {
        if (boost) race.meter = 1;
        race.step(boost ? BOOSTING : FLAT_OUT);
      }
      return car.speed - 12;
    };
    const plain = gain(false), boosted = gain(true);
    expect(boosted, `1 s from 12 m/s: ${plain.toFixed(1)} m/s plain, ${boosted.toFixed(1)} boosting`).toBeGreaterThan(plain * 1.5);
    expect(boosted).toBeLessThan(plain * 2.2);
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

    void car;

    // filling with a real drift: boostFull once at 1, and again only after the bar has dropped
    // below 0.95 (burning while still drifting: the bar falls by BOOST.burn - fill a second)
    const d = onLoop();
    events = run(d.race, d.drive, 9);
    expect(d.race.meter).toBe(1);
    expect(count(events, 'boostFull')).toBe(1);
    events = run(d.race, d.drive, 1);
    expect(count(events, 'boostFull')).toBe(0);
    const net = BOOST.burn - BOOST.fill * traitsFor(d.car.def.id).boostFill;
    // burn until the bar is down to `to` (by the meter, not by a time from the net rate: a slide that
    // brushes the wall fills a little less, and the wall ride now straightens the car more firmly)
    const burnTo = (to: number) => {
      const e: RaceEvent[] = [];
      for (let n = 0; n < Math.round(((1 - to) / net) * 3 / DT) && d.race.meter > to; n++) {
        d.race.step(d.drive(true));
        e.push(...d.race.events);
      }
      expect(d.car.drifting).toBe(true);
      return e;
    };
    // drift on until the bar is full again (at most 3 s)
    const refill = () => {
      const e: RaceEvent[] = [];
      for (let n = 0; n < Math.round(3 / DT) && d.race.meter < 1; n++) {
        d.race.step(d.drive());
        e.push(...d.race.events);
      }
      return e;
    };
    events = burnTo(0.96); // not re-armed
    expect(d.race.meter).toBeGreaterThan(0.95);
    expect(d.race.meter).toBeLessThan(0.97);
    events.push(...refill());
    expect(d.race.meter).toBe(1);
    expect(count(events, 'boostFull')).toBe(0);
    events = burnTo(0.9); // re-armed
    expect(d.race.meter).toBeLessThan(0.95);
    events.push(...refill());
    expect(d.race.meter).toBe(1);
    expect(count(events, 'boostFull')).toBe(1);
  });
});
