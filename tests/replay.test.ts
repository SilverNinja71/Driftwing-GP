import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ReplayTape, FLAG, REPLAY_HZ, REPLAY_AFTER_FINISH, emptySample, type TapeCar, type TapeRace } from '../src/game/replay';
import { Blockers, TvPlanner, buildBlockers, lineOfSight } from '../src/game/tvCams';
import { Director, REPLAY_CAMS } from '../src/game/director';
import { ReplayAudioCar } from '../src/game/replayAudio';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { placeProps } from '../src/world/propsLayout';
import { placeScenery } from '../src/world/sceneryLayout';
import { CAR_BY_ID } from '../src/car/carDefs';
import { wrapAngle } from '../src/core/math';

const STEP = 1 / 120;

function makeCar(): TapeCar {
  return {
    x: 0, y: 0, z: 0, heading: 0, pitch: 0, roll: 0, steer: 0, wingDeploy: 0, speed: 0, rpm: 900, throttle: 0, brake: 0,
    handbrake: false, boost: 0, glideGate: null, drifting: false, airborne: false, surface: 'asphalt', index: 0,
    lat: 0, events: { scrape: 0 },
    wheels: [0, 1, 2, 3].map(() => ({ compress: 0.05, slip: 0, groundY: 0, omega: 0, contact: true })),
  };
}

function makeRace(count = 2, gates = 2): TapeRace {
  return {
    state: 'countdown', time: 0, progress01: 0,
    racers: Array.from({ length: count }, (_, k) => ({ car: makeCar(), position: k + 1, finished: false, finishMs: 0 })),
    player: { finished: false, finishMs: 0 },
    track: { kickRaise: new Float32Array(gates) },
  };
}

/** Race for `seconds` at the physics rate, moving the cars with `move`, recording every step. */
function drive(tape: ReplayTape, race: TapeRace, seconds: number, move: (car: TapeCar, k: number, t: number) => void) {
  race.state = 'racing';
  const steps = Math.round(seconds / STEP);
  for (let s = 0; s < steps; s++) {
    race.time += STEP;
    race.racers.forEach((r, k) => move(r.car, k, race.time));
    tape.capture(race);
  }
}

/** A car driving north at 30 m/s, car k one lane to the right. */
const straight = (car: TapeCar, k: number, t: number) => {
  car.x = k * 4;
  car.z = 30 * t;
  car.speed = 30;
  car.heading = 0;
};

