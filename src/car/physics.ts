// Arcade-sim vehicle: a planar rigid body (bicycle model with load transfer and a
// friction circle) on a heave/pitch/roll suspension, plus drift assists, inelastic
// wall scrapes and the Driftwing glide. Pure TypeScript so Node tests can drive it.

import type { CarDef } from './carDefs';
import type { CarSetup } from '../core/save';
import type { DriveInput } from '../core/input';
import { GLIDE, glideShape, type GroundHit, type Track, type WingGate } from '../world/track';
import { clamp, lerp, smoothstep, wrapAngle } from '../core/math';

export const DT = 1 / 120;
const G = 9.81;
/** The heave damper never reads the ground as moving faster than this (m/s); normal racing stays well under it. */
export const GROUND_VEL_MAX = 30;
/** A bottom-out never gives the body more upward speed than this (m/s). */
export const BOTTOM_OUT_VY_MAX = 12;
/** Bank angle (rad) past which the Driftwing rolls over and automatically retracts (~60 deg). */
export const OVERBANK_RAD = (60 * Math.PI) / 180;
/** Maximum dive airspeed during glide (m/s, > 150 mph / 67.06 m/s). */
const DIVE_MAX_SPEED = 78;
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
}

export interface VehicleEvents {
  impact: number; // strongest wall/car impact this frame (m/s into the wall)
  scrape: number; // sliding speed along a wall
  landed: number; // vertical speed of the last landing (m/s), 0 if none this frame
  glideStart: number; // gate index + 1 when a glide starts
  glideEnd: 0 | 1 | 2 | 3; // 1 clean, 2 rough, 3 rescued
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
  boost = 0; // seconds of boost left
  boostPower = 0.35;
  /** drift-charged nitro tank (0..1) and active burn state (N / LB / touch) */
  nitro = 0;
  nitroActive = false;
  nitroPower = 0.58;
  // glide
  glideGate: WingGate | null = null;
  glideGateIndex = -1;
  glideTime = 0;
  glideT = 0;
  wingDeploy = 0; // 0..1 visual
  /** Aerodynamic pitch during glide (rad, negative = nose down dive, positive = climb). */
  flightPitch = 0;
  /** Accumulated bank roll angle during glide (rad, negative = left / A, positive = right / D). */
  flightRoll = 0;
  private glideAltOffset = 0;
  private glideSpeed = 0;
  private overbanked = false;
  private recoverTimer = 0;
  lastGroundSurface: GroundHit['surface'] = 'asphalt';
  canGlide: (gate: number) => boolean = () => false;
  holoSolid = false; // AI cars: holographic barriers are always solid
  frozen = false;
  driftEnabled = true; // false for AI cars
  driftMode = false;
  driftDir = 1;
  private driftBlend = 0;
  private driftCalm = 0;
  dbg = { aF: 0, aR: 0, FyF: 0, FyR: 0, Nf: 0, Nr: 0, FxR: 0, sR: 1 };
  events: VehicleEvents = { impact: 0, scrape: 0, landed: 0, glideStart: 0, glideEnd: 0, splash: false, backfire: false, shift: 0 };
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
    this.boost = 0;
    this.nitroActive = false;
    this.driftMode = false;
    this.driftBlend = 0;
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
    if (this.glideGate || Math.abs(this.lat) > t.halfW[this.index] + t.shoulder + 8) {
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
      lift = this.glideStep(input, lift);
      u = this.vx * Math.sin(this.heading) + this.vz * Math.cos(this.heading);
      w = -this.vx * Math.cos(this.heading) + this.vz * Math.sin(this.heading);
    } else {
      // back on the road or after roll-over the wings fold away
      this.wingDeploy = Math.max(0, this.wingDeploy - DT * (this.overbanked || this.recoverTimer > 0 ? 4 : 2));
    }
    if (this.recoverTimer > 0) this.recoverTimer = Math.max(0, this.recoverTimer - DT);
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
    else if ((input.throttle > 0 || this.nitroActive) && contactFrac > 0) {
      const thr = this.nitroActive ? Math.max(input.throttle, 1) : input.throttle;
      const torqueE = this.peakTorque * this.torqueShape(rpmFrac) * (rpmFrac > 1.005 ? 0.1 : 1);
      drive = (torqueE * Math.abs(ratio) * 0.92) / wheelR * thr;
      // power limit at low speed so first gear is not silly
      drive = Math.min(drive, (this.power * 1.25) / Math.max(4, Math.abs(u)));
      if (this.nitroActive) drive += (this.power * this.nitroPower) / Math.max(8, Math.abs(u));
      else if (this.boost > 0) drive += (this.power * this.boostPower) / Math.max(10, Math.abs(u));
      if (reversing) drive = -Math.min(drive, 4500);
    }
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
    Fx = FxF * cs - FyF * sn + FxR + roll;
    Fy = FyF * cs + FxF * sn + FyR;
    torque = this.a * (FyF * cs + FxF * sn) - this.b * FyR;
    // direct nitro thrust: bypasses TCS / tyre saturation so pressing N always surges forward cleanly
    if (this.nitroActive && contactFrac > 0 && !reversing) {
      const taper = 1 / (1 + Math.max(0, speed - 55) * 0.012);
      Fx += m * 8.5 * contactFrac * taper;
    }
    // aero drag (slightly cut while nitro is firing so top speed genuinely surges)
    const drag = p.drag * (this.nitroActive ? 0.82 : 1) * speed * speed;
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
      const calm = slipAbs < 0.085 || Math.sign(this.slip) !== this.driftDir;
      this.driftCalm = calm ? this.driftCalm + DT : 0;
      if (this.driftCalm > 0.24 || speed < 8 || (this.airborne && this.airTime > 0.6)) this.driftMode = false;
    }
    this.drifting = this.driftMode && !this.airborne;
    this.driftBlend = clamp(this.driftBlend + (this.drifting ? 10 : -8) * DT, 0, 1);
    this.driftAngle = this.drifting ? slipAbs : 0;
    if (!this.airborne && speed > 6) {
      const I = this.yawInertia * contactFrac;
      if (this.driftBlend > 0.01) {
        const dir = this.driftDir;
        const into = clamp(-input.steer * dir, -1, 1); // +1 = steering into the corner
        const target = dir * clamp(0.36 + 0.23 * into + 0.06 * input.throttle - 0.14 * input.brake, 0.06, 0.64);
        const k = (this.assists.stability ? 1 : 0.6) * this.driftBlend;
        torque += (-(target - this.slip) * 12.5 + slipRate * 2.5) * I * k;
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
    this.glideGate = g;
    this.glideGateIndex = gateIndex;
    this.glideTime = 0;
    this.glideT = 0;
    this.flightPitch = 0;
    this.flightRoll = 0;
    this.glideAltOffset = 0;
    this.overbanked = false;
    this.recoverTimer = 0;
    this.events.glideStart = gateIndex + 1;
    // keep the direction of travel (a drifting car keeps its slide into the air)
    const sp = Math.max(this.speed, GLIDE.minSpeed + 4);
    const travel = this.speed > 1 ? Math.atan2(this.vx, this.vz) : this.heading;
    this.vx = Math.sin(travel) * sp;
    this.vz = Math.cos(travel) * sp;
    this.glideSpeed = Math.max(30, sp);
    this.vy = Math.max(this.vy, 3.5);
  }

  private glideStep(input: DriveInput, groundLift: number) {
    const g = this.glideGate!;
    const ev = this.events;
    this.glideTime += DT;
    const dx = g.target[0] - g.start[0], dz = g.target[2] - g.start[2];
    const span = g.span;
    const ux = dx / span, uz = dz / span;
    const px = this.x - g.start[0], pz = this.z - g.start[2];
    const t = clamp((px * ux + pz * uz) / span, 0, 1.3);
    this.glideT = t;
    const lateral = -(px * uz - pz * ux); // positive = right of the line

    // Flight inputs: W (throttle) = pitch nose down dive, S (brake) = pitch up climb, A/D (steer) = bank/turn
    const diveIn = clamp(input.throttle - input.brake, 0, 1);
    const climbIn = clamp(input.brake - input.throttle, 0, 1);
    const steerIn = clamp(input.steer, -1, 1);
    const activeSteer = Math.abs(steerIn) > 0.05;

    // Bank/roll accumulation; over-banking past ~60 deg triggers auto wing retract & clean recovery
    if (activeSteer) {
      this.flightRoll += (1.5 * steerIn - 0.55 * this.flightRoll) * DT;
    } else {
      this.flightRoll *= Math.max(0, 1 - 3.2 * DT);
      if (Math.abs(this.flightRoll) < 1e-4) this.flightRoll = 0;
    }
    if (Math.abs(this.flightRoll) > OVERBANK_RAD) {
      this.roll = this.flightRoll;
      this.overbanked = true;
      this.recoverTimer = 1.5;
      this.glideGate = null;
      this.glideGateIndex = -1;
      this.glideTime = 0;
      this.glideT = 0;
      this.flightPitch = 0;
      this.glideAltOffset = 0;
      this.glideSpeed = 0;
      ev.glideEnd = 2;
      this.yawRate *= 0.35;
      this.wingDeploy = Math.max(0, this.wingDeploy - DT * 4);
      return groundLift;
    }

    // Airspeed & pitch: neutral preserves cruise; W dives for >=150 mph slingshot; S climbs with stall bleed
    const spNow = Math.hypot(this.vx, this.vz);
    if (this.glideSpeed <= 0) this.glideSpeed = Math.max(30, spNow);
    let vh = this.glideSpeed;
    const neutral = diveIn === 0 && climbIn === 0 && Math.abs(this.flightPitch) < 1e-4 && Math.abs(this.glideAltOffset) < 1e-4;
    const climbAuth = smoothstep(20, 28, vh);
    const stall = smoothstep(22, STALL_MIN_SPEED, vh);

    let tgtPitch = 0;
    if (diveIn > 0) tgtPitch = -0.42 * diveIn;
    else if (climbIn > 0) tgtPitch = lerp(0.36 * climbIn * climbAuth, -0.2, stall);
    this.flightPitch += clamp(tgtPitch - this.flightPitch, -2.4 * DT, 2.4 * DT);
    if (diveIn === 0 && climbIn === 0 && Math.abs(this.flightPitch) < 1e-4) this.flightPitch = 0;

    if (diveIn > 0) {
      const diveFactor = clamp(-this.flightPitch / 0.42, 0, 1);
      const diveBoost = 13.5 * diveFactor * diveIn + Math.max(0, -this.vy) * 0.45;
      vh = Math.min(DIVE_MAX_SPEED, vh + diveBoost * DT);
    } else if (climbIn > 0 || this.flightPitch > 0.02) {
      const climbFrac = Math.max(climbIn, clamp(this.flightPitch / 0.36, 0, 1));
      const bleed = 9.0 * climbFrac + Math.max(0, this.vy) * 0.35;
      vh = Math.max(STALL_MIN_SPEED, vh - bleed * DT);
    } else if (vh > 70) {
      vh = Math.max(70, vh - 2.5 * DT);
    } else {
      vh = clamp(Math.max(30, spNow), 30, 70);
    }
    this.glideSpeed = vh;

    // Horizontal: bank/turn when steering, otherwise track the glide line like the original glide
    const launchRamp = smoothstep(0.08, 0.3, this.glideTime);
    const steerBlend = smoothstep(0.04, 0.22, Math.max(Math.abs(steerIn), Math.abs(this.flightRoll))) * launchRamp;
    const desired = g.bearing + clamp(lateral * 0.06, -0.35, 0.35) - steerIn * 0.12;
    const err = wrapAngle(desired - this.heading);
    const guideYaw = clamp(-err * 2.2, -0.9, 0.9);
    const bankYaw = clamp(Math.sin(this.flightRoll) * 1.1 + steerIn * 0.28, -1.2, 1.2);
    this.yawRate = lerp(guideYaw, bankYaw, steerBlend);
    // velocity follows the heading (the wing carves the air)
    const cur = Math.atan2(this.vx, this.vz);
    const turned = cur + clamp(wrapAngle(this.heading - cur), -2 * DT, 2 * DT);
    this.vx = Math.sin(turned) * vh;
    this.vz = Math.cos(turned) * vh;

    // Vertical: track the glide profile (modified by dive/climb offset + terrain safety & landing descent)
    const tc = Math.min(t, 1);
    const yLine = lerp(g.start[1], g.target[1], tc);
    const yNeutral = yLine + g.apex * glideShape(tc);
    const dt2 = 0.002;
    const slope = ((lerp(g.start[1], g.target[1], Math.min(1, tc + dt2)) + g.apex * glideShape(tc + dt2)) - yNeutral) / (dt2 * span);

    const diveReady = smoothstep(0.10, 0.25, t) * smoothstep(0.18, 0.45, this.glideTime);
    if (diveIn > 0) {
      this.glideAltOffset = Math.max(-22, this.glideAltOffset - 18 * diveIn * diveReady * DT);
    } else if (climbIn > 0) {
      if (climbAuth > 0.05) this.glideAltOffset = Math.min(16, this.glideAltOffset + 9.5 * climbIn * climbAuth * DT);
      if (stall > 0) this.glideAltOffset = Math.max(0, this.glideAltOffset - 6.5 * stall * DT);
    } else {
      this.glideAltOffset *= Math.max(0, 1 - 2.5 * DT);
      if (Math.abs(this.glideAltOffset) < 1e-4) this.glideAltOffset = 0;
    }

    let yTarget = yNeutral + this.glideAltOffset;
    if (diveIn > 0) {
      // Dive drops below the high arc while clearing terrain/water, then descends cleanly onto the asphalt landing zone
      const ahead = this.track.ground(this.x + Math.sin(this.heading) * 20, this.z + Math.cos(this.heading) * 20, this.index, this.aheadHit);
      const landSink = smoothstep(0.84, 0.94, t);
      const groundTarget = this.hit.y - 0.25;
      const safeFloor = Math.max(
        Math.max(this.hit.y, ahead.y) + 2.85 * (1 - landSink) - 0.25 * landSink,
        lerp(g.target[1] + 2.85, groundTarget, landSink),
      );
      const diveCap = lerp(yNeutral, groundTarget, landSink);
      yTarget = clamp(yTarget, safeFloor, Math.max(safeFloor, diveCap));
    } else if (climbIn > 0 && stall > 0.2 && t > 0.45) {
      // Stalled climb descends smoothly toward the landing road rather than oscillating or hovering
      const sinkT = smoothstep(0.45, 0.92, t);
      yTarget = Math.min(yTarget, lerp(yNeutral, g.target[1] - 0.15, sinkT));
    }

    const headRoom = smoothstep(0, 3.0, this.y - yTarget);
    const vyDiveBias = diveIn > 0 ? -5.5 * diveIn * diveReady * headRoom * (1 - smoothstep(0.76, 0.94, t)) : 0;
    const vyClimbBias = climbIn > 0 ? climbIn * climbAuth * 6.5 - stall * 4.5 : 0;
    const baseVy = diveIn > 0 && t > 0.86
      ? lerp(slope * vh, this.track.grade[this.index] * vh - 2.5, smoothstep(0.86, 0.95, t))
      : slope * vh;
    const vyDes = clamp(baseVy + vyDiveBias + vyClimbBias, diveIn > 0 ? -7.0 : -12, 12);

    const ramp = smoothstep(0.1, 0.7, this.glideTime);
    let lift = G + (14 * (yTarget - this.y) + 5 * (vyDes - this.vy)) * ramp;
    const liftMin = diveIn > 0 && this.y > yTarget + 1.0 ? -G * 0.2 : neutral ? G * 0.25 : G * 0.15;
    const liftMax = G * lerp(2.4, 0.65, stall);
    lift = clamp(lift, liftMin, Math.max(liftMin, liftMax));
    if (this.glideTime < 0.6 && stall < 0.2) lift = Math.max(lift, G * 0.7);
    // Gentle landing flare near the landing strip so dive landings stay clean (vy > -9)
    if (diveIn > 0 && this.vy < -6.2 && (t > 0.62 || this.y < yTarget + 2.0)) {
      lift = Math.max(lift, G + 8 * (-5.5 - this.vy));
    }
    // wing animation
    this.wingDeploy = Math.min(1, this.wingDeploy + DT * 4);
    // land when the wheels touch after the middle of the line
    const landed = !this.airborne && t > 0.6 && this.glideTime > 0.6;
    const late = this.glideTime > span / 30 * 1.6 + 1.5 || t > 1.25;
    if (landed || late) {
      const road = this.track.ground(this.x, this.z, g.land, this.hit);
      const roadHeading = this.track.pointAt(road.index).heading;
      const align = Math.abs(wrapAngle(roadHeading - this.heading));
      const onAsphalt = road.onRoad && Math.abs(road.lat) < this.track.halfW[road.index];
      if (late && !landed) {
        this.rescueTo(g.land);
        ev.glideEnd = 3;
      } else if (onAsphalt && align < 0.35 && this.vy > -9) {
        ev.glideEnd = 1;
        this.boost = 1.6;
        this.vy = Math.max(this.vy, -2);
      } else ev.glideEnd = 2;
      if (ev.glideEnd !== 3) {
        this.index = road.index;
        this.lat = road.lat;
        for (const w of this.wheels) w.hint = road.index;
      }
      this.glideGate = null;
      this.glideGateIndex = -1;
      this.flightPitch = 0;
      this.flightRoll = 0;
      this.glideAltOffset = 0;
      this.glideSpeed = 0;
      return groundLift;
    }
    return lift;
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
        // velocity of the contact point
        const vn = this.vx * wl.nx + this.vz * wl.nz;
        if (vn < 0) {
          const e = this.recoverTimer > 0 ? 0 : 0.08;
          // inelastic: remove the normal part, scrape the tangent part
          this.vx -= wl.nx * vn * (1 + e);
          this.vz -= wl.nz * vn * (1 + e);
          const tx = -wl.nz, tz = wl.nx;
          const vt = this.vx * tx + this.vz * tz;
          // light barrier grazes slide smoothly instead of scrubbing speed unfairly
          const scrub = -vn < 6 ? 0.24 : 0.35;
          const loss = Math.min(Math.abs(vt), -vn * scrub + 0.6 * DT * 9.81 * 0.4);
          this.vx -= tx * Math.sign(vt) * loss;
          this.vz -= tz * Math.sign(vt) * loss;
          ev.impact = Math.max(ev.impact, -vn);
          ev.scrape = Math.max(ev.scrape, Math.abs(vt));
          // align the car with the wall instead of spinning it
          const wallHeading = Math.atan2(tx * Math.sign(vt || 1), tz * Math.sign(vt || 1));
          const diff = wrapAngle(wallHeading - this.heading);
          this.heading += clamp(diff, -1, 1) * Math.min(1, -vn * 0.04 + 0.02);
          this.yawRate *= this.recoverTimer > 0 ? 0.35 : 0.6;
          if (o !== 0 && this.recoverTimer <= 0) this.yawRate += Math.sign(o) * vn * 0.01;
        } else {
          ev.scrape = Math.max(ev.scrape, Math.abs(this.vx * -wl.nz + this.vz * wl.nx) * 0.3);
        }
      }
    }
  }

  clearEvents() {
    const e = this.events;
    e.impact = 0; e.scrape = 0; e.landed = 0; e.glideStart = 0; e.glideEnd = 0; e.splash = false; e.backfire = false; e.shift = 0;
  }

  /** Compact snapshot for rewind. */
  snapshot(): number[] {
    return [
      this.x, this.y, this.z, this.heading, this.vx, this.vy, this.vz, this.yawRate,
      this.pitch, this.roll, this.steer, this.rpm, this.gear, this.index, this.boost,
      this.wingDeploy, this.glideGateIndex, this.glideTime, this.airTime, this.nitro,
      this.driftBlend, this.flightPitch, this.flightRoll, this.glideAltOffset,
      this.glideSpeed, this.overbanked ? 1 : 0, this.recoverTimer,
    ];
  }

  restore(s: number[]) {
    [this.x, this.y, this.z, this.heading, this.vx, this.vy, this.vz, this.yawRate, this.pitch, this.roll, this.steer, this.rpm, this.gear, this.index, this.boost, this.wingDeploy, this.glideGateIndex, this.glideTime, this.airTime] = s;
    this.nitro = s[19] ?? 0;
    this.driftBlend = s[20] ?? 0;
    this.flightPitch = s[21] ?? 0;
    this.flightRoll = s[22] ?? 0;
    this.glideAltOffset = s[23] ?? 0;
    this.glideSpeed = s[24] ?? 0;
    this.overbanked = (s[25] ?? 0) > 0.5;
    this.recoverTimer = s[26] ?? 0;
    this.nitroActive = false;
    this.glideGate = this.glideGateIndex >= 0 ? this.track.gates[this.glideGateIndex] : null;
    this.lastHeave = this.y;
    this.heaveStale = true;
    this.lamp = false;
    for (const w of this.wheels) w.hint = this.index;
  }
}
