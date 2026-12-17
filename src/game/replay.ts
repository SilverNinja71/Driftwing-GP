// The replay tape: every car of a race, 20 times a second of race time, from the grid to a
// little after the finish. A rewind cuts the tape back, so the replay shows the race as it was
// finally driven. Playback interpolates with Catmull-Rom curves, so a camera with a long lens
// sees smooth motion, not 20 steps a second. Pure TypeScript (tests run it in Node).

import { clamp, wrapAngle } from '../core/math';

export const REPLAY_HZ = 20;
/** Longest tape: 15 minutes. */
export const REPLAY_MAX_FRAMES = 15 * 60 * REPLAY_HZ;
/** The tape keeps rolling this long after the player finishes. */
export const REPLAY_AFTER_FINISH = 30;

// One car in one frame.
export const C = {
  X: 0, Y: 1, Z: 2, HEADING: 3, PITCH: 4, ROLL: 5, STEER: 6, WING: 7, SPEED: 8, RPM: 9, THROTTLE: 10, SLIP: 11,
  FLAGS: 12, C0: 13, C1: 14, C2: 15, C3: 16, POSITION: 17, GROUND: 18, OMEGA_F: 19, OMEGA_R: 20, INDEX: 21,
  SLIP_F: 22, SLIP_R: 23, SCRAPE: 24,
} as const;
export const CAR_STRIDE = 25;

export const FLAG = {
  BRAKE: 1, BOOST: 2, GLIDE: 4, DRIFT: 8, AIR: 16, OFFROAD: 32, CONTACT: 64, FINISHED: 128,
  /** diving in a flight; through a ring (on the frame after the pick-up) */
  DIVE: 256, RING: 512,
  /** burning the nitro bar (BOOST is that or a landing's burst) */
  NITRO: 1024,
} as const;

/** What the tape needs from a car (the physics Vehicle has all of it). */
export interface TapeCar {
  x: number; y: number; z: number; heading: number; pitch: number; roll: number; steer: number;
  wingDeploy: number; speed: number; rpm: number; throttle: number; brake: number; handbrake: boolean; lamp?: boolean;
  boost: number; glideGate: unknown; drifting: boolean; airborne: boolean; surface: string; index: number;
  /** holding the boost (the bar), and how far into a dive (0..1) */
  boosting?: boolean; dive?: number;
  /** metres right of the road's centre line (which wall a scrape is on) */
  lat: number;
  events: { scrape: number; ring?: number };
  wheels: { compress: number; slip: number; groundY: number; omega: number; contact: boolean }[];
}

/** What the tape needs from a race. */
export interface TapeRace {
  state: 'countdown' | 'racing' | 'finished';
  time: number;
  progress01: number;
  racers: { car: TapeCar; position: number; finished: boolean; finishMs: number }[];
  player: { finished: boolean; finishMs: number };
  track: { kickRaise: Float32Array };
}

/** One car at one moment of the replay. */
export interface CarSample {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  heading: number; pitch: number; roll: number;
  steer: number; wing: number; speed: number; rpm: number; throttle: number; slip: number;
  /** the front and the rear tyres' slip (smoke) */
  slipF: number; slipR: number;
  /** sliding speed along a wall, signed by the side: + right, - left (sparks) */
  scrape: number;
  flags: number;
  compress: [number, number, number, number];
  position: number;
  ground: number;
  omegaF: number; omegaR: number;
  index: number;
  /** true across a respawn: the car jumped */
  jumped: boolean;
}

export function emptySample(): CarSample {
  return {
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, heading: 0, pitch: 0, roll: 0, steer: 0, wing: 0, speed: 0, rpm: 0, throttle: 0,
    slip: 0, slipF: 0, slipR: 0, scrape: 0, flags: 0, compress: [0, 0, 0, 0], position: 1, ground: 0, omegaF: 0, omegaR: 0, index: 0, jumped: false,
  };
}

/** Catmull-Rom through p1 (u = 0) and p2 (u = 1). */
function cr(p0: number, p1: number, p2: number, p3: number, u: number) {
  const u2 = u * u, u3 = u2 * u;
  return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (3 * p1 - p0 - 3 * p2 + p3) * u3);
}

