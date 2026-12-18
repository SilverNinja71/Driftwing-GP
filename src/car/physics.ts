// Arcade-sim vehicle: a planar rigid body (bicycle model with load transfer and a
// friction circle) on a heave/pitch/roll suspension, plus drift assists, inelastic
// wall scrapes and the Driftwing glide. Pure TypeScript so Node tests can drive it.

import type { CarDef } from './carDefs';
import type { CarSetup } from '../core/save';
import type { DriveInput } from '../core/input';
import { GLIDE, glideShape, type GroundHit, type Track, type WingGate } from '../world/track';
import { FLY, type RingPoint } from '../world/placements';
import { clamp, lerp, smoothstep, wrapAngle } from '../core/math';
import { BOOST, FLIGHT, FLIGHT_LINE } from '../game/boost';
import { gateRoom, roomAt } from '../game/flight';

export const DT = 1 / 120;
const G = 9.81;
/** The heave damper never reads the ground as moving faster than this (m/s); normal racing stays well under it. */
export const GROUND_VEL_MAX = 30;
/** A bottom-out never gives the body more upward speed than this (m/s). */
export const BOTTOM_OUT_VY_MAX = 12;
/** Bank angle (rad) past which the Driftwing rolls over and automatically retracts (~60 deg). */
export const OVERBANK_RAD = (60 * Math.PI) / 180;
/** Maximum dive airspeed during glide (m/s, > 150 mph / 67.06 m/s). */
export const DIVE_MAX_SPEED = 78;
/** Minimum stall airspeed floor during climb (m/s). */
const STALL_MIN_SPEED = 16;

export interface VehicleAssists {
  tcs: boolean; // traction control
  stability: boolean; // countersteer help and spin protection
  steerSensitivity: number; // 0.5..1.5
  /** how fast keyboard steering winds on and off (×, default 1); analogue steering ignores it */
  steerRate?: number;
  /** steering sensitivity while a stick steers (0.5..1.5; default steerSensitivity) */
  padSteerSensitivity?: number;
  /** a slide's angle follows the steering: held to hold it, let go (for a moment) to straighten
   *  (players; the AI steers its own slides and keeps the old fixed angle) */
  driftFollowsSteer?: boolean;
}

export interface VehicleEvents {
  impact: number; // strongest wall/car impact this frame (m/s into the wall)
  scrape: number; // sliding speed along a wall
  landed: number; // vertical speed of the last landing (m/s), 0 if none this frame
  glideStart: number; // gate index + 1 when a glide starts
  glideEnd: 0 | 1 | 2 | 3; // 1 clean (or perfect), 2 rough, 3 rescued
  /** with glideEnd 1: the landing was perfect */
  perfect: boolean;
  /** with glideEnd: seconds in the air and metres flown */
  air: number;
  dist: number;
  /** rings flown through this step */
  ring: number;
  splash: boolean;
  backfire: boolean;
  shift: number; // +1 up, -1 down
}

export interface WheelState {
  x: number; z: number; // car-space anchor (x left, z forward)
  groundY: number;
  contact: boolean;
  compress: number; // visual suspension offset (m)
  slip: number; // 0..1 skid amount for sound and smoke
  spin: number; // rotation angle (rad)
  omega: number; // rad/s
  surface: GroundHit['surface'];
  hint: number;
}

const SURFACE_GRIP: Record<GroundHit['surface'], number> = { asphalt: 1.08, ramp: 1.08, gravel: 0.84, grass: 0.74, water: 0.35 };
const SURFACE_DRAG: Record<GroundHit['surface'], number> = { asphalt: 0, ramp: 0, gravel: 0.85, grass: 1.45, water: 6 };

export function tyreCurve(alpha: number, peak: number, falloff: number) {
  const a = Math.abs(alpha);
  const f = Math.tanh((a / peak) * 1.6) * (1 - falloff * smoothstep(peak * 1.3, peak * 5, a));
  return Math.sign(alpha) * f;
}

export class Vehicle {
  def: CarDef;
  track: Track;
  // tuned parameters
  mass = 1300;
  power = 400000; // W
  peakTorque = 500; // N m at the engine
  grip = 1;
  brakeFront = 0.62;
  diff = 0.5;
  steerRate = 1;
  yawInertia = 2000;
  a = 1.3; // CG to front axle
  b = 1.3; // CG to rear axle
  halfTrack = 0.8;
  // state
  x = 0; y = 0; z = 0;
  heading = 0; // forward = (sin, cos)
  vx = 0; vy = 0; vz = 0;
  yawRate = 0; // positive = turning right
  pitch = 0; roll = 0; // visual body attitude (rad, nose up / right side down positive)
  groundPitch = 0; groundRoll = 0;
  steer = 0; // road-wheel angle, positive = right
  steerInput = 0;
  rpm = 1000;
  gear = 1;
  shiftTimer = 0;
  throttle = 0;
  brake = 0;
  handbrake = false;
  /** brake lights on whatever the brake (a car easing to a stop after the finish) */
  lamp = false;
  ax = 0; // longitudinal accel (for load transfer)
  ay = 0;
  airborne = false;
  airTime = 0;
  contacts = 0;
  slip = 0; // body slip angle (rad), positive = sliding to the right of the heading
  drifting = false;
  driftAngle = 0;
  surface: GroundHit['surface'] = 'asphalt';
  onRoad = true;
  index = 0; // nearest road sample
  lat = 0;
  wheels: WheelState[] = [];
  wetness = 0;
  boost = 0; // seconds of automatic burst left (a clean landing)
  /** the boost key is burning the bar: set by the race every step */
  boosting = false;
  /** boost thrust as a share of the engine's power, and the wing's lift and steer (×): the car's
   *  traits, set by the race */
  boostPower = 0.35;
  wingLift = 1;
  wingSteer = 1;
  // glide
  glideGate: WingGate | null = null;
  glideGateIndex = -1;
  glideTime = 0;
  glideT = 0;
  wingDeploy = 0; // 0..1 visual
  /** Aerodynamic pitch in a flight (rad, negative = nose down dive, positive = climb). */
  flightPitch = 0;
  /** Accumulated bank roll angle in a flight (rad, negative = left / A, positive = right / D). */
  flightRoll = 0;
  /** how far the throttle's dive or the brake's climb has taken the flight off its line (m) */
  private glideAltOffset = 0;
  /** the flight's airspeed (m/s): a dive adds to it, a climb bleeds it */
  private glideSpeed = 0;
  /** banked past OVERBANK_RAD: the wing folded and the car falls, levelling, to the ground */
  private overbanked = false;
  private recoverTimer = 0;
  /** seconds since any part of the car last touched a wall: tells a fresh hit from a car resting on it */
  private sinceWall = 9;
  /** seconds since this car's last flight ended (landed, rescued or over-banked); Infinity before the first */
  sinceFlight = Infinity;
  /** the race's own flight lines (ramp flights): glideGateIndex FLIGHT_LINE + i is flights[i] */
  flights: WingGate[] = [];
  /** the route's rings, picked up in flight */
  rings: RingPoint[] = [];
  /** a gate glide's dive is over the landing road and coming down onto it (glideStep) */
  diveLanding = false;
  /** a dive never climbs back: the highest the line may take the car once diving */
  private diveCap = Infinity;
  /** speed (horizontal), height and vertical speed at lift-off */
  private flightV0 = 0;
  private flightY0 = 0;
  private flightVy0 = 0;
  /** rings taken this flight (a bit per ring) and how many */
  private ringMask = 0;
  ringCount = 0;
  lastGroundSurface: GroundHit['surface'] = 'asphalt';
  canGlide: (gate: number) => boolean = () => false;
  holoSolid = false; // AI cars: holographic barriers are always solid
  frozen = false;
  driftEnabled = true; // false for AI cars
  driftMode = false;
  driftDir = 1;
  private driftBlend = 0;
  private driftCalm = 0;
  /** how much of its drift angle a slide holds (0..1): follows the steering at about 3 per second,
   *  so a tap between keys doesn't straighten the car but letting go does */
  private driftHold = 1;
  dbg = { aF: 0, aR: 0, FyF: 0, FyR: 0, Nf: 0, Nr: 0, FxR: 0, sR: 1 };
  events: VehicleEvents = { impact: 0, scrape: 0, landed: 0, glideStart: 0, glideEnd: 0, perfect: false, air: 0, dist: 0, ring: 0, splash: false, backfire: false, shift: 0 };
  assists: VehicleAssists = { tcs: true, stability: true, steerSensitivity: 1 };
  private hit: GroundHit = { y: 0, nx: 0, ny: 1, nz: 0, surface: 'asphalt', onRoad: true, index: 0, lat: 0 };
  private aheadHit: GroundHit = { y: 0, nx: 0, ny: 1, nz: 0, surface: 'asphalt', onRoad: true, index: 0, lat: 0 };
  private lastHeave = 0;
  /** Something other than the car's own motion moved it since the last step (a car push, a respawn,
   *  a rewind), so lastHeave no longer describes the ground it was on: the next step reads no ground rate. */
  private heaveStale = false;
  private wasAir = false;
  private airPeakVy = 0;

  constructor(def: CarDef, track: Track, setup?: CarSetup) {
    this.def = def;
    this.track = track;
    this.applySetup(setup);
  }

