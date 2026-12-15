import { describe, it, expect, vi, afterEach } from 'vitest';
import { CARS, CAR_BY_ID, type CarDef } from '../src/car/carDefs';
import { Vehicle, DT } from '../src/car/physics';
import { RIVALS, RIVAL_BY_ID, rivalCar, playerCar } from '../src/game/roster';
import { AIDriver, PILOT } from '../src/game/ai';
import { Race, type Racer, type EventDef } from '../src/game/race';
import { BOOST, roll } from '../src/game/boost';
import { traitsFor, type RivalTune } from '../src/game/gameplay';
import { IDLE, SPRINT, straightRoute } from './flightFixtures';
import { Track } from '../src/world/track';
import { defaultCarSetup } from '../src/core/save';

// The rivals' tune comes from a stand-in in 'rivals and wing gates' (B replaces today's stub, whose
// rules are B's to set): a test sets pace.tune, and every rival drives with it.
const pace = vi.hoisted(() => ({ tune: null as Partial<import('../src/game/gameplay').RivalTune> | null }));
vi.mock('../src/game/rivalPace', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/game/rivalPace')>();
  const { DEFAULT_TUNE } = await import('../src/game/gameplay');
  return {
    ...real,
    tuneRival: (...a: Parameters<typeof real.tuneRival>) => {
      real.tuneRival(...a);
      if (pace.tune) Object.assign(a[1].tune, DEFAULT_TUNE, pace.tune);
    },
  };
});

const CLASSES = ['A', 'B', 'C', 'D'];
const noTrack = {} as Track;

describe('the garage', () => {
  it('has nine cars, at least two in each class, with unique ids', () => {
    expect(CARS.length).toBe(9);
    for (const c of CLASSES) expect(CARS.filter((d) => d.cls === c).length).toBeGreaterThanOrEqual(2);
    expect(new Set(CARS.map((d) => d.id)).size).toBe(CARS.length);
  });

  it('every car can reach its top speed in top gear before the redline', () => {
    for (const d of CARS) {
      const p = d.physics;
      const top = Math.cbrt((p.powerKW * 1000) / p.drag); // m/s where power meets drag
      const ratio = p.gears[p.gears.length - 1] * p.final;
      const atRedline = ((p.redline / 60) * Math.PI * 2 / ratio) * d.wheelR;
      expect(atRedline, d.id).toBeGreaterThan(top * 0.97);
    }
  });

  it('the electric car pulls flat out from a standstill and has one gear, no exhaust', () => {
    const ev = CAR_BY_ID.petrel;
    expect(ev.electric).toBe(true);
    expect(ev.physics.gears.length).toBe(1);
    expect(ev.exhausts).toBe(0);
    expect(ev.sound.cylinders).toBe(0);
    const motor = new Vehicle(ev, noTrack);
    expect(motor.torqueShape(0)).toBe(1);
    expect(motor.torqueShape(0.25)).toBe(1);
    // then constant power: torque falls as the revs rise
    expect(motor.torqueShape(0.6) * 0.6).toBeCloseTo(motor.torqueShape(0.9) * 0.9, 5);
    // a petrol engine builds torque with revs
    const engine = new Vehicle(CAR_BY_ID.albatross, noTrack);
    expect(engine.torqueShape(0)).toBeLessThan(engine.torqueShape(0.6));
  });

  it('the electric car out-launches the petrol hypercar off the line', () => {
    const launch = (d: CarDef) => {
      const v = new Vehicle(d, noTrack);
      const p = d.physics;
      const omega = (5 / d.wheelR) * p.gears[0] * p.final; // engine rad/s at 5 m/s in first
      const rpm = Math.max(p.idle, (omega * 60) / (Math.PI * 2));
      return (v.peakTorque * v.torqueShape(rpm / p.redline) * p.gears[0] * p.final) / d.wheelR / v.mass;
    };
    expect(launch(CAR_BY_ID.petrel)).toBeGreaterThan(launch(CAR_BY_ID.albatross) * 0.85);
  });
});

