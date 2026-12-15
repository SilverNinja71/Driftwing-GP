import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Track, glideShape, type WingGate } from '../src/world/track';
import { DT, DIVE_MAX_SPEED, type Vehicle } from '../src/car/physics';
import { Race, type RaceEvent } from '../src/game/race';
import { BOOST, FLIGHT, FLIGHT_LINE } from '../src/game/boost';
import { FLY, RAMP, type RampSite } from '../src/world/placements';
import { STARTER_CAR } from '../src/game/gameplay';
import { clamp, lerp, wrapAngle } from '../src/core/math';
import { mulberry32 } from '../src/core/rng';
import { CAR_BY_ID } from '../src/car/carDefs';
import { defaultCarSetup } from '../src/core/save';
import { FLAT_OUT, SPRINT, placeAt, roadS, soloRace, straightRoute } from './flightFixtures';

// Ramp flights and wing gates (A3 to A5): launches, the flight line, steering and diving in the air,
// the caps, landings and rings, and rewinds. On fixture roads, so the tests hold for every city.

const LIP = 600;
const CREST = 1200;
const kicker: RampSite = { s: LIP, kind: 'kicker' };
const kickerRoad = new Track(straightRoute({ ramps: [kicker] }));
const ringRoad = new Track(straightRoute({ ramps: [kicker], rings: [{ ramp: 0, t: 0.5 }] }));
const crestRoad = new Track(straightRoute({ ramps: [{ s: CREST, kind: 'crest' }], hump: { s: CREST, rise: 3.5, half: 35 } }));
// a wing gate over a gorge 25 m deep, and the same gate over flat ground (the dive's floor binds)
const gateRoad = new Track(straightRoute({ gates: [{ from: 1000, to: 1220 }], valley: { from: 1010, to: 1210, depth: 25 } }));
const flatGateRoad = new Track(straightRoute({ gates: [{ from: 1000, to: 1220 }] }));

const realRandom = Math.random;
beforeEach(() => { Math.random = mulberry32(9); });
afterEach(() => { Math.random = realRandom; });

interface FlyOpts {
  /** road metres and speed to start from (and lateral) */
  s: number;
  v: number;
  lat?: number;
  /** burn a bar that never runs out, flat out, all the way */
  boost?: boolean;
  /** in the air (the owner's flight law): steer banks, the throttle dives while the line's fraction is
   *  in dive's [from, to), the brake climbs in climb's; otherwise neither is held */
  steer?: number;
  dive?: { from?: number; to?: number };
  climb?: { from?: number; to?: number };
  /** called before every step */
  each?: (car: Vehicle, race: Race) => void;
  race?: ReturnType<typeof soloRace>;
}

interface Trace {
  race: Race;
  car: Vehicle;
  /** speed at the foot of a kicker (or 30 m before a crest's top), and on the step it flew */
  approach: number;
  lift: number;
  liftS: number;
  launches: Extract<RaceEvent, { type: 'launch' }>[];
  land?: Extract<RaceEvent, { type: 'land' }>;
  landS: number;
  landLat: number;
  /** the line's fraction on the last flying step */
  landT: number;
  line: WingGate | null;
  lineIndex: number;
  flyTime: number;
  /** highest above the road under the car; furthest from the road's centre (ramps) and off the
   *  line (gates); deepest under the line; lowest over the ground while diving under it */
  maxH: number;
  maxLat: number;
  maxOff: number;
  maxBelow: number;
  minDiveClear: number;
  /** gates: the line's fraction where a dive first came down onto the landing road (NaN never);
   *  maxBelow and minDiveClear are measured before it */
  sinkT: number;
  maxSpeed: number;
  maxDive: number;
  wing: number;
  /** longest airtime without a flight */
  hop: number;
  burst: number;
  rings: number;
  skills: { kind: string; points: number; label: string }[];
}