describe('replay tape', () => {
  it('keeps the grid, then 20 frames a second of race time', () => {
    const race = makeRace();
    const tape = new ReplayTape(2, 2);
    tape.capture(race);
    tape.capture(race); // still the countdown: no second grid frame
    expect(tape.frames).toBe(1);
    drive(tape, race, 10, straight);
    expect(tape.frames).toBe(1 + 10 * REPLAY_HZ);
    expect(tape.start).toBe(0);
    expect(tape.end).toBeCloseTo(10, 6);
  });

  it('plays back exactly on the frames and on the curve between them', () => {
    const race = makeRace();
    const tape = new ReplayTape(2, 2);
    tape.capture(race);
    drive(tape, race, 5, straight);
    const s = emptySample();
    for (const t of [1, 1.013, 2.5, 3.37, 4.9]) {
      tape.sample(1, t, s);
      expect(s.x).toBeCloseTo(4, 4);
      expect(s.z).toBeCloseTo(30 * t, 3);
      expect(s.vz).toBeCloseTo(30, 1);
      expect(Math.abs(s.vx)).toBeLessThan(1e-3);
      expect(s.jumped).toBe(false);
    }
    // a curve: x = 20 sin(t), z = 20 cos(t); Catmull-Rom stays within a few millimetres of it
    const race2 = makeRace(1);
    const tape2 = new ReplayTape(1, 2);
    tape2.capture(race2);
    drive(tape2, race2, 6, (car, _k, t) => { car.x = 20 * Math.sin(t); car.z = 20 * Math.cos(t); car.speed = 20; });
    let worst = 0;
    for (let t = 0.2; t < 5.8; t += 0.0137) {
      tape2.sample(0, t, s);
      worst = Math.max(worst, Math.hypot(s.x - 20 * Math.sin(t), s.z - 20 * Math.cos(t)));
    }
    expect(worst).toBeLessThan(0.005);
  });

  it('turns through ±π the short way', () => {
    const race = makeRace(1);
    const tape = new ReplayTape(1, 2);
    tape.capture(race);
    // heading sweeps from 2.9 to 3.4 rad, recorded wrapped (3.4 is stored as -2.88)
    drive(tape, race, 2, (car, _k, t) => { car.heading = wrapAngle(2.9 + t * 0.25); car.z = t; car.speed = 1; });
    const s = emptySample();
    for (let t = 0.1; t < 1.9; t += 0.011) {
      tape.sample(0, t, s);
      expect(Math.abs(wrapAngle(s.heading - (2.9 + t * 0.25)))).toBeLessThan(1e-3);
    }
  });

  it('holds a respawn as a jump, without bending the frames either side of it', () => {
    const race = makeRace(1);
    const tape = new ReplayTape(1, 2);
    tape.capture(race);
    // at 2.02 s (between two frames) the car is put back 60 m sideways
    drive(tape, race, 4, (car, _k, t) => { car.x = t >= 2.02 ? 60 : 0; car.z = 20 * t; car.speed = 20; });
    const s = emptySample();
    const f = tape.frameAt(2.02); // the last frame before the respawn
    const tA = tape.timeOf(f), tB = tape.timeOf(f + 1);
    tape.sample(0, tA + (tB - tA) * 0.3, s);
    expect(s.jumped).toBe(true);
    expect(s.x).toBe(0);
    tape.sample(0, tA + (tB - tA) * 0.7, s);
    expect(s.x).toBe(60);
    // the frames on either side stay straight: no swing towards the other side of the jump
    tape.sample(0, tA - 0.025, s);
    expect(s.jumped).toBe(false);
    expect(Math.abs(s.x)).toBeLessThan(1e-6);
    tape.sample(0, tB + 0.025, s);
    expect(Math.abs(s.x - 60)).toBeLessThan(1e-6);
  });

  it('follows a rewind, then records on from there', () => {
    const race = makeRace();
    const tape = new ReplayTape(2, 2);
    tape.capture(race);
    drive(tape, race, 6, straight);
    race.time = 3.5;
    tape.truncate(3.5);
    expect(tape.end).toBeLessThanOrEqual(3.5 + 1e-6);
    expect(tape.end).toBeGreaterThan(3.4);
    const before = tape.frames;
    drive(tape, race, 1, straight);
    expect(tape.frames).toBe(before + REPLAY_HZ);
    for (let f = 1; f < tape.frames; f++) expect(tape.timeOf(f) - tape.timeOf(f - 1)).toBeCloseTo(1 / REPLAY_HZ, 3);
  });

  it('stops 30 s after the player finishes, and at its length limit', () => {
    const race = makeRace();
    const tape = new ReplayTape(2, 2);
    tape.capture(race);
    drive(tape, race, 10, straight);
    race.player.finished = true;
    race.player.finishMs = 10000;
    drive(tape, race, REPLAY_AFTER_FINISH + 10, straight);
    expect(tape.end).toBeCloseTo(10 + REPLAY_AFTER_FINISH, 1);
    const short = new ReplayTape(1, 0, 50);
    const r2 = makeRace(1, 0);
    short.capture(r2);
    drive(short, r2, 10, straight);
    expect(short.frames).toBe(50);
  });

  it('grows past its first block of memory', () => {
    const race = makeRace(3);
    const tape = new ReplayTape(3, 2);
    tape.capture(race);
    drive(tape, race, 100, straight);
    expect(tape.frames).toBe(1 + 100 * REPLAY_HZ);
    const s = tape.sample(2, 95.01);
    expect(s.z).toBeCloseTo(30 * 95.01, 2);
    expect(s.x).toBeCloseTo(8, 4);
  });

  it('records the sky and the gates, and marks glides, laps and the finish', () => {
    const race = makeRace(1, 3);
    const tape = new ReplayTape(1, 3);
    tape.capture(race);
    const n = 1000;
    drive(tape, race, 8, (car, _k, t) => {
      race.progress01 = t / 8;
      race.track.kickRaise[1] = Math.min(1, t / 4);
      car.glideGate = t > 3 && t < 4 ? {} : null;
      car.index = Math.floor(t * 300) % n; // round a 1000-sample loop every 3.33 s
      if (t > 7) { race.racers[0].finished = true; }
    });
    expect(tape.progressAt(4)).toBeCloseTo(0.5, 2);
    const raise = new Float32Array(3);
    tape.raiseAt(2, raise);
    expect(raise[0]).toBe(0);
    expect(raise[1]).toBeCloseTo(0.5, 2);
    const glides = tape.flagStarts(0, FLAG.GLIDE);
    expect(glides.length).toBe(1);
    expect(glides[0]).toBeCloseTo(3.05, 1);
    expect(tape.flagStarts(0, FLAG.FINISHED)[0]).toBeCloseTo(7.05, 1);
    const laps = tape.lineCrossings(0, n);
    expect(laps.length).toBe(2);
    expect(laps[0]).toBeCloseTo(10 / 3, 1);
    expect(laps[1]).toBeCloseTo(20 / 3, 1);
  });

  it('records the front and rear tyres\' slip and which wall a scrape is on', () => {
    const race = makeRace(1);
    const tape = new ReplayTape(1, 2);
    tape.capture(race);
    drive(tape, race, 3, (car, k, t) => {
      straight(car, k, t);
      // a drift (the rear slides more), then a scrape along the left wall
      car.wheels.forEach((w, q) => { w.slip = t < 1 ? (q < 2 ? 0.3 : 0.9) : 0; });
      car.lat = t > 2 ? -5 : 2;
      car.events.scrape = t > 2 ? 7 : 0;
    });
    const s = tape.sample(0, 0.5);
    expect(s.slipF).toBeCloseTo(0.3, 5);
    expect(s.slipR).toBeCloseTo(0.9, 5);
    expect(s.slip).toBeCloseTo(0.9, 5);
    expect(tape.sample(0, 1.5).slipR).toBe(0);
    expect(tape.sample(0, 1.5).scrape).toBe(0);
    expect(tape.sample(0, 2.5).scrape).toBe(-7);
  });
});