export class ReplayTape {
  /** frames recorded */
  frames = 0;
  private times: Float64Array;
  /** per frame: progress through the event (drives the sky), then each gate's kicker raise */
  private globals: Float32Array;
  private cars: Float32Array[];
  private gStride: number;
  private nextT = 0;
  private cap: number;
  /** per car: went through a ring since the last frame (a pick-up lasts one physics step) */
  private ringSince: boolean[] = [];

  constructor(readonly carCount: number, readonly gateCount: number, cap = REPLAY_MAX_FRAMES) {
    this.cap = cap;
    this.gStride = 1 + gateCount;
    const start = Math.min(cap, 64 * REPLAY_HZ);
    this.times = new Float64Array(start);
    this.globals = new Float32Array(start * this.gStride);
    this.cars = Array.from({ length: carCount }, () => new Float32Array(start * CAR_STRIDE));
  }

  /** Race seconds of the first and last frames. */
  get start() { return this.frames ? this.times[0] : 0; }
  get end() { return this.frames ? this.times[this.frames - 1] : 0; }
  get duration() { return this.end - this.start; }

  /** Call after every physics step: keeps the grid, then a frame every 1/20 s of race time. */
  capture(race: TapeRace) {
    for (let k = 0; k < race.racers.length; k++) if (race.racers[k].car.events.ring) this.ringSince[k] = true;
    if (this.frames >= this.cap) return;
    if (this.frames > 0) {
      if (race.state === 'countdown' || race.time < this.nextT - 1e-6) return;
      const p = race.player;
      if (p.finished && race.time > p.finishMs / 1000 + REPLAY_AFTER_FINISH) return;
    }
    this.grow();
    const f = this.frames++;
    this.times[f] = race.time;
    this.nextT = race.time + 1 / REPLAY_HZ;
    const g = this.globals, go = f * this.gStride;
    g[go] = race.progress01;
    const raise = race.track.kickRaise;
    for (let k = 0; k < this.gateCount; k++) g[go + 1 + k] = raise[k] ?? 0;
    race.racers.forEach((r, k) => {
      const arr = this.cars[k];
      if (!arr) return;
      const c = r.car, o = f * CAR_STRIDE, w = c.wheels;
      arr[o + C.X] = c.x; arr[o + C.Y] = c.y; arr[o + C.Z] = c.z;
      arr[o + C.HEADING] = c.heading; arr[o + C.PITCH] = c.pitch; arr[o + C.ROLL] = c.roll;
      arr[o + C.STEER] = c.steer; arr[o + C.WING] = c.wingDeploy; arr[o + C.SPEED] = c.speed;
      arr[o + C.RPM] = c.rpm; arr[o + C.THROTTLE] = c.throttle;
      let slip = 0, ground = 0, slipF = 0, slipR = 0;
      w.forEach((wh, q) => {
        const s = wh.contact ? wh.slip : 0;
        slip = Math.max(slip, s);
        if (q < 2) slipF = Math.max(slipF, s); else slipR = Math.max(slipR, s);
        ground += wh.groundY;
      });
      arr[o + C.SLIP] = slip;
      arr[o + C.SLIP_F] = slipF;
      arr[o + C.SLIP_R] = slipR;
      arr[o + C.SCRAPE] = c.events.scrape * (c.lat < 0 ? -1 : 1);
      arr[o + C.FLAGS] =
        (c.brake > 0.1 || c.handbrake || c.lamp ? FLAG.BRAKE : 0) | (c.boosting || c.boost > 0 ? FLAG.BOOST : 0) | (c.glideGate ? FLAG.GLIDE : 0) |
        (c.drifting ? FLAG.DRIFT : 0) | (c.airborne ? FLAG.AIR : 0) | (c.surface === 'grass' || c.surface === 'gravel' ? FLAG.OFFROAD : 0) |
        (w.some((wh) => wh.contact) ? FLAG.CONTACT : 0) | (r.finished ? FLAG.FINISHED : 0) |
        ((c.dive ?? 0) > 0.3 ? FLAG.DIVE : 0) | (this.ringSince[k] ? FLAG.RING : 0) | (c.boosting ? FLAG.NITRO : 0);
      this.ringSince[k] = false;
      for (let q = 0; q < 4; q++) arr[o + C.C0 + q] = w[q]?.compress ?? 0;
      arr[o + C.POSITION] = r.position;
      arr[o + C.GROUND] = w.length ? ground / w.length : c.y;
      arr[o + C.OMEGA_F] = ((w[0]?.omega ?? 0) + (w[1]?.omega ?? 0)) / 2;
      arr[o + C.OMEGA_R] = ((w[2]?.omega ?? 0) + (w[3]?.omega ?? 0)) / 2;
      arr[o + C.INDEX] = c.index;
    });
  }