  applySetup(setup?: CarSetup) {
    const p = this.def.physics;
    const up = setup?.upgrades ?? { engine: 0, tyres: 0, suspension: 0, weight: 0 };
    const tune = setup?.tune ?? { pressure: 0, bias: 0, diff: 0 };
    this.mass = p.mass * (1 - 0.035 * up.weight);
    this.power = p.powerKW * 1000 * (1 + 0.075 * up.engine);
    this.grip = p.grip * (1 + 0.03 * up.tyres) * (1 + 0.02 * -tune.pressure);
    this.steerRate = 1 + 0.1 * tune.pressure + 0.04 * up.suspension;
    this.brakeFront = 0.6 + 0.08 * tune.bias;
    this.diff = clamp(0.45 + 0.3 * tune.diff, 0, 1);
    const L = (this.def.axleR - this.def.axleF) * this.def.length;
    this.b = L * p.frontWeight;
    this.a = L - this.b;
    this.halfTrack = this.def.width / 2 - this.def.tyreW / 2 - 0.035;
    this.yawInertia = this.mass * (this.a * this.a + this.b * this.b) * 0.62;
    // engine torque so that power peaks near 85 % of the redline
    const wPeak = (p.redline * 0.85 * Math.PI * 2) / 60;
    this.peakTorque = this.power / (wPeak * this.torqueShape(0.85));
    const zMid = 0; // car origin is the middle of the wheelbase
    const zF = (this.def.axleR - this.def.axleF) * this.def.length * 0.5 + zMid;
    this.wheels = [];
    for (const [zz, left] of [[zF, true], [zF, false], [-zF, true], [-zF, false]] as const) {
      this.wheels.push({ x: left ? this.halfTrack : -this.halfTrack, z: zz, groundY: 0, contact: true, compress: 0, slip: 0, spin: 0, omega: 0, surface: 'asphalt', hint: 0 });
    }
  }

  /** Fraction of peak torque at a fraction of the redline. An electric motor pulls
   *  flat out from a standstill, then holds its power as the torque falls away. */
  torqueShape(r: number) {
    if (this.def.electric) return clamp(0.3 / Math.max(r, 0.3), 0.25, 1);
    return clamp(0.62 + 0.38 * Math.sin(Math.min(1, r / 0.62) * Math.PI * 0.5) - Math.max(0, r - 0.8) * 0.9, 0.3, 1);
  }

  speedFactor(speed: number) {
    return 1 / (1 + Math.pow(Math.max(0, speed - 5) / 18, 1.3));
  }

  /** Road-wheel angle at full steering input for a given speed. */
  maxSteerAt(speed: number) {
    return this.def.physics.steerLock * lerp(0.18, 1, this.speedFactor(speed));
  }

  get speed() {
    return Math.hypot(this.vx, this.vz);
  }

  get forwardSpeed() {
    return this.vx * Math.sin(this.heading) + this.vz * Math.cos(this.heading);
  }

  /** How hard the car dives in a flight (0..1): the throttle's nose-down pitch. */
  get dive() {
    return this.glideGate ? clamp(-this.flightPitch / 0.42, 0, 1) : 0;
  }

  /** Place the car on the road at sample i, lateral offset lat, facing along the road. */
  placeOnRoad(i: number, lat = 0, speed = 0) {
    const t = this.track;
    const k = t.idx(i);
    const p = t.pointAt(k, lat);
    this.x = p.x; this.z = p.z; this.y = p.y + 0.05;
    this.heading = p.heading;
    this.vx = Math.sin(this.heading) * speed;
    this.vz = Math.cos(this.heading) * speed;
    this.vy = 0;
    this.yawRate = 0;
    this.steer = 0;
    this.slip = 0;
    this.pitch = 0; this.roll = 0;
    this.airborne = false;
    this.airTime = 0;
    this.glideGate = null;
    this.glideGateIndex = -1;
    this.wingDeploy = 0;
    this.flightPitch = 0;
    this.flightRoll = 0;
    this.glideAltOffset = 0;
    this.glideSpeed = 0;
    this.overbanked = false;
    this.recoverTimer = 0;
    this.sinceWall = 9;
    this.boost = 0;
    this.driftMode = false;
    this.driftBlend = 0;
    this.diveLanding = false;
    this.index = k;
    this.lat = lat;
    this.gear = speed > 20 ? 3 : 1;
    this.rpm = this.def.physics.idle;
    for (const w of this.wheels) { w.hint = k; w.omega = speed / this.def.wheelR; }
    this.lastHeave = this.y;
    this.heaveStale = true;
    this.lamp = false;
  }

  /** Something outside the car's own motion moved it (Race.collideCars pushing two cars apart). */
  movedBy() {
    this.heaveStale = true;
  }

  private gearRatio(g: number) {
    const p = this.def.physics;
    return p.gears[clamp(g, 1, p.gears.length) - 1] * p.final;
  }