describe('replay sound stand-ins', () => {
  it('copies the sample and hears a sharp rev drop as a gear change, but not a seek', () => {
    const car = new ReplayAudioCar(CAR_BY_ID.puffin);
    const s = emptySample();
    s.throttle = 1;
    s.flags = FLAG.CONTACT | FLAG.OFFROAD | FLAG.GLIDE;
    s.rpm = 7000;
    car.fill(s, 0.3, 1 / 60, 5);
    expect(car.surface).toBe('grass');
    expect(car.glideGate).toBeTruthy();
    expect(car.wetness).toBe(0.3);
    s.rpm = 6950;
    car.fill(s, 0.3, 1 / 60, 5 + 1 / 60);
    expect(car.events.shift).toBe(0);
    s.rpm = 5200; // 1750 rpm in a frame
    car.fill(s, 0.3, 1 / 60, 5 + 2 / 60);
    expect(car.events.shift).toBe(1);
    // a seek: the revs jump, but no gear changed
    s.rpm = 7400;
    car.fill(s, 0.3, 1 / 60, 30);
    s.rpm = 4000;
    car.fill(s, 0.3, 1 / 60, 60);
    expect(car.events.shift).toBe(0);
  });
});

// ---------- trackside cameras ----------

const ROUTE = Object.keys(ROUTES)[0];
const track = new Track(ROUTES[ROUTE]());
const props = placeProps(track);
const scenery = placeScenery(track, 1, props);
const blockers = buildBlockers(scenery, props);
const planner = new TvPlanner(track, blockers);
planner.finish();