/** The height of a line at fraction t, with the landing's pull (no rings). */
function lineAt(g: WingGate, t: number) {
  const tc = clamp(t, 0, 1);
  return lerp(g.start[1], g.target[1], tc) + g.apex * glideShape(tc) - 0.45 * clamp((t - 0.85) / 0.15, 0, 1);
}

/** Drive the starter at speed v from road metres s, fly whatever throws it, and trace it. */
function fly(track: Track, o: FlyOpts): Trace {
  const solo = o.race ?? soloRace(track, STARTER_CAR);
  const { race, player, car } = solo;
  if (!o.race) placeAt(race, player, o.s, o.v, o.lat ?? 0);
  const tr: Trace = {
    race, car, approach: 0, lift: 0, liftS: 0, launches: [], landS: 0, landLat: 0, landT: 0, line: null, lineIndex: -1,
    flyTime: 0, maxH: 0, maxLat: 0, maxOff: 0, maxBelow: 0, minDiveClear: Infinity, sinkT: NaN, maxSpeed: 0, maxDive: 0, wing: 0,
    hop: 0, burst: 0, rings: 0, skills: [],
  };
  const foot = track.def.ramps?.[0]?.kind === 'crest' ? (track.def.ramps[0].s - 30) : LIP - RAMP.len;
  for (let n = 0; n < 20 / DT; n++) {
    const flying = !!car.glideGate;
    const s = roadS(track, car.x, car.z, car.index);
    if (!tr.approach && s >= foot) tr.approach = car.speed;
    if (o.boost) race.meter = 1;
    o.each?.(car, race);
    const within = (w?: { from?: number; to?: number }) => !!w && flying && car.glideT >= (w.from ?? 0) && car.glideT < (w.to ?? Infinity);
    const hold = o.boost || car.speed < o.v ? 1 : 0;
    race.step({
      ...FLAT_OUT, wing: !!o.boost,
      throttle: flying ? (within(o.dive) ? 1 : 0) : hold,
      brake: flying ? (within(o.climb) ? 1 : 0) : !o.boost && car.speed > o.v + 1 ? 0.2 : 0,
      steer: flying ? o.steer ?? 0 : 0,
    });
    for (const e of race.events) {
      if (e.type === 'launch' && e.racer === 'player') tr.launches.push(e);
      if (e.type === 'ring' && e.racer === 'player') tr.rings++;
      if (e.type === 'skill') tr.skills.push({ kind: e.kind, points: e.points, label: e.label });
    }
    const g = car.glideGate;
    if (!flying && g) {
      tr.lift = car.speed;
      tr.liftS = s;
      tr.line = g;
      tr.lineIndex = car.glideGateIndex;
    }
    if (car.airborne && !g) tr.hop = Math.max(tr.hop, car.airTime);
    if (g) {
      tr.flyTime += DT;
      tr.landT = car.glideT;
      tr.wing = Math.max(tr.wing, car.wingDeploy);
      tr.maxSpeed = Math.max(tr.maxSpeed, car.speed);
      tr.maxDive = Math.max(tr.maxDive, car.dive);
      const ground = track.ground(car.x, car.z, car.index).y;
      tr.maxH = Math.max(tr.maxH, car.y - ground);
      tr.maxLat = Math.max(tr.maxLat, Math.abs(car.lat));
      const ux = (g.target[0] - g.start[0]) / g.span, uz = (g.target[2] - g.start[2]) / g.span;
      const px = car.x - g.start[0], pz = car.z - g.start[2];
      tr.maxOff = Math.max(tr.maxOff, Math.abs(px * uz - pz * ux));
      const below = lineAt(g, car.glideT) - car.y;
      if (car.diveLanding && Number.isNaN(tr.sinkT)) tr.sinkT = car.glideT;
      if (Number.isNaN(tr.sinkT)) {
        tr.maxBelow = Math.max(tr.maxBelow, below);
        if (car.dive > 0 && below > 0.5) tr.minDiveClear = Math.min(tr.minDiveClear, car.y - ground);
      }
    }
    const land = race.events.find((e): e is Extract<RaceEvent, { type: 'land' }> => e.type === 'land' && e.racer === 'player');
    if (land) {
      tr.land = land;
      tr.landS = roadS(track, car.x, car.z, car.index);
      tr.landLat = car.lat;
      tr.burst = car.boost;
      break;
    }
  }
  return tr;
}