  step(input: DriveInput) {
    const ev = this.events;
    if (this.frozen) return;
    this.sinceFlight += DT;
    const p = this.def.physics;
    const t = this.track;
    const sinH = Math.sin(this.heading), cosH = Math.cos(this.heading);
    // forward (sinH, cosH); right (-cosH, sinH)
    let u = this.vx * sinH + this.vz * cosH;
    let w = -this.vx * cosH + this.vz * sinH;
    const speed = Math.hypot(u, w);
    this.throttle = input.throttle;
    this.brake = input.brake;
    this.handbrake = input.handbrake;

    // ---------- steering ----------
    const sens = input.analogSteer ? this.assists.padSteerSensitivity ?? this.assists.steerSensitivity : this.assists.steerSensitivity;
    const speedFactor = this.speedFactor(speed);
    let maxSteer = this.maxSteerAt(speed) * lerp(0.75, 1.2, (sens - 0.5));
    if (this.drifting) maxSteer = Math.max(maxSteer, p.steerLock * 0.7);
    let target = input.steer * maxSteer;
    // countersteer assist: gently point the front wheels along the slide without fighting the driver
    if (this.assists.stability && this.driftBlend > 0.01 && !this.airborne) {
      const counter = clamp(this.slip * 0.78, -p.steerLock, p.steerLock);
      target = clamp(target + counter * (input.analogSteer ? 0.5 : 0.58) * this.driftBlend, -p.steerLock, p.steerLock);
    }
    const rate = (input.analogSteer ? 7 : Math.abs(target) < Math.abs(this.steer) || Math.sign(target) !== Math.sign(this.steer) ? 5.8 : 3.2) * this.steerRate * (input.analogSteer ? 1 : this.assists.steerRate ?? 1) * lerp(1.4, 0.75, speedFactor);
    this.steer += clamp(target - this.steer, -rate * DT, rate * DT);
    this.steerInput = input.steer;

    // ---------- ground under each wheel ----------
    // far from the road (a glide across a hairpin) the local search loses the thread
    // (a ramp flight stays over its own road, so the local search keeps it)
    if ((this.glideGate && this.glideGateIndex < FLIGHT_LINE) || Math.abs(this.lat) > t.halfW[this.index] + t.shoulder + 8) {
      const gi = t.nearestGlobal(this.x, this.z, this.y);
      if (gi >= 0 && gi !== this.index) {
        this.index = gi;
        for (const w of this.wheels) w.hint = gi;
      }
    }
    let contacts = 0, sumY = 0, sumN = 0;
    const rxW = -cosH, rzW = sinH;
    let frontY = 0, rearY = 0, leftY = 0, rightY = 0;
    let surfaceGrip = 0, surfaceDrag = 0, water = 0;
    for (let k = 0; k < 4; k++) {
      const wh = this.wheels[k];
      // car x is left = -right
      const wx = this.x + sinH * wh.z - rxW * wh.x;
      const wz = this.z + cosH * wh.z - rzW * wh.x;
      const g = t.ground(wx, wz, wh.hint, this.hit);
      wh.hint = g.index;
      wh.groundY = g.y;
      wh.surface = g.surface;
      const wheelBaseY = this.y + Math.sin(this.pitch) * wh.z + Math.sin(this.roll) * wh.x;
      wh.contact = g.y > wheelBaseY - 0.16 && !(g.surface === 'water' && this.y > 1.2);
      if (wh.contact) contacts++;
      sumY += g.y;
      sumN++;
      if (k < 2) frontY += g.y / 2; else rearY += g.y / 2;
      if (k % 2 === 0) leftY += g.y / 2; else rightY += g.y / 2;
      surfaceGrip += SURFACE_GRIP[g.surface] / 4;
      surfaceDrag += SURFACE_DRAG[g.surface] / 4;
      if (g.surface === 'water') water++;
    }
    const groundY = sumY / sumN;
    const wb = this.a + this.b;
    this.groundPitch = Math.atan2(frontY - rearY, wb);
    this.groundRoll = Math.atan2(leftY - rightY, this.halfTrack * 2);
    const centre = t.ground(this.x, this.z, this.index, this.hit);
    this.index = centre.index;
    this.lat = centre.lat;
    this.onRoad = centre.onRoad;
    this.surface = centre.surface;

    // ---------- vertical (heave spring, unilateral) ----------
    const heaveTarget = groundY;
    // the ground's vertical speed under the car, from its own motion only: a push sideways into a
    // hillside isn't the ground rising, and must not throw the car into the air
    const groundVel = this.heaveStale ? 0 : clamp((heaveTarget - this.lastHeave) / DT, -GROUND_VEL_MAX, GROUND_VEL_MAX);
    this.heaveStale = false;
    this.lastHeave = heaveTarget;
    const comp = heaveTarget - this.y;
    const droop = 0.14;
    this.contacts = comp > -droop ? Math.max(contacts, 1) : 0;
    const wasAir = this.airborne;
    let lift = 0;
    if (this.glideGate) {
      contacts = comp > -0.05 ? contacts : 0;
    }
    if (comp > -droop && !(this.glideGate && this.glideTime < 0.25)) {
      const k = 26, c = 7.5;
      const force = G + k * (comp + 0.02) * 9.81 / 2.2 - c * (this.vy - groundVel);
      lift = Math.max(0, force);
      if (this.overbanked) {
        if (wasAir) {
          this.vy = Math.max(this.vy, -3);
          this.roll *= 0.25;
          this.flightRoll = 0;
          this.yawRate *= 0.3;
          this.overbanked = false;
        }
        lift = Math.min(lift, G * 2.1);
      }
      if (comp > 0.35) {
        // bottomed out: never sink through the ground
        this.y = heaveTarget - 0.35;
        if (this.vy < groundVel) this.vy = Math.max(this.vy, Math.min(groundVel, BOTTOM_OUT_VY_MAX));
      }
      this.airborne = false;
    } else {
      this.airborne = true;
    }
    if (this.glideGate) this.airborne = contacts === 0;

    // ---------- the Driftwing glide ----------
    if (this.glideGate) {
      lift = this.glideStep(input, lift, groundY);
      u = this.vx * Math.sin(this.heading) + this.vz * Math.cos(this.heading);
      w = -this.vx * Math.cos(this.heading) + this.vz * Math.sin(this.heading);
    } else {
      // back on the road or after roll-over the wings fold away
      this.wingDeploy = Math.max(0, this.wingDeploy - DT * (this.overbanked || this.recoverTimer > 0 ? 4 : 2));
    }
    if (this.recoverTimer > 0) this.recoverTimer = Math.max(0, this.recoverTimer - DT);
    this.sinceWall = Math.min(9, this.sinceWall + DT);
    this.vy += (lift - G) * DT;
    if (this.airborne && !this.glideGate) {
      this.airTime += DT;
      this.airPeakVy = Math.min(this.airPeakVy, this.vy);
    }

    // ---------- landing ----------
    if (wasAir && !this.airborne) {
      ev.landed = Math.max(ev.landed, -Math.min(this.airPeakVy, this.vy));
      this.airPeakVy = 0;
      if (this.airTime < 0.12) ev.landed = 0;
    }
    if (!this.airborne) this.airTime = 0;

    // ---------- tyre forces ----------
    const sinH2 = Math.sin(this.heading), cosH2 = Math.cos(this.heading);
    let Fx = 0, Fy = 0, torque = 0;
    const m = this.mass;
    const ratio = this.gearRatio(this.gear);
    const wheelR = this.def.wheelR;
    // engine
    const wheelOmega = u / wheelR;
    const idle = p.idle;
    let engineRpm = Math.abs(wheelOmega * ratio) * 60 / (Math.PI * 2);
    const contactFrac = this.airborne ? 0 : clamp(contacts / 4 + 0.25, 0, 1);
    const reversing = this.gear === -1;
    if (!this.airborne) engineRpm = Math.max(idle, engineRpm);
    // wheelspin feel: rpm rises a bit faster than the wheels when sliding
    const spinRpm = this.drifting ? lerp(0, p.redline * 0.15, input.throttle) : 0;
    const targetRpm = this.airborne ? lerp(idle, p.redline * 1.02, input.throttle) : Math.min(p.redline * 1.02, engineRpm + spinRpm);
    this.rpm += (targetRpm - this.rpm) * Math.min(1, DT * (this.airborne ? 6 : 18));
    const rpmFrac = this.rpm / p.redline;
    let drive = 0;
    if (this.shiftTimer > 0) this.shiftTimer -= DT;
    else if (input.throttle > 0 && contactFrac > 0) {
      const torqueE = this.peakTorque * this.torqueShape(rpmFrac) * (rpmFrac > 1.005 ? 0.1 : 1);
      drive = (torqueE * Math.abs(ratio) * 0.92) / wheelR * input.throttle;
      // power limit at low speed so first gear is not silly
      drive = Math.min(drive, (this.power * 1.25) / Math.max(4, Math.abs(u)));
      if (reversing) drive = -Math.min(drive, 4500);
    }
    // nitro (the bar, or a landing's burst on the throttle or the nitro key): the flames push the
    // car along its nose, but not through the tyres (a hard launch or a corner exit has them at
    // their limit already, and the push would be lost), and through gear changes too
    const thrust = (this.boosting || (this.boost > 0 && (input.throttle > 0 || input.wing))) && contactFrac > 0 && !reversing ? (this.power * this.boostPower) / Math.max(BOOST.thrustFloor, Math.abs(u)) : 0;
    // automatic gearbox
    if (!reversing && this.shiftTimer <= 0) {
      if (rpmFrac > 0.94 && this.gear < p.gears.length && !this.airborne) {
        this.gear++; this.shiftTimer = 0.13; ev.shift = 1;
        if (input.throttle > 0.8 && !this.def.electric && Math.random() < 0.55) ev.backfire = true;
      } else if (this.gear > 1) {
        const lower = Math.abs(wheelOmega * this.gearRatio(this.gear - 1)) * 60 / (Math.PI * 2);
        if (lower < p.redline * (input.brake > 0.2 ? 0.8 : 0.66)) { this.gear--; this.shiftTimer = 0.08; ev.shift = -1; }
      }
    }
    // reverse: hold brake when (nearly) stopped
    if (input.brake > 0.5 && u < 0.8 && input.throttle < 0.1 && !reversing && !this.airborne) { this.gear = -1; }
    if (reversing && (input.throttle > 0.1 || u > 1)) this.gear = 1;
    let throttleF = reversing ? input.brake : input.throttle;
    let brakeF = reversing ? input.throttle : input.brake;
    if (reversing) { drive = throttleF > 0 && contactFrac > 0 ? -3800 * throttleF : 0; }

    // loads with longitudinal transfer and downforce
    const hcg = p.cgHeight;
    const down = p.downforce * u * u * m * 0.5;
    const weight = m * G * Math.cos(this.groundPitch) + down;
    const transfer = clamp((m * this.ax * hcg) / wb, -weight * 0.35, weight * 0.35);
    let Nf = weight * (this.b / wb) - transfer;
    let Nr = weight * (this.a / wb) + transfer;
    Nf *= contactFrac; Nr *= contactFrac;
    const wetGrip = lerp(1, 0.78, this.wetness);
    const mu = this.grip * surfaceGrip * (this.surface === 'gravel' || this.surface === 'grass' ? 1 : wetGrip);
    // drive split
    let driveF = 0, driveR = drive;
    if (p.drive === 'AWD') { driveF = drive * 0.4; driveR = drive * 0.6; }
    else if (p.drive === 'FWD') { driveF = drive; driveR = 0; }
    // traction control: cap drive to what the tyre can carry (with extra headroom for F1 launch grip)
    if (this.assists.tcs && !this.drifting) {
      driveR = clamp(driveR, -mu * Nr * 1.04, mu * Nr * 1.04);
      driveF = clamp(driveF, -mu * Nf * 1.04, mu * Nf * 1.04);
    }
    // brakes with ABS: never more than each axle can carry, so the car still steers
    const brakeForce = brakeF * p.brake * m;
    const dirU = Math.sign(u) || 1;
    let brakeFront = 0, brakeRear = 0;
    if (Math.abs(u) > 0.3) {
      brakeFront = -dirU * Math.min(brakeForce * this.brakeFront, mu * Nf * 0.9);
      brakeRear = -dirU * Math.min(brakeForce * (1 - this.brakeFront), mu * Nr * 0.75);
    } else if (brakeF > 0 && !reversing) {
      u *= 0.8; // hold still
    }
    if (input.handbrake && Math.abs(u) > 0.5) brakeRear += -dirU * m * 2.6;
    // rolling resistance and off-road drag
    const roll = -dirU * (m * 0.12 + m * surfaceDrag * 1.2) * contactFrac * Math.min(1, Math.abs(u) / 2);

    // slip angles (front steered, right positive)
    const vden = Math.abs(u) + 2.5;
    const steerSign = u >= -0.5 ? 1 : -1;
    const alphaF = Math.atan2(w + this.a * this.yawRate, vden) - this.steer * steerSign;
    const alphaR = Math.atan2(w - this.b * this.yawRate, vden);
    // rear grip: planted when gripping, smoothly loose once intentionally drifting
    let rearMu = mu;
    if (input.handbrake) rearMu *= this.driftEnabled ? 0.3 : 0.45;
    if (this.driftBlend > 0) rearMu *= lerp(1, 0.8, this.driftBlend);
    const powerOver = p.drive !== 'FWD' ? p.driftiness * this.diff * input.throttle * clamp(Math.abs(this.steerInput) + Math.abs(this.slip) * 2, 0, 1) : 0;
    rearMu *= 1 - 0.14 * powerOver;
    let FyF = -mu * Nf * tyreCurve(alphaF, 0.088, 0.05);
    let FyR = -rearMu * Nr * tyreCurve(alphaR, 0.086, lerp(0.03, 0.22, this.driftBlend));
    let FxF = driveF + brakeFront;
    let FxR = driveR + brakeRear;
    // friction circles (extra lateral-longitudinal grip headroom for planted F1 cornering)
    const circle = (fx: number, fy: number, lim: number) => {
      const mag = Math.hypot(fx, fy);
      return mag > lim && mag > 0 ? lim / mag : 1;
    };
    const sF = circle(FxF, FyF, mu * Nf * 1.12);
    FxF *= sF; FyF *= sF;
    const sR = circle(FxR, FyR, rearMu * Nr * 1.12);
    FxR *= sR; FyR *= sR;
    this.dbg.aF = alphaF; this.dbg.aR = alphaR; this.dbg.FyF = FyF; this.dbg.FyR = FyR; this.dbg.Nf = Nf; this.dbg.Nr = Nr; this.dbg.FxR = FxR; this.dbg.sR = sR;
    const cs = Math.cos(this.steer), sn = Math.sin(this.steer);
    Fx = FxF * cs - FyF * sn + FxR + roll + thrust;
    Fy = FyF * cs + FxF * sn + FyR;
    torque = this.a * (FyF * cs + FxF * sn) - this.b * FyR;
    // aero drag
    const drag = p.drag * speed * speed;
    Fx -= (u / (speed || 1)) * drag;
    Fy -= (w / (speed || 1)) * drag;

    // ---------- drift mode: smooth entry/exit, controllable counter-steer, slip ceiling ----------
    const prevSlip = this.slip;
    this.slip = speed > 3 ? Math.atan2(w, Math.abs(u)) : 0;
    const slipRate = (this.slip - prevSlip) / DT;
    const slipAbs = Math.abs(this.slip);
    if (!this.driftMode) {
      const enterSlip = input.handbrake ? 0.08 : 0.14;
      if (this.driftEnabled && !this.airborne && speed > 10 && slipAbs > enterSlip && (input.handbrake || input.throttle > 0.35)) {
        this.driftMode = true;
        this.driftDir = Math.sign(this.slip) || 1;
        this.driftCalm = 0;
      }
    } else {
      const feel = this.assists.driftFollowsSteer === true;
      const calm = slipAbs < (feel ? 0.1 : 0.085) || Math.sign(this.slip) !== this.driftDir;
      this.driftCalm = calm ? this.driftCalm + DT : 0;
      if (this.driftCalm > (feel ? 0.18 : 0.24) || speed < 8 || (this.airborne && this.airTime > 0.6)) this.driftMode = false;
    }
    this.drifting = this.driftMode && !this.airborne;
    // blend in and out over ~0.2 s rather than 0.1 s, so the hand-over between grip and slide is felt, not a snap
    const smooth = this.assists.driftFollowsSteer === true; // players; the AI keeps its tuned snap
    this.driftBlend = clamp(this.driftBlend + (this.drifting ? (smooth ? 6 : 10) : smooth ? -5 : -8) * DT, 0, 1);
    if (this.driftBlend <= 0) this.driftHold = 1;
    this.driftAngle = this.drifting ? slipAbs : 0;
    if (!this.airborne && speed > 6) {
      const I = this.yawInertia * contactFrac;
      // a handbrake flick with the wheel turned swings the tail out promptly (it used to take ~0.6 s to
      // become a drift at 28 m/s): a yaw push in the steering's direction while the slide builds
      if (smooth && input.handbrake && this.driftEnabled && Math.abs(input.steer) > 0.25 && speed > 10 && slipAbs < 0.3) {
        torque += input.steer * I * 3.2 * (1 - 0.7 * this.driftBlend) * contactFrac;
      }
      if (this.driftBlend > 0.01) {
        const dir = this.driftDir;
        const into = clamp(-input.steer * dir, -1, 1); // +1 = steering into the corner
        // the slide's angle follows the steering: hold it to hold the angle, ease off to straighten.
        // (It used to hold ~22 deg with the wheel let go, so a car kept sliding after the player released.)
        const wantHold = !this.assists.driftFollowsSteer || input.handbrake ? 1 : smoothstep(0.05, 0.55, Math.abs(input.steer));
        this.driftHold += clamp(wantHold - this.driftHold, -3 * DT, 6 * DT);
        const target = dir * this.driftHold * clamp(0.36 + 0.23 * into + 0.06 * input.throttle - 0.14 * input.brake, 0.06, 0.64);
        const k = (this.assists.stability ? 1 : 0.6) * this.driftBlend;
        // softer spring, more damping: the angle settles instead of wobbling round the target
        torque += (smooth ? -(target - this.slip) * 8.5 + slipRate * 3.4 : -(target - this.slip) * 12.5 + slipRate * 2.5) * I * k;
        // soft ceiling above 0.66 rad keeps aggressive slides controllable instead of spinning out
        if (slipAbs > 0.66) torque += (this.slip - Math.sign(this.slip) * 0.66) * 24 * I * this.driftBlend;
        if (input.throttle > 0.2) {
          // hold speed through the slide: push along the direction of travel
          const keep = m * 5.6 * Math.min(slipAbs, 0.7) * input.throttle * (0.6 + 0.4 * p.driftiness) * contactFrac * this.driftBlend;
          Fx += keep * (u / speed);
          Fy += keep * (w / speed);
        }
      }
      if (this.driftBlend < 0.99 && slipAbs > 0.1 && !(input.handbrake && this.driftEnabled)) {
        // grip driving: quietly catch slides (always on for the AI, paused while player pulls handbrake)
        const k = (this.assists.stability || !this.driftEnabled ? 1 : 0.35) * (1 - this.driftBlend);
        torque += (this.slip - Math.sign(this.slip) * 0.1) * 14 * I * k + slipRate * 1.5 * I * k;
      }
      if (!input.handbrake && !this.drifting && Math.abs(input.steer) < 0.15) {
        this.yawRate *= 1 - DT * 1.8 * contactFrac; // straighten up cleanly when the player lets go
      }
    }

    // ---------- integrate the planar body ----------
    if (!this.airborne) {
      const axC = Fx / m, ayC = Fy / m;
      this.ax = lerp(this.ax, axC, Math.min(1, DT * 12));
      this.ay = lerp(this.ay, ayC, Math.min(1, DT * 12));
      // gravity along the slope
      const slopeAccel = -G * Math.sin(this.groundPitch);
      u += (axC + slopeAccel) * DT;
      w += ayC * DT + G * Math.sin(this.groundRoll) * DT * 0.6;
      // low speed: follow the wheels kinematically
      const kin = smoothstep(4, 1, speed);
      const yawAcc = torque / this.yawInertia;
      this.yawRate += yawAcc * DT;
      const kinYaw = (u * Math.tan(this.steer)) / wb;
      this.yawRate = lerp(this.yawRate, kinYaw, kin);
      w = lerp(w, 0, kin * 0.5);
      if (brakeF > 0 && Math.abs(u) < 0.3 && !reversing && throttleF < 0.05) { u = 0; w *= 0.5; }
    } else if (!this.glideGate) {
      if (this.overbanked) {
        // post-roll-over recovery: level roll, damp yaw spin, and guide velocity along heading
        this.yawRate *= Math.max(0, 1 - DT * 5);
        this.flightRoll *= Math.max(0, 1 - DT * 3.8);
        const hdg = Math.atan2(this.vx, this.vz);
        const spA = Math.hypot(this.vx, this.vz);
        if (spA > 1) {
          const aligned = hdg + clamp(wrapAngle(this.heading - hdg), -1, 1) * Math.min(1, DT * 3);
          this.vx = Math.sin(aligned) * spA;
          this.vz = Math.cos(aligned) * spA;
        }
        u = this.vx * sinH + this.vz * cosH;
        w = -this.vx * cosH + this.vz * sinH;
        const dragA = (p.drag * speed * speed) / m;
        u -= Math.sign(u) * dragA * DT;
      } else {
        // in the air: keep momentum, a little steering, slowly level the yaw
        this.yawRate *= 1 - DT * 0.8;
        this.yawRate += input.steer * DT * 0.6;
        const dragA = (p.drag * speed * speed) / m;
        u -= Math.sign(u) * dragA * DT;
      }
    }
    this.heading -= this.yawRate * DT;
    this.heading = wrapAngle(this.heading);
    const sinN = Math.sin(this.heading), cosN = Math.cos(this.heading);
    // the body turned: re-express (u, w) in the new frame (keeps velocity in world space)
    void sinH2; void cosH2;
    this.vx = sinH * u - cosH * w;
    this.vz = cosH * u + sinH * w;
    // velocity tends to follow the new heading through the tyres next step
    this.x += this.vx * DT;
    this.z += this.vz * DT;
    this.y += this.vy * DT;
    void sinN; void cosN;

    // ---------- walls ----------
    this.collideWalls();

    // ---------- attitude (visual) ----------
    const airPitch = clamp(Math.atan2(this.vy, Math.max(8, speed)) * 0.6, -0.35, 0.35);
    const tgtPitch = this.glideGate
      ? (Math.abs(this.flightPitch) > 1e-4 ? clamp(this.flightPitch + Math.atan2(this.vy, Math.max(8, speed)) * 0.3, -0.55, 0.55) : airPitch)
      : this.airborne ? airPitch : this.groundPitch + this.ax * 0.0045;
    const tgtRoll = this.glideGate || this.overbanked
      ? this.flightRoll
      : this.airborne ? 0 : this.groundRoll - this.ay * 0.0055;
    this.pitch += (tgtPitch - this.pitch) * Math.min(1, DT * (this.glideGate ? 8 : this.airborne ? 2.5 : 9));
    this.roll += (tgtRoll - this.roll) * Math.min(1, DT * (this.glideGate ? 18 : this.overbanked ? 8 : this.airborne ? 2 : 9));

    // ---------- wheels (visual spin, compression, skids) ----------
    const lockR = input.handbrake && !this.airborne;
    for (let k = 0; k < 4; k++) {
      const wh = this.wheels[k];
      const front = k < 2;
      const target = lockR && !front ? 0 : u / wheelR + (!front && this.drifting ? input.throttle * 25 : 0);
      wh.omega = wh.contact ? target : wh.omega * (1 - DT * 0.5);
      wh.spin += wh.omega * DT;
      const bodyAt = this.y + Math.sin(this.pitch) * wh.z + Math.sin(this.roll) * wh.x;
      wh.compress = clamp(wh.groundY - bodyAt, -0.14, 0.2);
      const latSlip = front ? Math.abs(alphaF) : Math.abs(alphaR);
      const skid = wh.contact && (wh.surface === 'asphalt' || wh.surface === 'ramp') ? smoothstep(0.1, 0.32, latSlip) * smoothstep(5, 14, speed) : 0;
      const spin = !front && wh.contact && sR < 0.98 && input.throttle > 0.5 ? 0.6 : 0;
      const lock = !front && lockR && Math.abs(u) > 4 ? 0.9 : 0;
      const brakeLock = brakeF > 0.8 && Math.abs(u) > 6 ? 0.25 : 0;
      wh.slip = Math.max(skid, spin, lock, brakeLock);
    }

    // ---------- water ----------
    if (water >= 2 && this.y < 0.6) {
      if (this.overbanked || this.recoverTimer > 0) {
        this.placeOnRoad(this.index, 0, Math.max(18, this.speed * 0.5));
      } else {
        ev.splash = true;
      }
    }
    if (this.boost > 0) this.boost -= DT;
    void throttleF;
  }