describe('trackside cameras', () => {
  it('a tree between the camera and the car blocks it; one beside the line or below it does not', () => {
    const b = new Blockers();
    b.add(50, 0, 1, 0, 10); // a trunk at (50, 0), 10 m tall
    expect(b.blocks(0, 2, 0, 100, 2, 0)).toBe(true);
    expect(b.blocks(0, 2, 3, 100, 2, 3)).toBe(false);
    expect(b.blocks(0, 14, 0, 100, 14, 0)).toBe(false);
    expect(b.inside(50.5, 5, 0, 0.6)).toBe(true);
    expect(b.inside(53, 5, 0, 0.6)).toBe(false);
  });

  it('finds a camera for nearly every stretch of road, all of them off the road', () => {
    const found = planner.spots.filter((s) => s);
    expect(planner.spots.every((s) => s !== undefined)).toBe(true);
    expect(found.length / planner.buckets).toBeGreaterThan(0.8);
    for (const s of found) {
      const i = track.nearestLocal(s!.x, s!.z, s!.at, 20);
      const lat = Math.abs((s!.x - track.x[i]) * track.rx[i] + (s!.z - track.z[i]) * track.rz[i]);
      expect(lat).toBeGreaterThan(track.halfW[i] + track.shoulder);
    }
  });

  it('each camera really sees the ends of its stretch of road', () => {
    for (const s of planner.spots) {
      if (!s) continue;
      for (const j of [track.idx(s.at - s.back), track.idx(s.at + s.fwd)]) {
        const off = track.lineOff[j] ?? 0;
        const ok = lineOfSight(track, blockers, s.x, s.y, s.z, s.at, track.x[j] + track.rx[j] * off, track.y[j] + 0.75, track.z[j] + track.rz[j] * off, j);
        expect(ok).toBe(true);
      }
    }
  });

  it('picks a camera that sees the car, and not the one just used', () => {
    let picked = 0;
    for (let i = 0; i < track.n; i += 37) {
      const s = planner.pick(i);
      if (!s) continue;
      picked++;
      expect(planner.sees(s, i)).toBe(true);
      const other = planner.pick(i, s);
      if (other) expect(other).not.toBe(s);
    }
    expect(picked).toBeGreaterThan(track.n / 37 * 0.7);
  });

  it('films the race to the line from the race\'s own cameras, and the run-off from its own', () => {
    for (const id of Object.keys(ROUTES)) {
      const t = new Track(ROUTES[id]());
      if (t.closed) continue;
      const p = new TvPlanner(t, null);
      const raceBuckets = Math.floor((t.raceEnd + 1) / p.step);
      for (let i = 0; i <= t.raceEnd; i++) expect(p.bucketOf(i), `${id} sample ${i}`).toBeLessThan(raceBuckets);
      expect(p.bucketOf(t.raceEnd + 1), id).toBeGreaterThanOrEqual(raceBuckets - 1);
      expect(p.bucketOf(t.n - 1), id).toBe(p.buckets - 1);
    }
  });

  it('works a little at a time: one candidate per slice when time is up', () => {
    const p = new TvPlanner(track, blockers);
    let clock = 0;
    const slow = () => (clock += 10); // every reading 10 ms later: the budget is always spent
    let slices = 0;
    while (!p.work(5, slow)) slices++;
    expect(slices + 1).toBe(p.tried);
    expect(p.spots).toEqual(planner.spots);
  });
});