  /** A rewind took the race back to time t: forget everything after it. */
  truncate(t: number) {
    this.ringSince.length = 0;
    while (this.frames > 1 && this.times[this.frames - 1] > t + 1e-6) this.frames--;
    this.nextT = (this.frames ? this.times[this.frames - 1] : 0) + 1 / REPLAY_HZ;
  }

  private grow() {
    if (this.frames < this.times.length) return;
    const n = Math.min(this.cap, this.times.length * 2);
    const t = new Float64Array(n);
    t.set(this.times);
    this.times = t;
    const g = new Float32Array(n * this.gStride);
    g.set(this.globals);
    this.globals = g;
    this.cars = this.cars.map((a) => {
      const b = new Float32Array(n * CAR_STRIDE);
      b.set(a);
      return b;
    });
  }

  /** The frame at or before t (clamped to the tape). */
  frameAt(t: number) {
    const n = this.frames;
    if (n === 0 || t <= this.times[0]) return 0;
    if (t >= this.times[n - 1]) return n - 1;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.times[mid] <= t) lo = mid; else hi = mid;
    }
    return lo;
  }

  timeOf(frame: number) {
    return this.times[clamp(frame, 0, Math.max(0, this.frames - 1))];
  }

  /** Progress through the event at time t (for the sky). */
  progressAt(t: number) {
    if (!this.frames) return 0;
    const i = this.frameAt(t), j = Math.min(i + 1, this.frames - 1);
    const u = this.fraction(t, i, j);
    const s = this.gStride;
    return this.globals[i * s] + (this.globals[j * s] - this.globals[i * s]) * u;
  }

  /** The gates' kicker raises at time t, written into out. */
  raiseAt(t: number, out: Float32Array) {
    if (!this.frames) return out;
    const i = this.frameAt(t), j = Math.min(i + 1, this.frames - 1);
    const u = this.fraction(t, i, j);
    const s = this.gStride;
    for (let k = 0; k < this.gateCount && k < out.length; k++) {
      const a = this.globals[i * s + 1 + k], b = this.globals[j * s + 1 + k];
      out[k] = a + (b - a) * u;
    }
    return out;
  }

  private fraction(t: number, i: number, j: number) {
    const t0 = this.times[i], t1 = this.times[j];
    return t1 > t0 ? clamp((t - t0) / (t1 - t0), 0, 1) : 0;
  }

  /** Car k at time t. */
  sample(k: number, t: number, out: CarSample = emptySample()): CarSample {
    const a = this.cars[k];
    const n = this.frames;
    if (!a || n === 0) return out;
    const i1 = this.frameAt(t);
    const i2 = Math.min(i1 + 1, n - 1);
    const i0 = Math.max(i1 - 1, 0);
    const i3 = Math.min(i2 + 1, n - 1);
    const u = this.fraction(t, i1, i2);
    const o0 = i0 * CAR_STRIDE, o1 = i1 * CAR_STRIDE, o2 = i2 * CAR_STRIDE, o3 = i3 * CAR_STRIDE;
    const dt = Math.max(1e-3, this.times[i2] - this.times[i1]);
    // a respawn is a jump: no curve across it, and none through the frames either side of it
    const gap = (p: number, q: number) => Math.hypot(a[q + C.X] - a[p + C.X], a[q + C.Y] - a[p + C.Y], a[q + C.Z] - a[p + C.Z]);
    const jumpLimit = (o: number) => Math.max(6, (a[o + C.SPEED] + 10) * 3 / REPLAY_HZ);
    const jumped = gap(o1, o2) > Math.max(jumpLimit(o1), jumpLimit(o2));
    const p0 = gap(o0, o1) > jumpLimit(o1) ? o1 : o0;
    const p3 = gap(o2, o3) > jumpLimit(o2) ? o2 : o3;
    out.jumped = jumped;
    if (jumped) {
      // hold the nearer frame
      const o = u < 0.5 ? o1 : o2;
      out.x = a[o + C.X]; out.y = a[o + C.Y]; out.z = a[o + C.Z];
      out.heading = a[o + C.HEADING]; out.pitch = a[o + C.PITCH]; out.roll = a[o + C.ROLL];
      const s = a[o + C.SPEED], h = a[o + C.HEADING];
      out.vx = Math.sin(h) * s; out.vy = 0; out.vz = Math.cos(h) * s;
    } else {
      out.x = cr(a[p0 + C.X], a[o1 + C.X], a[o2 + C.X], a[p3 + C.X], u);
      out.y = cr(a[p0 + C.Y], a[o1 + C.Y], a[o2 + C.Y], a[p3 + C.Y], u);
      out.z = cr(a[p0 + C.Z], a[o1 + C.Z], a[o2 + C.Z], a[p3 + C.Z], u);
      // angles: unwrapped around frame i1 so a turn through ±π doesn't spin the car
      const ang = (f: number) => {
        const h1 = a[o1 + f];
        const h0 = h1 + wrapAngle(a[p0 + f] - h1), h2 = h1 + wrapAngle(a[o2 + f] - h1);
        const h3 = h2 + wrapAngle(a[p3 + f] - a[o2 + f]);
        return wrapAngle(cr(h0, h1, h2, h3, u));
      };
      out.heading = ang(C.HEADING);
      out.pitch = ang(C.PITCH);
      out.roll = ang(C.ROLL);
      // velocity: the curve's slope (central difference of the same curve)
      const e = 0.02;
      const ua = Math.max(0, u - e), ub = Math.min(1, u + e);
      const span = (ub - ua) * dt || dt;
      out.vx = (cr(a[p0 + C.X], a[o1 + C.X], a[o2 + C.X], a[p3 + C.X], ub) - cr(a[p0 + C.X], a[o1 + C.X], a[o2 + C.X], a[p3 + C.X], ua)) / span;
      out.vy = (cr(a[p0 + C.Y], a[o1 + C.Y], a[o2 + C.Y], a[p3 + C.Y], ub) - cr(a[p0 + C.Y], a[o1 + C.Y], a[o2 + C.Y], a[p3 + C.Y], ua)) / span;
      out.vz = (cr(a[p0 + C.Z], a[o1 + C.Z], a[o2 + C.Z], a[p3 + C.Z], ub) - cr(a[p0 + C.Z], a[o1 + C.Z], a[o2 + C.Z], a[p3 + C.Z], ua)) / span;
    }
    const lin = (f: number) => a[o1 + f] + (a[o2 + f] - a[o1 + f]) * u;
    out.steer = lin(C.STEER);
    out.wing = lin(C.WING);
    out.speed = lin(C.SPEED);
    out.rpm = lin(C.RPM);
    out.throttle = lin(C.THROTTLE);
    out.slip = lin(C.SLIP);
    out.slipF = lin(C.SLIP_F);
    out.slipR = lin(C.SLIP_R);
    out.ground = lin(C.GROUND);
    out.omegaF = lin(C.OMEGA_F);
    out.omegaR = lin(C.OMEGA_R);
    for (let q = 0; q < 4; q++) out.compress[q] = lin(C.C0 + q);
    const near = u < 0.5 ? o1 : o2;
    out.flags = a[near + C.FLAGS];
    out.scrape = a[near + C.SCRAPE];
    out.position = a[near + C.POSITION];
    out.index = a[near + C.INDEX];
    return out;
  }

  /** Race times where car k crosses sample 0 of a closed track of n samples (the line: laps). */
  lineCrossings(k: number, n: number) {
    const a = this.cars[k];
    const out: number[] = [];
    if (!a) return out;
    for (let f = 1; f < this.frames; f++) {
      const i0 = a[(f - 1) * CAR_STRIDE + C.INDEX], i1 = a[f * CAR_STRIDE + C.INDEX];
      if (i0 > n * 0.75 && i1 < n * 0.25) out.push(this.times[f]);
    }
    return out;
  }

  /** Race times where car k's flag turns on (glides, the finish) for markers on the timeline. */
  flagStarts(k: number, flag: number) {
    const a = this.cars[k];
    const out: number[] = [];
    if (!a) return out;
    let was = false;
    for (let f = 0; f < this.frames; f++) {
      const on = (a[f * CAR_STRIDE + C.FLAGS] & flag) !== 0;
      if (on && !was) out.push(this.times[f]);
      was = on;
    }
    return out;
  }
}