  /** Called by the race when the car leaves an open gate's lip. */
  startGlide(gateIndex: number) {
    const g = this.track.gates[gateIndex];
    // keep the direction of travel (a drifting car keeps its slide into the air)
    const sp = Math.max(this.speed, GLIDE.minSpeed + 4);
    const travel = this.speed > 1 ? Math.atan2(this.vx, this.vz) : this.heading;
    this.vx = Math.sin(travel) * sp;
    this.vz = Math.cos(travel) * sp;
    this.vy = Math.max(this.vy, 3.5);
    this.beginFlight(g, gateIndex);
    this.events.glideStart = gateIndex + 1;
  }

  /** Called by the race when the car leaves a ramp fast enough to fly: line i of the race's own
   *  flights (Vehicle.flights). The car keeps its speed and its climb. */
  startFlight(i: number) {
    this.beginFlight(this.flights[i], FLIGHT_LINE + i);
  }

  private beginFlight(g: WingGate, index: number) {
    this.glideGate = g;
    this.glideGateIndex = index;
    this.glideTime = 0;
    this.glideT = 0;
    this.flightPitch = 0;
    this.flightRoll = 0;
    this.glideAltOffset = 0;
    this.overbanked = false;
    this.recoverTimer = 0;
    this.diveLanding = false;
    this.diveCap = Infinity;
    this.flightV0 = Math.hypot(this.vx, this.vz);
    this.flightY0 = this.y;
    this.flightVy0 = this.vy;
    // a gate glide flies at 30 m/s or more; a ramp flight keeps its own speed
    this.glideSpeed = index >= FLIGHT_LINE ? this.flightV0 : Math.max(30, this.flightV0);
    this.ringMask = 0;
    this.ringCount = 0;
  }