describe('replay director', () => {
  /** A car on the racing line at 40 m/s, posed on a model root as the game does. */
  function carAt(t: number, root: THREE.Object3D, s = emptySample()) {
    const along = (t * 40) / track.ds;
    const i = track.idx(Math.floor(along));
    const off = track.lineOff[i] ?? 0;
    s.x = track.x[i] + track.rx[i] * off;
    s.y = track.y[i];
    s.z = track.z[i] + track.rz[i] * off;
    s.heading = Math.atan2(track.tx[i], track.tz[i]);
    s.vx = track.tx[i] * 40;
    s.vz = track.tz[i] * 40;
    s.speed = 40;
    s.index = i;
    s.flags = FLAG.CONTACT;
    root.position.set(s.x, s.y, s.z);
    root.rotation.set(0, s.heading, 0);
    root.updateMatrixWorld();
    return s;
  }

  it('keeps every camera above the ground, cuts between shots, and never misses a glide', () => {
    const cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 5000);
    const root = new THREE.Object3D();
    const d = new Director(track, planner);
    const sub = { sample: emptySample(), root, length: 4.4, width: 1.9, mirror: null };
    const labels = new Set<string>();
    let cuts = 0, last = '';
    const dt = 1 / 30;
    for (let t = -2; t < 90; t += dt) {
      carAt(t, root, sub.sample);
      if (t > 60 && t < 63) sub.sample.flags |= FLAG.GLIDE;
      d.update(cam, sub, t, dt, dt);
      const p = cam.position;
      expect(Number.isFinite(p.x + p.y + p.z + cam.fov)).toBe(true);
      const i = track.nearestLocal(p.x, p.z, sub.sample.index, 40);
      expect(p.y).toBeGreaterThan(track.terrainHeight(p.x, p.z, i) + 0.3);
      if (t > 60.2 && t < 63) expect(d.label).toBe('Glide');
      if (d.label !== last) { cuts++; last = d.label; }
      labels.add(d.label);
    }
    expect(labels.has('The grid')).toBe(true);
    expect(labels.has('Trackside')).toBe(true);
    expect(labels.size).toBeGreaterThanOrEqual(5);
    expect(cuts).toBeGreaterThan(10);
  });

  it('moves off a standing camera once the car has parked after its finish', () => {
    const cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 5000);
    const root = new THREE.Object3D();
    const d = new Director(track, planner);
    const sub = { sample: emptySample(), root, length: 4.4, width: 1.9, mirror: null };
    const dt = 1 / 30;
    const labels = new Set<string>();
    for (let t = -2; t < 60; t += dt) {
      // racing to 30 s, then parked past the line
      carAt(Math.min(t, 30), root, sub.sample);
      if (t >= 30) { sub.sample.speed = 0; sub.sample.vx = 0; sub.sample.vz = 0; sub.sample.flags |= FLAG.FINISHED; }
      d.update(cam, sub, t, dt, dt);
      // 2 s to count as parked, then at most 3 s more of whatever shot was running
      if (t > 35.2) labels.add(d.label);
    }
    expect([...labels].sort()).toEqual(['Fly-around', 'Helicopter']);
  });

  it('holds one kind of shot in the other modes', () => {
    const cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 5000);
    const root = new THREE.Object3D();
    const sub = { sample: emptySample(), root, length: 4.4, width: 1.9, mirror: null };
    const want: Record<string, string[]> = {
      chase: ['Chase'], heli: ['Helicopter'], onboard: ['Hood', 'Bumper', 'Door cam', 'Tail cam'], trackside: ['Trackside', 'Chase'],
    };
    for (const m of REPLAY_CAMS.filter((c) => c.id !== 'tv')) {
      const d = new Director(track, planner);
      d.setMode(m.id);
      for (let t = 5; t < 40; t += 1 / 20) {
        carAt(t, root, sub.sample);
        d.update(cam, sub, t, 1 / 20, 1 / 20);
        expect(want[m.id]).toContain(d.label);
      }
    }
  });

  it('a seek keeps a moving shot but gives up a camera standing somewhere', () => {
    const cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 5000);
    const root = new THREE.Object3D();
    const sub = { sample: emptySample(), root, length: 4.4, width: 1.9, mirror: null };
    const d = new Director(track, planner);
    d.setMode('chase');
    carAt(10, root, sub.sample);
    d.update(cam, sub, 10, 0.05, 0.05);
    d.seek();
    carAt(50, root, sub.sample);
    d.update(cam, sub, 50, 0, 0.05);
    expect(d.label).toBe('Chase');
    // placed afresh: right behind the car at once, not swinging round from where it was
    expect(cam.position.distanceTo(root.position)).toBeLessThan(12);
  });
});
