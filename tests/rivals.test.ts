import { describe, it, expect } from 'vitest';
import { CARS, CAR_BY_ID, type CarDef } from '../src/car/carDefs';
import { Vehicle, DT } from '../src/car/physics';
import { RIVALS, RIVAL_BY_ID, rivalCar, playerCar } from '../src/game/roster';
import { AIDriver, PILOT } from '../src/game/ai';
import { EVENT_BY_ID } from '../src/game/events';
import { Race, type Racer } from '../src/game/race';
import { Track } from '../src/world/track';
import { ROUTES } from '../src/world/routes';
import { defaultCarSetup } from '../src/core/save';

const CLASSES = ['A', 'B', 'C', 'D'];
const noTrack = {} as Track;

describe('the garage', () => {
  it('has eight cars, two in each class, with unique ids', () => {
    expect(CARS.length).toBe(8);
    for (const c of CLASSES) expect(CARS.filter((d) => d.cls === c).length).toBe(2);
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
  const track = new Track(ROUTES['japan-gates']());
  const gate = track.gates[0]; // the Koi Garden
  const def = EVENT_BY_ID['japan-golden-gates'];
  const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };

  /** The road sample m metres past the gate's lip (negative: before it). */
  const fromLip = (m: number) => track.idx(gate.launch + Math.round(m / track.ds));

  /** Two-car race: a rival `rivalBefore` m short of the gate's lip, the player at road sample
   *  `playerAt`, already racing. */
  function setup(difficulty: Race['difficulty'], rivalBefore: number, playerAt: number) {
    const race = new Race({ ...def, rivals: ['mags'] }, track);
    race.difficulty = difficulty;
    const m = RIVAL_BY_ID.mags;
    const rival = race.addRacer(m.id, m.short, CAR_BY_ID.albatross, defaultCarSetup(m.colour), m.colour, m.style, 0);
    const player = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, 1);
    const place = (r: Racer, i: number, speed: number, lat = 0) => {
      r.car.placeOnRoad(i, lat, speed);
      r.lastIndex = r.car.index;
      r.progress = track.sAt(r.lastIndex) - track.sAt(track.startIndex);
    };
    place(rival, fromLip(-rivalBefore), 32, gate.side * (gate.latIn + gate.latOut) * 0.5);
    place(player, playerAt, 30);
    race.state = 'racing';
    race.countdown = 0;
    rival.wing = 1;
    return { race, rival, player };
  }

  it('on Normal a charged rival well behind the player glides, then lands and frees the gate', () => {
    const { race, rival } = setup('normal', 150, fromLip(400));
    race.step(idle);
    expect(rival.gate).toBe(0);
    expect(rival.car.holoSolid).toBe(false);
    let glided = false, landed = 0;
    for (let n = 0; n < 15 / DT && !landed; n++) {
      race.step(idle);
      glided ||= !!rival.car.glideGate;
      landed = rival.car.events.glideEnd;
    }
    expect(glided).toBe(true);
    expect(landed).toBeGreaterThan(0);
    expect(rival.gate).toBe(-1);
    expect(rival.car.holoSolid).toBe(true);
    expect(rival.wing).toBeLessThan(0.1);
  });

  it('on Normal a rival close behind or ahead of the player does not glide', () => {
    const close = setup('normal', 150, fromLip(80));
    close.race.step(idle);
    expect(close.rival.gate).toBe(-1);
    const ahead = setup('normal', 150, fromLip(-800));
    ahead.race.step(idle);
    expect(ahead.rival.gate).toBe(-1);
  });

  it('on Easy rivals never glide; on Hard a leader may, if the player is far back', () => {
    const easy = setup('easy', 150, fromLip(800));
    easy.race.step(idle);
    expect(easy.rival.gate).toBe(-1);
    const hard = setup('hard', 150, fromLip(-1200));
    hard.race.step(idle);
    expect(hard.rival.gate).toBe(0);
  });

  it('never raises a ramp in front of a player who has not opened it', () => {
    // the player behind on the run-up, its gate not open yet: no rival gets it
    const near = setup('hard', 150, fromLip(-250));
    near.race.step(idle);
    expect(near.rival.gate).toBe(-1);
    // a rival already lined up gives the gate back when the player, too slow for it, closes in
    const { race, rival, player } = setup('hard', 150, fromLip(-1200));
    race.step(idle);
    expect(rival.gate).toBe(0);
    player.car.placeOnRoad(fromLip(-60), 0, 10);
    player.lastIndex = player.car.index;
    for (let n = 0; n < 2 / DT; n++) race.step(idle);
    expect(rival.gate).toBe(-1);
    expect(rival.car.glideGate).toBe(null);
    expect(track.kickRaise[0]).toBeLessThan(0.2);
  });

  it('a rival charges its wing by drifting faster than by waiting', () => {
    const { race, rival } = setup('normal', 400, fromLip(1200));
    rival.wing = 0;
    race.step(idle);
    const waited = rival.wing;
    rival.wing = 0;
    rival.car.drifting = true;
    rival.car.driftAngle = 0.4;
    // rivalWings reads the slide the car reports, so call it the way step does
    (race as unknown as { rivalWings(dt: number): void }).rivalWings(DT);
    expect(rival.wing).toBeGreaterThan(waited * 5);
  });

  it('the player\'s glide is reported once, so the banner and the wing sound play', () => {
    const { race, rival, player } = setup('easy', 2000, fromLip(-150));
    rival.car.placeOnRoad(fromLip(-600), 0, 0);
    player.car.placeOnRoad(fromLip(-150), gate.side * (gate.latIn + gate.latOut) * 0.5, 32);
    race.meter = 1;
    race.autopilot = new AIDriver(player.car, track, PILOT);
    race.autopilot.useGates = true;
    player.car.holoSolid = false;
    let starts = 0, ends = 0;
    for (let n = 0; n < 15 / DT && !ends; n++) {
      race.step(idle);
      for (const e of race.events) {
        if (e.type === 'glideStart') starts++;
        if (e.type === 'glideEnd') ends++;
      }
    }
    expect(starts).toBe(1);
    expect(ends).toBe(1);
  });
});