  /** The height the line asks for at fraction t (clamped to 0..1), eased up or down towards the
   *  centre of any ring on it (by up to FLY.ringReach, over 0.2 of the line either side). */
  private lineY(g: WingGate, t: number, ux: number, uz: number) {
    const tc = clamp(t, 0, 1);
    let y = lerp(g.start[1], g.target[1], tc) + g.apex * glideShape(tc);
    for (const r of this.rings) {
      const px = r.x - g.start[0], pz = r.z - g.start[2];
      const tr = (px * ux + pz * uz) / g.span;
      if (tr < 0 || tr > 1 || Math.abs(px * uz - pz * ux) > r.r + 2) continue;
      const w = 1 - smoothstep(0, 0.2, Math.abs(tc - tr));
      if (w <= 0) continue;
      const base = lerp(g.start[1], g.target[1], tr) + g.apex * glideShape(tr);
      y += w * clamp(r.y - base, -FLY.ringReach, FLY.ringReach);
    }
    return y;
  }

  /** One step of a flight: a wing gate's glide or a ramp flight, each following its line. The
   *  throttle dives (nose down, trading height for speed), the brake climbs (nose up, bleeding speed
   *  into a stall) and steering banks the wing to turn, within a corridor around the line; banking
   *  past OVERBANK_RAD folds the wing. Rings add speed, and a clean landing pays a burst of nitro.
   *  Returns the vertical force (per unit mass). */
  private glideStep(input: DriveInput, groundLift: number, groundY: number) {
    const g = this.glideGate!;
    const ev = this.events;
    const tr = this.track;
    const ramp = this.glideGateIndex >= FLIGHT_LINE;
    this.glideTime += DT;
    const dx = g.target[0] - g.start[0], dz = g.target[2] - g.start[2];
    const span = g.span;
    const ux = dx / span, uz = dz / span;
    const px = this.x - g.start[0], pz = this.z - g.start[2];
    const t = clamp((px * ux + pz * uz) / span, 0, 1.3);
    this.glideT = t;
    const lateral = -(px * uz - pz * ux); // positive = right of the line

    // flight inputs: W (throttle) pitches the nose down to dive, S (brake) pitches it up to climb,
    // A/D (steer) bank the wing to turn
    const diveIn = clamp(input.throttle - input.brake, 0, 1);
    const climbIn = clamp(input.brake - input.throttle, 0, 1);
    const steerIn = clamp(input.steer, -1, 1);

    // bank: held steering rolls the wing over; past OVERBANK_RAD it folds and the car falls, levelling
    if (Math.abs(steerIn) > 0.05) {
      this.flightRoll += (1.5 * steerIn - 0.55 * this.flightRoll) * DT;
    } else {
      this.flightRoll *= Math.max(0, 1 - 3.2 * DT);
      if (Math.abs(this.flightRoll) < 1e-4) this.flightRoll = 0;
    }
    if (Math.abs(this.flightRoll) > OVERBANK_RAD) {
      this.roll = this.flightRoll;
      this.overbanked = true;
      this.recoverTimer = 1.5;
      ev.glideEnd = 2;
      ev.air = this.glideTime;
      ev.dist = Math.hypot(this.x - g.start[0], this.z - g.start[2]);
      this.endFlight();
      this.glideTime = 0;
      this.glideT = 0;
      this.yawRate *= 0.35;
      this.wingDeploy = Math.max(0, this.wingDeploy - DT * 4);
      return groundLift;
    }

    // airspeed and pitch: a dive gains speed up to DIVE_MAX_SPEED, a climb bleeds it (to the stall
    // floor), and otherwise a gate glide cruises at 30-70 m/s while a ramp flight keeps its own
    const spNow = Math.hypot(this.vx, this.vz);
    if (this.glideSpeed <= 0) this.glideSpeed = ramp ? spNow : Math.max(30, spNow);
    let vh = this.glideSpeed;
    const climbAuth = smoothstep(20, 28, vh);
    const stall = smoothstep(22, STALL_MIN_SPEED, vh);
    let tgtPitch = 0;
    if (diveIn > 0) tgtPitch = -0.42 * diveIn;
    else if (climbIn > 0) tgtPitch = lerp(0.36 * climbIn * climbAuth, -0.2, stall);
    this.flightPitch += clamp(tgtPitch - this.flightPitch, -2.4 * DT, 2.4 * DT);
    if (diveIn === 0 && climbIn === 0 && Math.abs(this.flightPitch) < 1e-4) this.flightPitch = 0;
    const diving = diveIn > 0 ? clamp(-this.flightPitch / 0.42, 0, 1) : 0;
    if (diveIn > 0) {
      if (vh < DIVE_MAX_SPEED) vh = Math.min(DIVE_MAX_SPEED, vh + (13.5 * diving * diveIn + Math.max(0, -this.vy) * 0.45) * DT);
    } else if (climbIn > 0 || this.flightPitch > 0.02) {
      const climbFrac = Math.max(climbIn, clamp(this.flightPitch / 0.36, 0, 1));
      // a ramp flight never bleeds below the speed that still lands it within FLIGHT.rampMaxTime
      const keep = ramp ? Math.min(this.flightV0, (Math.max(0, 1 - t) * span) / Math.max(0.25, FLIGHT.rampMaxTime - 0.25 - this.glideTime)) : 0;
      vh = Math.max(Math.min(vh, Math.max(STALL_MIN_SPEED, keep)), vh - (9 * climbFrac + Math.max(0, this.vy) * 0.35) * DT);
    } else if (vh > 70 && !ramp) {
      vh = Math.max(70, vh - 2.5 * DT);
    } else {
      vh = ramp ? spNow : clamp(spNow, 30, 70);
    }
    this.glideSpeed = vh;

    // the corridor: a gate glide leans at most FLY.gateLean off its line, narrowing to the landing
    // road from t 0.8; a ramp flight stays over the asphalt, wing and all
    let off: number, lim: number, sx: number, sz: number;
    if (ramp) {
      off = this.lat;
      lim = Math.max(1.5, tr.halfW[this.index] - FLY.wingHalfSpan);
      sx = tr.rx[this.index]; sz = tr.rz[this.index];
    } else {
      off = lateral;
      const end = Math.min(FLY.gateLean, Math.max(1.5, tr.halfW[g.land] - FLY.wingHalfSpan));
      lim = lerp(FLY.gateLean, end, clamp((t - 0.8) / 0.2, 0, 1));
      sx = -uz; sz = ux;
    }
    // a gate glide's wing banked on towards its overbank lets go of the corridor (from 40 to 55
    // degrees), so an over-banking car falls away as the owner's flight law has it (a ramp flight
    // always stays over the asphalt)
    const hold = ramp ? 1 : 1 - smoothstep(0.7, 0.96, Math.abs(this.flightRoll));
    // horizontal: the bank turns the car; with no bank it tracks the line. Turning out towards the
    // corridor's edge, the line takes over over its last 1.5 m (the wing stays banked, so held
    // steering still rolls it over)
    const bankYaw = clamp((Math.sin(this.flightRoll) * 1.1 + steerIn * 0.28) * this.wingSteer, -1.2, 1.2);
    const edge = bankYaw * off > 0 ? 1 - smoothstep(lim - 1.5, lim, Math.abs(off)) * hold : 1;
    const launchRamp = smoothstep(0.08, 0.3, this.glideTime);
    const steerBlend = smoothstep(0.04, 0.22, Math.max(Math.abs(steerIn), Math.abs(this.flightRoll))) * launchRamp * edge;
    const desired = g.bearing + clamp(lateral * 0.06, -0.35, 0.35) - steerIn * 0.12 * edge;
    const guideYaw = clamp(-wrapAngle(desired - this.heading) * 2.2, -0.9, 0.9);
    this.yawRate = lerp(guideYaw, bankYaw, steerBlend);
    // velocity follows the heading (the wing carves the air)
    const cur = Math.atan2(this.vx, this.vz);
    const turned = cur + clamp(wrapAngle(this.heading - cur), -2 * DT, 2 * DT);
    this.vx = Math.sin(turned) * vh;
    this.vz = Math.cos(turned) * vh;
    // at the corridor's edge the car slides along it, keeping its speed (and never moves past the
    // edge within this step either); a wing that let go and levels out again is eased back inside
    // at up to 15 m/s
    const sg = Math.sign(off) || 1;
    const over = Math.abs(off) - lim;
    if (over > 0) {
      const back = Math.min(over, 15 * DT) * hold;
      this.x -= sx * sg * back;
      this.z -= sz * sg * back;
    }
    const out = (this.vx * sx + this.vz * sz) * sg, room = Math.max(0, -over) / DT;
    if (out > room && hold > 0) {
      this.vx -= sx * sg * (out - room) * hold;
      this.vz -= sz * sg * (out - room) * hold;
      const k = vh / (Math.hypot(this.vx, this.vz) || 1);
      this.vx *= k;
      this.vz *= k;
    }

    // vertical: every flight follows its line's height and slope, moved off it by the dive or the
    // climb. The line ends 0.2-0.3 m above the road, so over its last 15 % it eases 0.45 m lower
    // and the wheels come down onto the road.
    const dt2 = 0.002;
    const pull = (tt: number) => 0.45 * clamp((tt - 0.85) / 0.15, 0, 1);
    const yLine = this.lineY(g, t, ux, uz) - pull(t);
    const vyLine = ((this.lineY(g, t + dt2, ux, uz) - pull(t + dt2) - yLine) / (dt2 * span)) * vh;
    // a gate dive's floor, as the lowest offset from the line it allows (never above the line: the
    // line itself may run lower, into the landing): FLIGHT.diveClear m over the ground under the car
    // and 20 m ahead and over the landing's own height, and FLIGHT.gateDiveFloor m over the ground or
    // water across the corridor (looking ahead, so it climbs back before a cliff)
    let lowest = -FLIGHT.diveDepth;
    if (!ramp && diveIn > 0) {
      const ahead = tr.ground(this.x + Math.sin(this.heading) * 20, this.z + Math.cos(this.heading) * 20, this.index, this.aheadHit);
      const tc = Math.min(t, 1);
      const plain = lerp(g.start[1], g.target[1], tc) + g.apex * glideShape(tc);
      const floor = Math.max(Math.max(this.hit.y, ahead.y) + FLIGHT.diveClear, g.target[1] + FLIGHT.diveClear, plain - roomAt(gateRoom(tr, g, FLIGHT.gateDiveFloor), t));
      lowest = Math.max(lowest, Math.min(0, floor - yLine));
    }
    // the dive's and the climb's offset from the line. A dive goes down from t 0.10 and 0.18 s,
    // easing onto its floor, and never sinks faster than 15 m/s; a climb goes up while the wing has
    // the speed for it, falling back as it stalls; with neither held it eases back onto the line
    const diveReady = smoothstep(0.1, 0.25, t) * smoothstep(0.18, 0.45, this.glideTime);
    const prevOff = this.glideAltOffset;
    let altOff = prevOff;
    if (diveIn > 0) {
      altOff -= Math.min(18 * diveIn * diveReady, 3 * Math.max(0, altOff - lowest), Math.max(0, 15 + vyLine)) * DT;
    } else if (climbIn > 0) {
      if (climbAuth > 0.05) altOff = Math.min(FLIGHT.climbHeight, altOff + 9.5 * climbIn * climbAuth * DT);
      if (stall > 0 && altOff > 0) altOff = Math.max(0, altOff - 6.5 * stall * DT);
    } else {
      altOff *= Math.max(0, 1 - 2.5 * DT);
      if (Math.abs(altOff) < 1e-4) altOff = 0;
    }
    // (a ramp flight's dive is its own, below: its offset is only ever a climb)
    if (ramp) altOff = Math.max(0, altOff);
    let offRate = (altOff - prevOff) / DT;
    // where the floor rises over the dive, the dive rises with it (at the floor's own rate, kept
    // within 18 m/s down and 25 m/s up so a step in the ground ahead never jolts the car)
    if (altOff < lowest) { offRate = clamp((lowest - prevOff) / DT, -18, 25); altOff = lowest; }
    this.glideAltOffset = altOff;
    // a gate dive over the road the gate lands on (in its last FLIGHT.gateLandRoad m, from t 0.6)
    // comes down onto it; anywhere else (a gorge, water, the loop the gate skips) it climbs back to
    // the line before the landing, as every offset does from t 0.8
    if (ramp || diving <= 0) this.diveLanding = false;
    else if (!this.diveLanding && t >= FLIGHT.landFromGate && this.overLandingRoad(g)) this.diveLanding = true;
    const fadeAt = (tt: number) => (this.diveLanding ? 1 : 1 - smoothstep(0.8, 0.95, tt));
    const fade = fadeAt(t);
    let yDes = yLine + altOff * fade;
    let vyDes = vyLine + offRate * fade + (altOff * (fadeAt(t + dt2) - fade) / (dt2 * span)) * vh;
    if (this.diveLanding) {
      // onto the landing road from t 0.84: the target sinks to the road, and into it by 0.94
      const sink = smoothstep(0.84, 0.94, t);
      yDes = lerp(yDes, groundY - 0.25, sink);
      vyDes = lerp(vyDes, tr.grade[this.index] * vh - 2.5, sink);
    } else if (!ramp && climbIn > 0 && stall > 0.2 && t > 0.45) {
      // a stalled climb sinks smoothly towards the landing rather than hovering
      yDes = Math.min(yDes, lerp(yLine, g.target[1] - 0.15, smoothstep(0.45, 0.92, t)));
    }
    // where the road under the car lies lower than the road at the line's end (it falls away past
    // the landing), the line follows it down: from 0.85 of a ramp flight (always over its road),
    // and past the end of a gate's line (lines end 0.3 and 0.2 m above their road)
    // (a gate dive onto its landing road already aims at the road under it)
    const endRoad = g.target[1] - (ramp ? 0.3 : 0.2);
    if (!this.diveLanding) yDes -= Math.max(0, endRoad - groundY) * (ramp ? clamp((t - 0.85) / 0.15, 0, 1) : clamp((t - 1) / 0.05, 0, 1));
    // the lift-off's own arc, blended into the line: a ramp flight takes 0.25 s; a gate glide floats
    // on its opening wing (0.3 G) and joins the line from 0.1 s to 0.7 s
    const tau = this.glideTime;
    const fall = ramp ? G : 0.3 * G;
    const b = ramp ? smoothstep(0, 0.25, tau) : smoothstep(0.1, 0.7, tau);
    const yB = this.flightY0 + this.flightVy0 * tau - 0.5 * fall * tau * tau, vyB = this.flightVy0 - fall * tau;
    const rampDive = ramp ? diving * diveReady : 0;
    if (ramp) {
      // never more than FLIGHT.maxHeight above the road, and once diving, never climbing back
      if (yDes > groundY + FLIGHT.maxHeight) { yDes = groundY + FLIGHT.maxHeight; vyDes = Math.min(vyDes, 0); }
      if (rampDive > 0) this.diveCap = Math.min(this.diveCap, this.y + 0.5);
      if (yDes > this.diveCap) { yDes = this.diveCap; vyDes = Math.min(vyDes, 0); }
    }
    let vy = lerp(vyB, vyDes, b) + clamp((lerp(yB, yDes, b) - this.y) * 12, -15, 15);
    const h = Math.max(0, this.y - groundY);
    if (ramp) {
      // a fast flight's line comes down steeply, so near the road the sink eases off: every flight
      // touches down gently
      vy = Math.max(vy, -(FLIGHT.rampFlare[0] + FLIGHT.rampFlare[1] * h));
      if (rampDive > 0) {
        // a ramp dive: sink fast while high, flaring to a gentle touchdown near the road
        const sink = clamp(FLIGHT.rampDiveFlare * h, FLIGHT.rampDiveVy[0], Math.max(FLIGHT.rampDiveVy[1], FLIGHT.rampDiveFast * vh, -vyDes));
        vy = lerp(vy, -sink, rampDive);
      }
    } else {
      // a gate dive flares onto the landing road, touching down gently (closing on the road, which
      // may itself be falling away)
      if (this.diveLanding) vy = Math.max(vy, tr.grade[this.index] * vh - (1.5 + 3 * h));
      // climbing, and stalling, the wing's lift is 0.15 to 2.4 G, falling to 0.65 G in the stall:
      // a climb carries on upwards for a moment, and a stalling wing can't hold the car up
      if (climbIn > 0 || stall > 0) vy = clamp(vy, this.vy - 0.85 * G * DT, this.vy + (lerp(2.4, 0.65, stall) - 1) * G * DT);
      // and a climb rises at most 12.5 m/s (or with a line that rises faster)
      if (climbIn > 0) vy = Math.min(vy, Math.max(12.5, vyLine + 0.5, this.vy - 0.85 * G * DT));
    }
    const lift = G + (vy - this.vy) / DT;
    // wing animation
    this.wingDeploy = Math.min(1, this.wingDeploy + DT * 4);
    // rings: the car's centre within r of a ring's centre, in its plane, within 2 m along it; each
    // adds BOOST.ringKick m/s, up to FLIGHT.maxSpeed (or the lift-off speed on a ramp flight)
    const top = Math.max(FLIGHT.maxSpeed, this.flightV0);
    for (let k = 0; k < this.rings.length && k < 31; k++) {
      if (this.ringMask & (1 << k)) continue;
      const rg = this.rings[k];
      const fx = Math.sin(rg.yaw), fz = Math.cos(rg.yaw);
      const qx = this.x - rg.x, qy = this.y - rg.y, qz = this.z - rg.z;
      if (Math.abs(qx * fx + qz * fz) > 2) continue;
      const side = -qx * fz + qz * fx;
      if (side * side + qy * qy > rg.r * rg.r) continue;
      this.ringMask |= 1 << k;
      this.ringCount++;
      ev.ring++;
      const v = Math.hypot(this.vx, this.vz), nv = Math.max(v, Math.min(v + BOOST.ringKick, ramp ? top : FLIGHT.maxSpeed));
      this.vx *= nv / (v || 1);
      this.vz *= nv / (v || 1);
      this.glideSpeed = Math.max(this.glideSpeed, nv);
    }
    // a gate glide over a gorge or water: wheels in the water, or off the road before the landing,
    // mean a rescue to the landing
    let rescue = false;
    if (!ramp) {
      for (const wh of this.wheels) {
        if (!wh.contact) continue;
        if (wh.surface === 'water' || (wh.surface === 'grass' && t < FLIGHT.landFromGate)) rescue = true;
      }
    }
    // land when the wheels touch past the line's landing fraction
    const landed = !rescue && !this.airborne && t > (ramp ? FLIGHT.landFromRamp : FLIGHT.landFromGate) && this.glideTime > (ramp ? 0.25 : 0.6);
    const late = rescue || (ramp ? this.glideTime > FLIGHT.rampMaxTime : this.glideTime > span / 30 * 1.6 + 1.5) || t > 1.25;
    if (landed || late) {
      // (a ramp flight, or a gate dive onto the landing road, can come down well short of its
      // line's end: look from where the car is)
      const road = tr.ground(this.x, this.z, ramp || this.diveLanding ? this.index : g.land, this.hit);
      const roadHeading = tr.pointAt(road.index).heading;
      const align = Math.abs(wrapAngle(roadHeading - this.heading));
      const onAsphalt = road.onRoad && Math.abs(road.lat) < tr.halfW[road.index];
      ev.air = this.glideTime;
      ev.dist = Math.hypot(this.x - g.start[0], this.z - g.start[2]);
      if (late && !landed) {
        this.rescueTo(g.land);
        ev.glideEnd = 3;
      } else if (onAsphalt && align < 0.35 && this.vy > -9) {
        ev.glideEnd = 1;
        ev.perfect = align < 0.12 && this.vy > -5;
        this.boost = (ev.perfect ? BOOST.landPerfect : BOOST.landClean) + BOOST.perRing * this.ringCount;
        this.vy = Math.max(this.vy, -2);
      } else ev.glideEnd = 2;
      if (ev.glideEnd !== 3) {
        this.index = road.index;
        this.lat = road.lat;
        for (const w of this.wheels) w.hint = road.index;
      }
      this.endFlight();
      this.flightRoll = 0;
      return groundLift;
    }
    return lift;
  }