/** A flight that flew, landed clean on the asphalt and wasn't rescued. */
function expectCleanLanding(tr: Trace, what: string) {
  expect(tr.launches.length, what).toBe(1);
  expect(tr.land, what).toBeDefined();
  expect(tr.land!.rescued, what).toBe(false);
  expect(tr.land!.clean, what).toBe(true);
  expect(Math.abs(tr.landLat), what).toBeLessThan(tr.race.track.halfW[tr.car.index]);
}

/** The ramp corridor: the wing stays over the asphalt. */
const rampEdge = (t: Track, s: number) => Math.max(1.5, t.halfW[Math.round(s / t.ds)] - FLY.wingHalfSpan);

describe('ramp flights', () => {
  it('at 30 m/s a kicker opens the wing: 50 m or more, down on the asphalt within 3 s', () => {
    const tr = fly(kickerRoad, { s: LIP - 80, v: 30 });
    expectCleanLanding(tr, '30 m/s');
    expect(tr.launches[0].via).toBe('ramp');
    expect(tr.lineIndex).toBe(FLIGHT_LINE);
    expect(tr.race.flights.length).toBe(1);
    expect(tr.wing).toBeGreaterThan(0.9);
    expect(tr.landS - tr.liftS).toBeGreaterThanOrEqual(50);
    expect(tr.flyTime).toBeLessThanOrEqual(FLIGHT.rampMaxTime);
  });

  it('at 45 and 70 m/s, and 90 boosting, it lands by t 1.1, under 12 m, no slower than it came', () => {
    for (const [v, boost] of [[45, false], [70, false], [90, true]] as const) {
      const what = `${v} m/s`;
      const tr = fly(kickerRoad, { s: LIP - 120, v, boost });
      expectCleanLanding(tr, what);
      expect(tr.approach, what).toBeGreaterThan(v - 3);
      expect(tr.landT, what).toBeLessThanOrEqual(1.1);
      expect(tr.flyTime, what).toBeLessThanOrEqual(FLIGHT.rampMaxTime);
      expect(tr.maxH, what).toBeLessThanOrEqual(FLIGHT.maxHeight);
      expect(tr.lift, what).toBeGreaterThanOrEqual(tr.approach - 0.5);
      // and the air doesn't slow it either
      expect(tr.maxSpeed, what).toBeLessThan(tr.lift + 0.5);
      expect(tr.car.speed, what).toBeGreaterThan(tr.lift - 1.5);
    }
  });

  it('a crest throws a fast car the same way', () => {
    for (const v of [45, 70]) {
      const tr = fly(crestRoad, { s: CREST - 120, v });
      expectCleanLanding(tr, `${v} m/s`);
      expect(tr.landS - tr.liftS).toBeGreaterThan(60);
      expect(tr.maxH).toBeLessThanOrEqual(FLIGHT.maxHeight);
      expect(tr.landT).toBeLessThanOrEqual(1.1);
    }
  });

  it('just over the launch speed the wing gives a short, low hop, not a float', () => {
    for (const v of [22.5, 24]) {
      const what = `${v} m/s`;
      const tr = fly(kickerRoad, { s: LIP - 60, v });
      expectCleanLanding(tr, what);
      expect(tr.flyTime, what).toBeLessThan(1.4);
      expect(tr.maxH, what).toBeLessThan(3);
      expect(tr.landS - tr.liftS, what).toBeLessThan(RAMP.minFlight + 3);
    }
  });

  it('at 18 m/s a kicker only hops: no wing', () => {
    const tr = fly(kickerRoad, { s: LIP - 60, v: 18 });
    expect(tr.hop).toBeGreaterThan(0.2);
    expect(tr.launches).toEqual([]);
    expect(tr.line).toBe(null);
    expect(tr.race.flights.length).toBe(0);
    expect(tr.car.wingDeploy).toBe(0);
  });

  it('driving the wrong way over a kicker throws nothing: no flight, no rescue', () => {
    for (const v of [25, 35]) {
      const { race, player, car } = soloRace(kickerRoad, STARTER_CAR);
      placeAt(race, player, LIP + 60, 0);
      car.heading += Math.PI;
      car.vx = Math.sin(car.heading) * v;
      car.vz = Math.cos(car.heading) * v;
      const seen: string[] = [];
      let passed = false;
      for (let n = 0; n < 5 / DT; n++) {
        race.step(FLAT_OUT);
        for (const e of race.events) if (e.type === 'launch' || e.type === 'land' || e.type === 'respawn') seen.push(e.type);
        if (roadS(kickerRoad, car.x, car.z, car.index) < LIP - 30) passed = true;
        expect(car.glideGate, `${v} m/s`).toBe(null);
      }
      expect(seen, `${v} m/s`).toEqual([]);
      expect(passed, `${v} m/s: back past the kicker`).toBe(true);
      expect(race.flights.length).toBe(0);
    }
  });

  it('half steer lands 2.5 m or more to that side, with the wing over the asphalt all the way', () => {
    for (const [v, boost] of [[45, false], [90, true]] as const) for (const steer of [-0.5, 0.5]) {
      const what = `${v} m/s, steer ${steer}`;
      const tr = fly(kickerRoad, { s: LIP - 120, v, boost, steer });
      expectCleanLanding(tr, what);
      // steering right (+) lands on the road's right (+lat)
      expect(tr.landLat * Math.sign(steer), what).toBeGreaterThanOrEqual(2.5);
      expect(tr.maxLat, what).toBeLessThanOrEqual(rampEdge(kickerRoad, LIP + 40) + 0.01);
    }
  });

  it('full steer held rolls the wing past 60 degrees: it folds and the car comes down, never rescued', () => {
    // the owner's flight law (flightControls.test): a held bank rolls over in under a second
    for (const steer of [-1, 1]) {
      const tr = fly(kickerRoad, { s: LIP - 120, v: 45, steer });
      expect(tr.launches.length).toBe(1);
      expect(tr.land, `steer ${steer}`).toBeDefined();
      expect(tr.land!.clean).toBe(false);
      expect(tr.land!.rescued).toBe(false);
      expect(tr.flyTime).toBeLessThan(1);
    }
  });

  it('a dive lands 15 m or more sooner, gently', () => {
    for (const v of [45, 70]) {
      const plain = fly(kickerRoad, { s: LIP - 120, v });
      const dive = fly(kickerRoad, { s: LIP - 120, v, dive: {} });
      expectCleanLanding(dive, `${v} m/s`);
      expect(dive.maxDive).toBeGreaterThan(0.9);
      expect(dive.landS, `${v} m/s`).toBeLessThanOrEqual(plain.landS - 15);
    }
  });

  it('a perfect landing pays 2.0 s of burst and 1500 points, a clean one 1.5 s and 1000', () => {
    const perfect = fly(kickerRoad, { s: LIP - 120, v: 45 });
    expectCleanLanding(perfect, 'straight');
    expect(perfect.land!.perfect).toBe(true);
    expect(perfect.burst).toBeCloseTo(BOOST.landPerfect, 1);
    expect(perfect.skills).toContainEqual({ kind: 'landing', points: 1500, label: 'Perfect landing' });

    // turned 0.25 rad off the road as it lands: clean, not perfect
    const askew = fly(kickerRoad, {
      s: LIP - 120, v: 45,
      each: (car) => {
        if (!car.glideGate || car.glideT < 0.9) return;
        car.heading = kickerRoad.pointAt(car.index).heading + 0.25;
        car.yawRate = 0;
      },
    });
    expectCleanLanding(askew, 'askew');
    expect(askew.land!.perfect).toBe(false);
    expect(askew.burst).toBeCloseTo(BOOST.landClean, 1);
    expect(askew.skills).toContainEqual({ kind: 'landing', points: 1000, label: 'Clean landing' });
  });

  it('a ring adds 3 m/s and 300 points, once, and a quarter second of burst', () => {
    let before = 0, after = 0;
    const tr = fly(ringRoad, {
      s: LIP - 120, v: 35,
      each: (car, race) => {
        if (race.events.some((e) => e.type === 'ring')) after ||= car.speed;
        else if (!after) before = car.speed;
      },
    });
    expectCleanLanding(tr, 'ring');
    expect(tr.rings).toBe(1);
    expect(tr.skills.filter((k) => k.kind === 'ring')).toEqual([{ kind: 'ring', points: 300, label: 'Ring' }]);
    expect(after - before).toBeCloseTo(BOOST.ringKick, 1);
    expect(tr.burst).toBeCloseTo(BOOST.landPerfect + BOOST.perRing, 1);
  });

  it('the caps: 3.0 s and 12 m in the air, a dive up to 78 m/s, and a ring up to max(75, lift-off)', () => {
    // a long flight from a tall kicker at the slowest speed that flies: down (or rescued) by 3.0 s
    const tall = new Track(straightRoute({ ramps: [{ s: LIP, kind: 'kicker', h: 3, flight: 150 }] }));
    const slow = fly(tall, { s: LIP - 60, v: 23 });
    expect(slow.launches.length).toBe(1);
    expect(slow.land).toBeDefined();
    expect(slow.flyTime).toBeLessThanOrEqual(FLIGHT.rampMaxTime + 1.5 * DT);
    // a crest with the road falling away: the line would climb past 12 m over the road
    const cliff = new Track(straightRoute({ ramps: [{ s: CREST, kind: 'crest', flight: 150 }], hump: { s: CREST, rise: 12, half: 40 } }));
    const high = fly(cliff, { s: CREST - 120, v: 45 });
    expectCleanLanding(high, 'cliff');
    expect(high.maxH).toBeLessThanOrEqual(FLIGHT.maxHeight + 0.25);
    // a dive trades height for speed (the owner's law): up to 78 m/s, never past it unless the car took
    // off faster
    const dive30 = fly(kickerRoad, { s: LIP - 120, v: 30, dive: {} });
    expect(dive30.maxSpeed).toBeGreaterThan(dive30.lift + 5);
    expect(dive30.maxSpeed).toBeLessThanOrEqual(DIVE_MAX_SPEED + 1e-6);
    const dive72 = fly(kickerRoad, { s: LIP - 120, v: 72, dive: {} });
    expect(dive72.maxSpeed).toBeGreaterThan(DIVE_MAX_SPEED - 0.5);
    expect(dive72.maxSpeed).toBeLessThanOrEqual(Math.max(DIVE_MAX_SPEED, dive72.lift) + 1e-6);
    // a ring: the same caps
    const ring74 = fly(ringRoad, { s: LIP - 120, v: 74 });
    expect(ring74.rings).toBe(1);
    expect(ring74.maxSpeed).toBeLessThanOrEqual(Math.max(FLIGHT.maxSpeed, ring74.lift) + 1e-6);
    const ring85 = fly(ringRoad, { s: LIP - 120, v: 85, boost: true });
    expect(ring85.rings).toBe(1);
    expect(ring85.maxSpeed).toBeLessThanOrEqual(ring85.lift + 1e-6);
  });

  it('a rewind in mid-flight puts the car back on its own line, and it lands the same', () => {
    const first = fly(kickerRoad, { s: LIP - 120, v: 45 });
    const { race, car } = first;
    const line = first.line!;
    expect(race.flights).toEqual([line]);
    // on past the landing, then back into the flight
    for (let n = 0; n < 0.5 / DT; n++) race.step(FLAT_OUT);
    race.rewindStep(1.4);
    race.endRewind();
    expect(car.glideGate).toBe(line);
    expect(car.glideGateIndex).toBe(FLIGHT_LINE);
    expect(car.glideTime).toBeGreaterThan(0.4);
    expect(car.glideTime).toBeLessThan(first.flyTime - 0.4);
    expect(car.glideT).toBeGreaterThan(0.2);
    expect(car.glideT).toBeLessThan(0.8);
    const again = fly(kickerRoad, { s: 0, v: 45, race: { race, car, player: race.player } });
    expect(again.land?.clean).toBe(true);
    expect(Math.abs(again.landS - first.landS)).toBeLessThan(2);
    expect(race.flights).toEqual([line]);
  });

  it('a second race on the same track leaves the first race\'s lines alone', () => {
    // the first race's car in the air, its line noted
    const takeOff = () => {
      const r = soloRace(kickerRoad, STARTER_CAR);
      placeAt(r.race, r.player, LIP - 120, 45);
      for (let n = 0; n < 6 / DT && !(r.car.glideGate && r.car.glideT > 0.3); n++) r.race.step(FLAT_OUT);
      return r;
    };
    const a = takeOff();
    const line = a.car.glideGate!;
    expect(a.race.flights).toEqual([line]);
    const copy = JSON.stringify(line);
    // a whole flight in another race on the same road
    const b = fly(kickerRoad, { s: LIP - 120, v: 70 });
    expectCleanLanding(b, 'second race');
    expect(b.race.flights.length).toBe(1);
    expect(b.line).not.toBe(line);
    // the first race's line is untouched, and its car lands as it would have alone
    expect(a.race.flights).toEqual([line]);
    expect(JSON.stringify(line)).toBe(copy);
    const rest = fly(kickerRoad, { s: 0, v: 45, race: a });
    expect(rest.land?.clean).toBe(true);
    const alone = fly(kickerRoad, { s: 0, v: 45, race: takeOff() });
    expect(rest.landS).toBeCloseTo(alone.landS, 6);
  });
});