describe('rivals race in your class', () => {
  it('every rival gets a car of the player\'s class in an open event', () => {
    for (const cls of CLASSES) for (const r of RIVALS) {
      expect(CAR_BY_ID[rivalCar(r, CLASSES, cls)].cls, `${r.id} in ${cls}`).toBe(cls);
    }
  });

  it('a rival keeps their own car when it is in the class, else their favourite that is', () => {
    expect(rivalCar(RIVAL_BY_ID.mags, CLASSES, 'A')).toBe('albatross');
    expect(rivalCar(RIVAL_BY_ID.nyx, CLASSES, 'A')).toBe('petrel');
    expect(rivalCar(RIVAL_BY_ID.dario, CLASSES, 'B')).toBe('skua');
    expect(rivalCar(RIVAL_BY_ID.pia, CLASSES, 'D')).toBe('puffin');
    expect(rivalCar(RIVAL_BY_ID.celeste, CLASSES, 'D')).toBe('kittiwake');
  });

  it('a grid in one class still mixes both of its cars', () => {
    for (const cls of CLASSES) {
      const cars = new Set(RIVALS.map((r) => rivalCar(r, CLASSES, cls)));
      expect(cars.size, cls).toBe(2);
    }
  });

  it('without a class to match, or one the event bans, rivals pick an allowed car', () => {
    expect(rivalCar(RIVAL_BY_ID.mags, ['C', 'D'])).toBe('shearwater');
    expect(rivalCar(RIVAL_BY_ID.mags, ['C', 'D'], 'A')).toBe('shearwater');
    expect(rivalCar(RIVAL_BY_ID.pia, ['C', 'D'])).toBe('puffin');
  });

  it('the player keeps their car when allowed, else the fastest owned, else a loan', () => {
    expect(playerCar(['puffin', 'albatross'], 'albatross', CLASSES)).toEqual({ id: 'albatross', loan: false });
    expect(playerCar(['puffin', 'albatross'], 'albatross', ['C', 'D'])).toEqual({ id: 'puffin', loan: false });
    expect(playerCar(['puffin'], 'puffin', ['B'])).toEqual({ id: 'gannet', loan: true });
  });
});