  /** The flight is over (landed, rescued or banked past OVERBANK_RAD): the wing's flight state goes
   *  (the bank stays with an over-banked car, which levels it on the way down). */
  private endFlight() {
    this.glideGate = null;
    this.glideGateIndex = -1;
    this.flightPitch = 0;
    this.glideAltOffset = 0;
    this.glideSpeed = 0;
    this.diveLanding = false;
    this.sinceFlight = 0;
  }

  /** Is the road under the car the one its gate lands on, in the last FLIGHT.gateLandRoad m before
   *  the landing, with the car over its asphalt and the road running the glide's way? */
  private overLandingRoad(g: WingGate) {
    const tr = this.track, i = this.index;
    const before = tr.forward(i, g.land) * tr.ds;
    if (before < 0 || before > FLIGHT.gateLandRoad || !this.onRoad) return false;
    if (Math.abs(this.lat) > tr.halfW[i] - this.def.width * 0.5) return false;
    return Math.abs(wrapAngle(Math.atan2(tr.tx[i], tr.tz[i]) - g.bearing)) < 0.35;
  }

  /** Put the car back on the road (respawn or glide rescue). */
  rescueTo(i: number, speedFrac = 0.6) {
    const sp = Math.max(18, this.speed * speedFrac);
    this.placeOnRoad(i, 0, sp);
  }

