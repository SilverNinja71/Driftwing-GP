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

export interface VehicleAssists {
  tcs: boolean; // traction control
  stability: boolean; // countersteer help and spin protection
  steerSensitivity: number; // 0.5..1.5
  /** how fast keyboard steering winds on and off (×, default 1); analogue steering ignores it */
  steerRate?: number;
  /** steering sensitivity while a stick steers (0.5..1.5; default steerSensitivity) */
  padSteerSensitivity?: number;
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

const SURFACE_GRIP: Record<GroundHit['surface'], number> = { asphalt: 1, ramp: 1, gravel: 0.74, grass: 0.62, water: 0.3 };
const SURFACE_DRAG: Record<GroundHit['surface'], number> = { asphalt: 0, ramp: 0, gravel: 0.9, grass: 1.6, water: 6 };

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
  /** seconds since this car's last flight ended (landed or rescued); Infinity before the first */
  sinceFlight = Infinity;
  /** the race's own flight lines (ramp flights): glideGateIndex FLIGHT_LINE + i is flights[i] */
  flights: WingGate[] = [];
  /** the route's rings, picked up in flight */
  rings: RingPoint[] = [];
  /** 0..1: how far into a dive (brake held in the air) */
  dive = 0;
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
  private driftCalm = 0;
  dbg = { aF: 0, aR: 0, FyF: 0, FyR: 0, Nf: 0, Nr: 0, FxR: 0, sR: 1 };
  events: VehicleEvents = { impact: 0, scrape: 0, landed: 0, glideStart: 0, glideEnd: 0, perfect: false, air: 0, dist: 0, ring: 0, splash: false, backfire: false, shift: 0 };
  assists: VehicleAssists = { tcs: true, stability: true, steerSensitivity: 1 };
  private hit: GroundHit = { y: 0, nx: 0, ny: 1, nz: 0, surface: 'asphalt', onRoad: true, index: 0, lat: 0 };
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
    this.boost = 0;
    this.dive = 0;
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
    // countersteer assist: point the front wheels along the slide
    if (this.assists.stability && this.drifting && !this.airborne) {
      const counter = clamp(this.slip * 0.85, -p.steerLock, p.steerLock);
      target = clamp(target + counter * (input.analogSteer ? 0.55 : 0.8), -p.steerLock, p.steerLock);
    }
    const rate = (input.analogSteer ? 7 : Math.abs(target) < Math.abs(this.steer) || Math.sign(target) !== Math.sign(this.steer) ? 5.2 : 2.6) * this.steerRate * (input.analogSteer ? 1 : this.assists.steerRate ?? 1) * lerp(1.4, 0.75, speedFactor);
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
      // back on the road the wings fold away (nothing else ever closes them)
      this.wingDeploy = Math.max(0, this.wingDeploy - DT * 2);
    }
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
    // boost (the bar, or a landing's burst on the throttle or the boost key): the flames push the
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
    const wetGrip = lerp(1, 0.72, this.wetness);
    const mu = this.grip * surfaceGrip * (this.surface === 'gravel' || this.surface === 'grass' ? 1 : wetGrip);
    // drive split
    let driveF = 0, driveR = drive;
    if (p.drive === 'AWD') { driveF = drive * 0.4; driveR = drive * 0.6; }
    else if (p.drive === 'FWD') { driveF = drive; driveR = 0; }
    // traction control: cap drive to what the tyre can carry
    if (this.assists.tcs && !this.drifting) {
      driveR = clamp(driveR, -mu * Nr * 0.95, mu * Nr * 0.95);
      driveF = clamp(driveF, -mu * Nf * 0.95, mu * Nf * 0.95);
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
    // rear grip: handbrake, power oversteer, and sliding rubber while drifting
    let rearMu = mu;
    if (input.handbrake) rearMu *= 0.45;
    if (this.driftMode) rearMu *= 0.84;
    const powerOver = p.drive !== 'FWD' ? p.driftiness * this.diff * input.throttle * clamp(Math.abs(this.steerInput) + Math.abs(this.slip) * 2, 0, 1) : 0;
    rearMu *= 1 - 0.18 * powerOver;
    let FyF = -mu * Nf * tyreCurve(alphaF, 0.1, 0.08);
    let FyR = -rearMu * Nr * tyreCurve(alphaR, 0.095, this.driftMode ? 0.22 : 0.05);
    let FxF = driveF + brakeFront;
    let FxR = driveR + brakeRear;
    // friction circles
    const circle = (fx: number, fy: number, lim: number) => {
      const mag = Math.hypot(fx, fy);
      return mag > lim && mag > 0 ? lim / mag : 1;
    };
    const sF = circle(FxF, FyF, mu * Nf * 1.05);
    FxF *= sF; FyF *= sF;
    const sR = circle(FxR, FyR, rearMu * Nr * 1.05);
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

    // ---------- drift mode: steering sets the angle, throttle holds the speed ----------
    const prevSlip = this.slip;
    this.slip = speed > 3 ? Math.atan2(w, Math.abs(u)) : 0;
    const slipRate = (this.slip - prevSlip) / DT;
    const slipAbs = Math.abs(this.slip);
    if (!this.driftMode) {
      if (this.driftEnabled && !this.airborne && speed > 12 && slipAbs > 0.17 && (input.handbrake || input.throttle > 0.4)) {
        this.driftMode = true;
        this.driftDir = Math.sign(this.slip) || 1;
        this.driftCalm = 0;
      }
    } else {
      const calm = slipAbs < 0.1 || Math.sign(this.slip) !== this.driftDir;
      this.driftCalm = calm ? this.driftCalm + DT : 0;
      if (this.driftCalm > 0.22 || speed < 9 || (this.airborne && this.airTime > 0.6)) this.driftMode = false;
    }
    this.drifting = this.driftMode && !this.airborne;
    this.driftAngle = this.drifting ? slipAbs : 0;
    if (!this.airborne && speed > 6) {
      const I = this.yawInertia * contactFrac;
      if (this.drifting) {
        const dir = this.driftDir;
        const into = clamp(-input.steer * dir, -1, 1); // +1 = steering into the corner
        const target = dir * clamp(0.36 + 0.21 * into + 0.05 * input.throttle - 0.14 * input.brake, 0.06, 0.64);
        const k = this.assists.stability ? 1 : 0.6;
        torque += (-(target - this.slip) * 16 + slipRate * 2.2) * I * k;
        if (input.throttle > 0.2) {
          // hold speed through the slide: push along the direction of travel
          const keep = m * 5.5 * Math.min(slipAbs, 0.7) * input.throttle * (0.6 + 0.4 * p.driftiness) * contactFrac;
          Fx += keep * (u / speed);
          Fy += keep * (w / speed);
        }
      } else if (slipAbs > 0.1) {
        // grip driving: quietly catch slides (always on for the AI)
        const k = this.assists.stability || !this.driftEnabled ? 1 : 0.35;
        torque += (this.slip - Math.sign(this.slip) * 0.1) * 14 * I * k + slipRate * 1.5 * I * k;
      }
      if (!input.handbrake && !this.drifting && Math.abs(input.steer) < 0.15) {
        this.yawRate *= 1 - DT * 1.6 * contactFrac; // straighten up when the player lets go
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
      // in the air: keep momentum, a little steering, slowly level the yaw
      this.yawRate *= 1 - DT * 0.8;
      this.yawRate += input.steer * DT * 0.6;
      const dragA = (p.drag * speed * speed) / m;
      u -= Math.sign(u) * dragA * DT;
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
    const tgtPitch = this.airborne ? clamp(Math.atan2(this.vy, Math.max(8, speed)) * 0.6, -0.35, 0.35) : this.groundPitch + this.ax * 0.0045;
    const tgtRoll = this.airborne ? 0 : this.groundRoll - this.ay * 0.0055;
    this.pitch += (tgtPitch - this.pitch) * Math.min(1, DT * (this.airborne ? 2.5 : 9));
    this.roll += (tgtRoll - this.roll) * Math.min(1, DT * (this.airborne ? 2 : 9));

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
    if (water >= 2 && this.y < 0.6) ev.splash = true;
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
    this.dive = 0;
    this.diveCap = Infinity;
    this.flightV0 = Math.hypot(this.vx, this.vz);
    this.flightY0 = this.y;
    this.flightVy0 = this.vy;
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

  /** One step of a flight: a wing gate's glide or a ramp flight, each following its line. Steering
   *  leans off the line within a corridor, braking dives, rings add speed, and the landing pays a
   *  burst of boost. Returns the vertical force (per unit mass). */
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
    // diving: brake held, eased in and out (gates from t 0.35, ramps from t 0.25)
    const want = input.brake >= FLIGHT.diveBrake && t >= (ramp ? FLIGHT.rampDiveFrom : FLIGHT.gateDiveFrom);
    this.dive = clamp(this.dive + (want ? DT / FLIGHT.diveIn : -DT / FLIGHT.diveOut), 0, 1);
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
    // horizontal: steer back towards the line; the player leans off it, but never past an edge
    let steer = input.steer;
    if ((off >= lim && steer > 0) || (off <= -lim && steer < 0)) steer = 0;
    const desired = g.bearing + clamp(lateral * FLIGHT.correct, -FLIGHT.correctMax, FLIGHT.correctMax) - steer * FLIGHT.steer * this.wingSteer;
    const err = wrapAngle(desired - this.heading);
    this.yawRate = clamp(-err * 2.2, -0.9, 0.9);
    // speed: a dive adds some, up to the lift-off speed + 8 and never past max(75, lift-off speed);
    // a gate glide flies at 30 to 75 m/s, a ramp flight keeps its own
    let sp = Math.hypot(this.vx, this.vz);
    const top = Math.max(75, this.flightV0);
    if (this.dive > 0) sp = Math.max(sp, Math.min(sp + FLIGHT.diveAccel * this.dive * DT, this.flightV0 + FLIGHT.diveExtra, top));
    const vh = ramp ? sp : clamp(sp, 30, 75);
    // velocity follows the heading (the wing carves the air)
    const cur = Math.atan2(this.vx, this.vz);
    const turned = cur + clamp(wrapAngle(this.heading - cur), -2 * DT, 2 * DT);
    this.vx = Math.sin(turned) * vh;
    this.vz = Math.cos(turned) * vh;
    // at the corridor's edge the car slides along it, keeping its speed (and never moves past the
    // edge within this step either)
    const sg = Math.sign(off) || 1;
    const over = Math.abs(off) - lim;
    if (over > 0) {
      this.x -= sx * sg * over;
      this.z -= sz * sg * over;
    }
    const out = (this.vx * sx + this.vz * sz) * sg, room = Math.max(0, -over) / DT;
    if (out > room) {
      this.vx -= sx * sg * (out - room);
      this.vz -= sz * sg * (out - room);
      const k = vh / (Math.hypot(this.vx, this.vz) || 1);
      this.vx *= k;
      this.vz *= k;
    }
    // vertical: every flight follows its line's height and slope (a gate's too: the old lift law
    // couldn't bring a fast glide down by the landing). The line ends 0.2-0.3 m above the road, so
    // over its last 15 % it eases 0.45 m lower and the wheels come down onto the road.
    const dt2 = 0.002;
    const pull = (tt: number) => 0.45 * clamp((tt - 0.85) / 0.15, 0, 1);
    let yDes = this.lineY(g, t, ux, uz) - pull(t);
    let vyDes = ((this.lineY(g, t + dt2, ux, uz) - pull(t + dt2) - yDes) / (dt2 * span)) * vh;
    // where the road under the car lies lower than the road at the line's end (it falls away past
    // the landing), the line follows it down: from 0.85 of a ramp flight (always over its road),
    // and past the end of a gate's line (lines end 0.3 and 0.2 m above their road)
    const endRoad = g.target[1] - (ramp ? 0.3 : 0.2);
    yDes -= Math.max(0, endRoad - groundY) * (ramp ? clamp((t - 0.85) / 0.15, 0, 1) : clamp((t - 1) / 0.05, 0, 1));
    // the lift-off's own arc, blended into the line: a ramp flight takes 0.25 s; a gate glide floats
    // on its opening wing (0.3 G) and joins the line from 0.1 s to 0.7 s, as the old lift law did
    const tau = this.glideTime;
    const fall = ramp ? G : 0.3 * G;
    const b = ramp ? smoothstep(0, 0.25, tau) : smoothstep(0.1, 0.7, tau);
    const yB = this.flightY0 + this.flightVy0 * tau - 0.5 * fall * tau * tau, vyB = this.flightVy0 - fall * tau;
    if (ramp) {
      // never more than 12 m above the road, and once diving, never climbing back
      if (yDes > groundY + FLIGHT.maxHeight) { yDes = groundY + FLIGHT.maxHeight; vyDes = Math.min(vyDes, 0); }
      if (this.dive > 0) this.diveCap = Math.min(this.diveCap, this.y + 0.5);
      if (yDes > this.diveCap) { yDes = this.diveCap; vyDes = Math.min(vyDes, 0); }
    } else if (this.dive > 0) {
      // a speed dive: up to 6 m under the line, never within 3 m of the ground or water across the
      // corridor (looking ahead, so it climbs back before a cliff), and back on the line before the
      // landing. The ground right under the car is the last word.
      const room = gateRoom(tr, g, FLIGHT.gateDiveFloor);
      const drop = (tt: number) => Math.min(FLIGHT.gateDiveDepth * this.dive * (1 - smoothstep(0.8, 0.95, tt)), roomAt(room, tt));
      const d0 = drop(t), d1 = drop(t + dt2);
      vyDes -= ((d1 - d0) / (dt2 * span)) * vh;
      yDes -= Math.min(d0, Math.max(0, yDes - groundY - FLIGHT.gateDiveFloor));
    }
    let vy = lerp(vyB, vyDes, b) + clamp((lerp(yB, yDes, b) - this.y) * 12, -15, 15);
    // a gate dive over the road the gate lands on, in its last FLIGHT.gateLandRoad m, comes down
    // like a ramp dive and lands there (never anywhere else under the line: a gorge, water or the
    // loop the gate skips)
    this.diveLanding = !ramp && this.dive > 0 && t >= FLIGHT.landFromGate && this.overLandingRoad(g);
    const h = Math.max(0, this.y - groundY);
    // a fast flight's line comes down steeply, so near the road the sink eases off: every flight
    // touches down gently
    if (ramp) vy = Math.max(vy, -(FLIGHT.rampFlare[0] + FLIGHT.rampFlare[1] * h));
    if (this.dive > 0 && (ramp || this.diveLanding)) {
      // a real dive: sink fast while high, flaring to a gentle touchdown near the road
      const sink = clamp(FLIGHT.rampDiveFlare * h, FLIGHT.rampDiveVy[0], Math.max(FLIGHT.rampDiveVy[1], FLIGHT.rampDiveFast * vh, -vyDes));
      vy = lerp(vy, -sink, this.dive);
    }
    const lift = G + (vy - this.vy) / DT;
    // wing animation
    this.wingDeploy = Math.min(1, this.wingDeploy + DT * 4);
    // rings: the car's centre within r of a ring's centre, in its plane, within 2 m along it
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
      const v = Math.hypot(this.vx, this.vz), nv = Math.max(v, Math.min(v + BOOST.ringKick, ramp ? top : 75));
      this.vx *= nv / (v || 1);
      this.vz *= nv / (v || 1);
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
      this.glideGate = null;
      this.glideGateIndex = -1;
      this.dive = 0;
      this.diveLanding = false;
      this.sinceFlight = 0;
      return groundLift;
    }
    return lift;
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
    for (const o of offs) {
      const cx = this.x + sinH * o, cz = this.z + cosH * o;
      for (const wi of near) {
        const wl = t.walls[wi];
        if (wl.gate !== undefined && (t.kickRaise[wl.gate] > 0.5 && !this.holoSolid)) continue;
        // a car gliding a gate flies over that gate's own barrier (its corridor would pin it there)
        if (wl.gate !== undefined && this.glideGate && wl.gate === this.glideGateIndex) continue;
        if (wl.land !== undefined && this.glideGate) continue;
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
        // velocity of the contact point
        const vn = this.vx * wl.nx + this.vz * wl.nz;
        if (vn < 0) {
          const e = 0.08;
          // inelastic: remove the normal part, scrape the tangent part
          this.vx -= wl.nx * vn * (1 + e);
          this.vz -= wl.nz * vn * (1 + e);
          const tx = -wl.nz, tz = wl.nx;
          const vt = this.vx * tx + this.vz * tz;
          const loss = Math.min(Math.abs(vt), -vn * 0.35 + 0.6 * DT * 9.81 * 0.4);
          this.vx -= tx * Math.sign(vt) * loss;
          this.vz -= tz * Math.sign(vt) * loss;
          ev.impact = Math.max(ev.impact, -vn);
          ev.scrape = Math.max(ev.scrape, Math.abs(vt));
          // align the car with the wall instead of spinning it
          const wallHeading = Math.atan2(tx * Math.sign(vt || 1), tz * Math.sign(vt || 1));
          const diff = wrapAngle(wallHeading - this.heading);
          this.heading += clamp(diff, -1, 1) * Math.min(1, -vn * 0.04 + 0.02);
          this.yawRate *= 0.6;
          if (o !== 0) this.yawRate += Math.sign(o) * vn * 0.01;
        } else {
          ev.scrape = Math.max(ev.scrape, Math.abs(this.vx * -wl.nz + this.vz * wl.nx) * 0.3);
        }
      }
    }
  }

  clearEvents() {
    const e = this.events;
    e.impact = 0; e.scrape = 0; e.landed = 0; e.glideStart = 0; e.glideEnd = 0; e.perfect = false; e.air = 0; e.dist = 0; e.ring = 0; e.splash = false; e.backfire = false; e.shift = 0;
  }

  /** Compact snapshot for rewind. */
  snapshot(): number[] {
    return [this.x, this.y, this.z, this.heading, this.vx, this.vy, this.vz, this.yawRate, this.pitch, this.roll, this.steer, this.rpm, this.gear, this.index, this.boost, this.wingDeploy, this.glideGateIndex, this.glideTime, this.airTime,
      this.boosting ? 1 : 0, this.dive, this.diveCap, this.flightV0, this.flightY0, this.flightVy0, this.ringMask, this.ringCount, this.sinceFlight];
  }

  restore(s: number[]) {
    let boosting = 0;
    [this.x, this.y, this.z, this.heading, this.vx, this.vy, this.vz, this.yawRate, this.pitch, this.roll, this.steer, this.rpm, this.gear, this.index, this.boost, this.wingDeploy, this.glideGateIndex, this.glideTime, this.airTime,
      boosting, this.dive, this.diveCap, this.flightV0, this.flightY0, this.flightVy0, this.ringMask, this.ringCount, this.sinceFlight] = s;
    this.boosting = boosting > 0;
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