describe('cars in the air', () => {
  it('two cars launching 2 m apart, angled 0.2 rad towards each other, both land clean with no speed lost', () => {
    // two cars on the same controls, side by side, 2 m apart (centres) over the lip
    const race = new Race(SPRINT, kickerRoad);
    const left = race.addRacer('left', 'Left', CAR_BY_ID[STARTER_CAR], defaultCarSetup(), '#f00', null, 1);
    const right = race.addRacer('player', 'You', CAR_BY_ID[STARTER_CAR], defaultCarSetup(), '#fff', null, 0);
    race.state = 'racing';
    race.countdown = 0;
    placeAt(race, left, LIP - 60, 40, -1);
    placeAt(race, right, LIP - 60, 40, 1);
    const cars = [left.car, right.car];
    const lift = [0, 0], low = [Infinity, Infinity], lands: Extract<RaceEvent, { type: 'land' }>[] = [];
    let angled = false, impacts = 0, chainLost = 0, gap = Infinity;
    for (let n = 0; n < 8 / DT && lands.length < 2; n++) {
      race.step(FLAT_OUT);
      for (const e of race.events) {
        if (e.type === 'land') lands.push(e);
        if (e.type === 'impact') impacts++;
        if (e.type === 'chainLost') chainLost++;
      }
      // once both fly, each turns 0.2 rad towards the other (as a drift onto the kicker leaves it)
      if (!angled && cars.every((c) => c.glideGate)) {
        angled = true;
        cars.forEach((c, k) => {
          c.heading += k === 0 ? -0.2 : 0.2;
          const v = Math.hypot(c.vx, c.vz);
          c.vx = Math.sin(c.heading) * v;
          c.vz = Math.cos(c.heading) * v;
          lift[k] = v;
        });
        expect(Math.hypot(cars[0].x - cars[1].x, cars[0].z - cars[1].z)).toBeCloseTo(2, 0);
      }
      cars.forEach((c, k) => { if (angled && c.glideGate) low[k] = Math.min(low[k], Math.hypot(c.vx, c.vz)); });
      // with both wings out, side by side, the wings' tips never pass into the other car
      if (angled && cars.every((c) => c.glideGate && c.wingDeploy > 0.999) && Math.abs(cars[0].z - cars[1].z) < cars[0].def.length) {
        gap = Math.min(gap, Math.abs(cars[0].x - cars[1].x));
      }
    }
    expect(gap).toBeGreaterThan(2 * FLY.wingHalfSpan - 1e-6);
    expect(gap, 'they flew side by side').toBeLessThan(2 * FLY.wingHalfSpan + 1);
    expect(angled).toBe(true);
    expect(lands.map((e) => e.racer).sort()).toEqual(['left', 'player']);
    for (const e of lands) {
      expect(e.rescued, e.racer).toBe(false);
      expect(e.clean, e.racer).toBe(true);
    }
    cars.forEach((c, k) => expect(low[k], `car ${k}: lowest speed in the air`).toBeGreaterThan(lift[k] - 0.05));
    expect(impacts).toBe(0);
    expect(chainLost).toBe(0);
  });
});