  private collideWalls() {
    const t = this.track;
    const ev = this.events;
    const sinH = Math.sin(this.heading), cosH = Math.cos(this.heading);
    const L = this.def.length, r = this.def.width * 0.47;
    const offs = [L / 2 - r * 0.9, 0, -(L / 2 - r * 0.9)];
    const bottom = this.y + 0.1, top = this.y + 1.3;
    const near = t.wallsNear(this.x, this.z);
    // Push every touching contact circle out of its wall, but answer with ONE velocity response a
    // frame (the hardest contact). Three circles each reacting on their own used to fire two or three
    // "hits" for one touch, which shook the camera and bounced the car off and back on.
    let hit: { nx: number; nz: number; vn: number; o: number } | null = null;
    let touch: { nx: number; nz: number; pen: number; o: number } | null = null;
    for (const o of offs) {
      const cx = this.x + sinH * o, cz = this.z + cosH * o;
      for (const wi of near) {
        const wl = t.walls[wi];
        // a car gliding a gate flies over that gate's own barrier (its corridor would pin it there),
        // and an over-banked car falling from its glide never pinballs off a gate's barriers
        if (wl.gate !== undefined && (wl.gate === this.glideGateIndex || this.overbanked || this.recoverTimer > 0 || (t.kickRaise[wl.gate] > 0.5 && !this.holoSolid))) continue;
        if (wl.land !== undefined && (this.glideGate || this.overbanked || this.recoverTimer > 0)) continue;
        if (wl.gate === undefined && (bottom > wl.y + wl.top || top < wl.y - 0.5)) continue;
        const sx = wl.x2 - wl.x1, sz = wl.z2 - wl.z1;
        const len2 = sx * sx + sz * sz;
        const tt = clamp(((cx - wl.x1) * sx + (cz - wl.z1) * sz) / (len2 || 1), 0, 1);
        const qx = wl.x1 + sx * tt, qz = wl.z1 + sz * tt;
        const d = (cx - qx) * wl.nx + (cz - qz) * wl.nz; // signed distance (positive = inside)
        if (d >= r || d < -r * 2.5) continue;
        // also require being close along the segment
        const ex = cx - qx - wl.nx * d, ez = cz - qz - wl.nz * d;
        if (ex * ex + ez * ez > 0.25) continue;
        const pen = r - d;
        this.x += wl.nx * pen;
        this.z += wl.nz * pen;
        if (!touch || pen > touch.pen) touch = { nx: wl.nx, nz: wl.nz, pen, o };
        const vn = this.vx * wl.nx + this.vz * wl.nz;
        if (vn < 0 && (!hit || vn < hit.vn)) hit = { nx: wl.nx, nz: wl.nz, vn, o };
        else if (vn >= 0) ev.scrape = Math.max(ev.scrape, Math.abs(this.vx * -wl.nz + this.vz * wl.nx) * 0.3);
      }
    }
    const fresh = this.sinceWall > 0.3; // nothing touched for a moment: this is a new hit
    if (touch) this.sinceWall = 0;
    if (!touch) return;
    if (!hit) {
      // resting on the wall without pushing into it (crawling along it, or the back brushing it):
      // only help the nose round if it points into the wall
      this.turnOffWall(touch.nx, touch.nz, false, 0, touch.o);
      return;
    }

    const { nx, nz, vn, o } = hit;
    const tx = -nz, tz = nx;
    const speedIn = Math.hypot(this.vx, this.vz);
    const vtIn = this.vx * tx + this.vz * tz;
    const fwdIn = this.vx * sinH + this.vz * cosH;
    // how much the nose points into the wall (1 = straight at it, <= 0 = along it or away)
    const noseIn = -(sinH * nx + cosH * nz);
    const recovering = this.recoverTimer > 0;
    // a real hit, as opposed to the car leaning on the wall (the back swinging in while it turns away,
    // or a slow push along it): only real hits scrub speed, kick the yaw and shake the camera
    const hard = fresh ? -vn > 1.5 : -vn > 6;

    // remove the speed into the wall; no bounce, so the car can't rattle off and back on
    this.vx -= nx * vn;
    this.vz -= nz * vn;
    const vt = this.vx * tx + this.vz * tz;
    if (hard) {
      // light barrier grazes slide smoothly instead of scrubbing speed unfairly
      const scrub = -vn < 6 ? 0.24 : 0.35;
      const loss = Math.min(Math.abs(vt), -vn * scrub + 0.6 * DT * 9.81 * 0.4);
      this.vx -= tx * Math.sign(vt) * loss;
      this.vz -= tz * Math.sign(vt) * loss;
    } else {
      // leaning on the wall costs almost nothing
      const loss = Math.min(Math.abs(vt), DT * 1.2);
      this.vx -= tx * Math.sign(vt) * loss;
      this.vz -= tz * Math.sign(vt) * loss;
    }
    // arcade wall ride: a car that clips a barrier glances off along it instead of stopping dead.
    // The share of its speed it keeps falls with the angle of the hit: ~97 % at 10 deg, ~85 % at 30,
    // ~70 % at 45, ~55 % at 60, 40 % head-on. Only forwards, and never while recovering from a fall.
    if (!recovering && fwdIn > 2 && speedIn > 4) {
      const angle = Math.atan2(-vn, Math.abs(vtIn));
      const keep = speedIn * lerp(0.97, 0.4, smoothstep(0.15, 1.35, angle));
      const vtNow = this.vx * tx + this.vz * tz;
      if (Math.abs(vtNow) < keep) {
        // which way along the wall: the way the car was sliding, or the road's way on a square hit
        const i = this.index;
        const along = Math.abs(vtIn) > 1 ? Math.sign(vtIn) : Math.sign(tx * this.track.tx[i] + tz * this.track.tz[i]) || 1;
        const add = keep - Math.abs(vtNow) * Math.sign(vtNow * along || 1);
        this.vx += tx * along * add;
        this.vz += tz * along * add;
      }
    }
    // ease the car off the wall: a small outward drift so it leaves the barrier instead of grinding along it
    if (!recovering) {
      const sep = lerp(0.35, 1.1, smoothstep(2, 12, -vn));
      this.vx += nx * sep;
      this.vz += nz * sep;
    }
    if (hard) ev.impact = Math.max(ev.impact, -vn);
    ev.scrape = Math.max(ev.scrape, Math.abs(vt));

    this.turnOffWall(nx, nz, hard, vn, o);
  }