describe('rivals and wing gates', () => {
  // gates are free (no wing to charge), and a rival's tune says whether it takes them (airWill).
  // On a fixture road: a straight with one wing gate over a valley, so the test fits every city
  const track = new Track(straightRoute({ gates: [{ from: 1000, to: 1220 }], valley: { from: 980, to: 1240, depth: 25 } }));
  const gate = track.gates[0];
  const def: EventDef = { ...SPRINT, rivals: ['mags'] };
  afterEach(() => { pace.tune = null; });

  /** The road sample m metres past the gate's lip (negative: before it). */
  const fromLip = (m: number) => track.idx(gate.launch + Math.round(m / track.ds));

  /** Two-car race with the rival's tune set: the rival `rivalBefore` m short of the lip on its
   *  kicker lane, the player at road sample `playerAt`, already racing. */
  function setup(tune: Partial<RivalTune>, rivalBefore: number, playerAt: number, playerSpeed = 30) {
    pace.tune = tune;
    const race = new Race(def, track);
    const m = RIVAL_BY_ID.mags;
    const rival = race.addRacer(m.id, m.short, CAR_BY_ID.albatross, defaultCarSetup(m.colour), m.colour, m.style, 0);
    const player = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, 1);
    const place = (r: Racer, i: number, speed: number, lat = 0) => {
      r.car.placeOnRoad(i, lat, speed);
      r.lastIndex = r.car.index;
      r.progress = track.sAt(r.lastIndex) - track.sAt(track.startIndex);
    };
    place(rival, fromLip(-rivalBefore), 32, gate.side * (gate.latIn + gate.latOut) * 0.5);
    place(player, playerAt, playerSpeed);
    race.state = 'racing';
    race.countdown = 0;
    return { race, rival, player };
  }

  it('a rival glides a gate with an empty bar, then lands and frees the gate', () => {
    const { race, rival } = setup({ airWill: 1, boostWill: 0 }, 150, fromLip(400));
    rival.wing = 0;
    race.step(IDLE);
    expect(rival.gate).toBe(0);
    expect(rival.car.holoSolid).toBe(false);
    let glided = false, landed = 0;
    for (let n = 0; n < 15 / DT && !landed; n++) {
      race.step(IDLE);
      glided ||= !!rival.car.glideGate;
      landed = rival.car.events.glideEnd;
    }
    expect(glided).toBe(true);
    expect(landed).toBe(1);
    expect(rival.gate).toBe(-1);
    expect(rival.car.holoSolid).toBe(true);
  });

  it('with airWill 0 a rival never takes a gate', () => {
    const { race, rival } = setup({ airWill: 0 }, 150, fromLip(400));
    let glided = false;
    for (let n = 0; n < 8 / DT; n++) {
      race.step(IDLE);
      expect(rival.gate).toBe(-1);
      glided ||= !!rival.car.glideGate;
    }
    expect(glided).toBe(false);
  });

  it('below 1, airWill takes a repeatable share of the gates (per rival, gate and lap)', () => {
    // the roll is a fixed number for each rival, gate and lap, with no Math.random
    const share = (w: number) => {
      let n = 0;
      for (let ri = 0; ri < 6; ri++) for (let gi = 0; gi < 4; gi++) for (let lap = 0; lap < 25; lap++) if (roll(ri, gi, lap) < w) n++;
      return n / 600;
    };
    expect(share(0.3)).toBeCloseTo(0.3, 1);
    expect(share(0.7)).toBeCloseTo(0.7, 1);
    expect(roll(2, 1, 3)).toBe(roll(2, 1, 3));
    // the rival (racer 0) on this gate (0), lap 0: it takes the gate just when the roll is under its airWill
    const w = roll(0, 0, 0);
    expect(w).toBeGreaterThan(0.02);
    expect(w).toBeLessThan(0.98);
    const keen = setup({ airWill: w + 0.01 }, 150, fromLip(400));
    keen.race.step(IDLE);
    expect(keen.rival.gate).toBe(0);
    const shy = setup({ airWill: w - 0.01 }, 150, fromLip(400));
    shy.race.step(IDLE);
    expect(shy.rival.gate).toBe(-1);
  });

  it('never raises a gate in front of a player who has not opened it', () => {
    // the player behind on the run-up, its gate not open yet: no rival gets it
    const near = setup({ airWill: 1 }, 150, fromLip(-250));
    near.race.step(IDLE);
    expect(near.rival.gate).toBe(-1);
    // a rival lined up gives the gate back when the player, too slow for it, closes in ahead of it
    const { race, rival, player } = setup({ airWill: 1 }, 150, fromLip(1200));
    race.step(IDLE);
    expect(rival.gate).toBe(0);
    player.car.placeOnRoad(fromLip(-60), 0, 10);
    player.lastIndex = player.car.index;
    for (let n = 0; n < 2 / DT && rival.gate >= 0; n++) race.step(IDLE);
    expect(rival.gate).toBe(-1);
    expect(rival.car.glideGate).toBe(null);
  });

  it('a rival fills its bar only by drifting, as the player does', () => {
    const { race, rival } = setup({ airWill: 0, boostWill: 0 }, 400, fromLip(1200));
    rival.wing = 0;
    const fill = (race as unknown as { rivalWings(dt: number): void }).rivalWings.bind(race);
    // waiting, or flying, fills nothing
    rival.car.drifting = false;
    rival.car.driftAngle = 0;
    for (let n = 0; n < 120; n++) fill(DT);
    expect(rival.wing).toBe(0);
    // a full slide at speed fills BOOST.fill a second (× the car's boostFill), by the player's
    // rule: × cleanBonus once clean for cleanAfter s, × zoneBonus in a drift zone
    rival.car.drifting = true;
    rival.car.driftAngle = 0.5;
    rival.car.vx = 0; rival.car.vz = 40;
    const clean = race.time - rival.knockAt > BOOST.cleanAfter ? BOOST.cleanBonus : 1;
    const zone = race.track.zoneAt[rival.car.index] >= 0 ? BOOST.zoneBonus : 1;
    for (let n = 0; n < 120; n++) fill(DT);
    expect(rival.wing).toBeCloseTo(BOOST.fill * clean * zone * traitsFor(rival.car.def.id).boostFill, 2);
    // and nothing while it burns
    const was = rival.wing;
    rival.car.boosting = true;
    for (let n = 0; n < 120; n++) fill(DT);
    expect(rival.wing).toBe(was);
  });

  it('the player\'s glide needs no charge and is reported once, so the banner and the wing sound play', () => {
    const { race, rival, player } = setup({ airWill: 0 }, 2000, fromLip(-150));
    rival.car.placeOnRoad(fromLip(-600), 0, 0);
    player.car.placeOnRoad(fromLip(-150), gate.side * (gate.latIn + gate.latOut) * 0.5, 32);
    race.meter = 0;
    race.autopilot = new AIDriver(player.car, track, PILOT);
    race.autopilot.useGates = true;
    player.car.holoSolid = false;
    let starts = 0, ends = 0, launches = 0;
    for (let n = 0; n < 15 / DT && !ends; n++) {
      race.step(IDLE);
      for (const e of race.events) {
        if (e.type === 'glideStart') starts++;
        if (e.type === 'glideEnd') ends++;
        if (e.type === 'launch' && e.racer === 'player') launches++;
      }
    }
    expect(starts).toBe(1);
    expect(launches).toBe(1);
    expect(ends).toBe(1);
  });
});