describe('wing gates', () => {
  const gate = gateRoad.gates[0];
  const lane = gate.side * (gate.latIn + gate.latOut) * 0.5;
  const lipS = gate.launch * gateRoad.ds, landS = gate.land * gateRoad.ds;
  const glide = (o: Omit<FlyOpts, 's'>, road = gateRoad) => fly(road, { s: lipS - 200, lat: lane, ...o });

  it('a gate glide steered at 0.3 (a bank short of the corridor letting go) stays within 6 m of its line', () => {
    // held, 0.3 banks the wing to ~47 degrees; at 0.4 it banks past 55 and the corridor lets go, and full
    // steer rolls it over (flightControls.test)
    for (const steer of [-0.3, 0.3]) {
      const tr = glide({ v: 45, steer });
      expectCleanLanding(tr, `steer ${steer}`);
      expect(tr.launches[0].via).toBe('gate');
      expect(tr.maxOff).toBeGreaterThan(FLY.gateLean - 0.5);
      expect(tr.maxOff).toBeLessThanOrEqual(FLY.gateLean + 0.01);
    }
  });

  it('a gate dive stays within 22 m under its line, over the landing\'s height and 3 m over the ground until the landing road', () => {
    for (const v of [32, 45, 75]) {
      const what = `${v} m/s`;
      const tr = glide({ v, dive: {} });
      expectCleanLanding(tr, what);
      expect(tr.maxDive, what).toBeGreaterThan(0.9);
      // over this gorge the landing's own height + FLIGHT.diveClear is the floor that binds (~5 m under the line)
      expect(tr.maxBelow, what).toBeGreaterThan(4);
      expect(tr.maxBelow, what).toBeLessThanOrEqual(FLIGHT.diveDepth + 0.15);
      expect(tr.minDiveClear, what).toBeGreaterThanOrEqual(FLIGHT.gateDiveFloor - 0.2);
      expect(tr.sinkT, what).toBeGreaterThanOrEqual(FLIGHT.landFromGate);
    }
    // over flat ground the floor holds it higher
    const gorge = glide({ v: 45, dive: {} });
    const flat = glide({ v: 45, dive: {} }, flatGateRoad);
    expectCleanLanding(flat, 'flat');
    expect(flat.maxBelow).toBeGreaterThan(1);
    expect(flat.maxBelow).toBeLessThan(gorge.maxBelow - 1);
    expect(flat.minDiveClear).toBeGreaterThanOrEqual(FLIGHT.gateDiveFloor - 0.2);
  });

  it('a gate dive lands at 78 m/s, in less time from 45 m/s or slower, on the road past the gate\'s landing', () => {
    // the owner's dive is for speed (flightControls.test: 150 mph or more at the landing), and from 78 m/s
    // its gentle touchdown onto the landing road (from t 0.84) runs 10-35 m past the plain glide's
    for (const road of [gateRoad, flatGateRoad]) for (const v of [32, 45, 75]) {
      const what = `${road === gateRoad ? 'gorge' : 'flat'}, ${v} m/s`;
      const plain = glide({ v }, road);
      const dive = glide({ v, dive: {} }, road);
      expectCleanLanding(plain, what);
      expectCleanLanding(dive, what);
      if (road === gateRoad) expect(Math.abs(plain.landS - landS), what).toBeLessThan(4);
      expect(dive.car.speed, what).toBeCloseTo(DIVE_MAX_SPEED, 0);
      expect(dive.burst, what).toBeGreaterThan(1);
      expect(dive.landS, what).toBeGreaterThan(plain.landS);
      expect(dive.landS, what).toBeLessThanOrEqual(landS + 40);
      if (v <= 45) expect(dive.flyTime, what).toBeLessThan(plain.flyTime - 1);
    }
  });

  it('a dive held only before t 0.10 never takes the car down off its line', () => {
    // the owner's law: the dive goes down from t 0.10 (its nose-down pitch gains speed from the start)
    const plain = glide({ v: 45 });
    const early = glide({ v: 45, dive: { to: 0.1 } });
    expectCleanLanding(early, 'early');
    expect(early.maxDive).toBeGreaterThan(0.9);
    expect(early.maxBelow).toBeLessThanOrEqual(plain.maxBelow + 0.05);
    expect(early.maxSpeed).toBeGreaterThan(plain.maxSpeed + 2);
    expect(Math.abs(early.landS - plain.landS)).toBeLessThan(0.5);
  });

  it('a rewind out of a glide flown at minSpeed + 1 takes the car back to the open gate, and it flies again', () => {
    const { race, player, car } = soloRace(gateRoad, STARTER_CAR);
    placeAt(race, player, lipS - 200, gate.minSpeed + 3, lane);
    // it opens the gate at minSpeed + 3, then eases to minSpeed + 1 for the last 60 m (an open gate
    // stays open down to minSpeed; a closed one needs minSpeed + 2)
    const drive = () => {
      const s = roadS(gateRoad, car.x, car.z, car.index);
      const v = car.glideGate ? Infinity : s < lipS - 60 ? gate.minSpeed + 3 : gate.minSpeed + 1;
      return { ...FLAT_OUT, throttle: car.speed < v ? 1 : 0, brake: car.speed > v + 0.3 ? 0.4 : 0 };
    };
    // the launches in the next 10 s, each with the speed on the step before it
    const launches = () => {
      const seen: { t: number; v: number }[] = [];
      for (let n = 0; n < 10 / DT && !(car.glideGate && car.glideTime > 0.3); n++) {
        const v = car.speed;
        race.step(drive());
        for (const e of race.events) if (e.type === 'launch') seen.push({ t: race.time, v });
      }
      return seen;
    };
    const first = launches();
    expect(first.length).toBe(1);
    expect(first[0].v).toBeLessThan(gate.minSpeed + 2);
    // back 0.5 s: on the run-up again, just short of the lip, the gate still open
    race.rewindStep(0.5);
    race.endRewind();
    expect(car.glideGate).toBe(null);
    expect(car.speed).toBeLessThan(gate.minSpeed + 2);
    const again = launches();
    expect(again.length).toBe(1);
    expect(car.glideGate).toBe(gateRoad.gates[0]);
  });

  it('at 95 m/s a car glides the gate and lands without a rescue', () => {
    const tr = glide({ v: 95, boost: true });
    expect(tr.lift).toBeGreaterThan(92);
    expectCleanLanding(tr, '95 m/s');
    expect(Math.abs(tr.landS - landS)).toBeLessThan(4);
    // a gate glide over 70 m/s eases back towards it (2.5 m/s²)
    expect(tr.car.speed).toBeLessThan(tr.lift - 4);
    expect(tr.car.speed).toBeGreaterThan(70);
    expect(Math.abs(wrapAngle(tr.car.heading - gateRoad.pointAt(tr.car.index).heading))).toBeLessThan(0.12);
  });
});