  /** Turn the nose along the wall only while it points INTO the wall. A car already pointing along it
   *  or away is left alone, so steering away is never fought (and the back swinging in as the car turns
   *  away doesn't drag it back). The target aims a few degrees off the wall, so the car peels away from
   *  it rather than hugging it. */
  private turnOffWall(nx: number, nz: number, hard: boolean, vn: number, o: number) {
    const sinH = Math.sin(this.heading), cosH = Math.cos(this.heading);
    const noseIn = -(sinH * nx + cosH * nz);
    if (noseIn <= 0.02) return;
    const tx = -nz, tz = nx;
    const recovering = this.recoverTimer > 0;
    const speed = Math.hypot(this.vx, this.vz);
    const i = this.index;
    const vt = this.vx * tx + this.vz * tz;
    // which way along the wall: where the car is going, or the road's way when it has (nearly) stopped
    const along = Math.abs(vt) > 3 ? Math.sign(vt) : Math.sign(tx * this.track.tx[i] + tz * this.track.tz[i]) || 1;
    const off = 0.09; // ~5 deg away from the wall
    const ax = tx * along * Math.cos(off) + nx * Math.sin(off), az = tz * along * Math.cos(off) + nz * Math.sin(off);
    const diff = wrapAngle(Math.atan2(ax, az) - this.heading);
    // a hit swings it most of the way at once; leaning on the wall turns it steadily, fastest when slow,
    // so a car parked nose-first on the wall comes round in about half a second
    const rate = hard ? Math.min(0.8, -vn * 0.05 + 0.15) : Math.min(1, DT * lerp(5, 1.5, smoothstep(3, 20, speed)));
    this.heading += clamp(diff, -1, 1) * rate;
    if (hard) this.yawRate *= recovering ? 0.35 : 0.5;
    else if (this.yawRate * diff < 0) this.yawRate *= 0.8; // only damp a spin that points back into the wall
    if (hard && o !== 0 && !recovering) this.yawRate += Math.sign(o) * vn * 0.006;
  }

  clearEvents() {
    const e = this.events;
    e.impact = 0; e.scrape = 0; e.landed = 0; e.glideStart = 0; e.glideEnd = 0; e.perfect = false; e.air = 0; e.dist = 0; e.ring = 0; e.splash = false; e.backfire = false; e.shift = 0;
  }

  /** Compact snapshot for rewind. */
  snapshot(): number[] {
    return [
      this.x, this.y, this.z, this.heading, this.vx, this.vy, this.vz, this.yawRate,
      this.pitch, this.roll, this.steer, this.rpm, this.gear, this.index, this.boost,
      this.wingDeploy, this.glideGateIndex, this.glideTime, this.airTime,
      this.boosting ? 1 : 0, this.driftBlend, this.flightPitch, this.flightRoll, this.glideAltOffset,
      this.glideSpeed, this.overbanked ? 1 : 0, this.recoverTimer, this.diveCap,
      this.flightV0, this.flightY0, this.flightVy0, this.ringMask, this.ringCount, this.sinceFlight,
      this.diveLanding ? 1 : 0, this.sinceWall,
    ];
  }

  restore(s: number[]) {
    [this.x, this.y, this.z, this.heading, this.vx, this.vy, this.vz, this.yawRate, this.pitch, this.roll, this.steer, this.rpm, this.gear, this.index, this.boost, this.wingDeploy, this.glideGateIndex, this.glideTime, this.airTime] = s;
    this.boosting = (s[19] ?? 0) > 0.5;
    this.driftBlend = s[20] ?? 0;
    this.flightPitch = s[21] ?? 0;
    this.flightRoll = s[22] ?? 0;
    this.glideAltOffset = s[23] ?? 0;
    this.glideSpeed = s[24] ?? 0;
    this.overbanked = (s[25] ?? 0) > 0.5;
    this.recoverTimer = s[26] ?? 0;
    this.diveCap = s[27] ?? Infinity;
    this.flightV0 = s[28] ?? 0;
    this.flightY0 = s[29] ?? 0;
    this.flightVy0 = s[30] ?? 0;
    this.ringMask = s[31] ?? 0;
    this.ringCount = s[32] ?? 0;
    this.sinceFlight = s[33] ?? Infinity;
    this.diveLanding = (s[34] ?? 0) > 0.5;
    this.sinceWall = s[35] ?? 9;
    // a ramp flight's line is the race's own (FLIGHT_LINE + its place in flights)
    const gi = this.glideGateIndex;
    this.glideGate = gi >= FLIGHT_LINE ? this.flights[gi - FLIGHT_LINE] ?? null : gi >= 0 ? this.track.gates[gi] : null;
    // how far along its line (glideStep keeps this; the HUD and camera read it before the next step)
    const g = this.glideGate;
    if (g) this.glideT = clamp(((this.x - g.start[0]) * (g.target[0] - g.start[0]) + (this.z - g.start[2]) * (g.target[2] - g.start[2])) / (g.span * g.span), 0, 1.3);
    this.lastHeave = this.y;
    this.heaveStale = true;
    this.lamp = false;
    for (const w of this.wheels) w.hint = this.index;
  }
}
