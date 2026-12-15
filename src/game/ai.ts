// AI rivals: Stanley-style steering on the racing line, a speed target from the
// track's speed profile, driving styles, overtaking offsets and subtle rubber-banding.
// The same driver also powers the scripted test pilot.

import type { DriveInput } from '../core/input';
import { DIVE_MAX_SPEED, type Vehicle } from '../car/physics';
import type { Track, WingGate } from '../world/track';
import { clamp, lerp, smoothstep, wrapAngle } from '../core/math';
import { fairTraffic, type TrafficAdvice } from './fairPlay';
import { FLIGHT_LINE, roll } from './boost';
import { RAMP, kickersOf, routePlacements } from '../world/placements';

/** Where along a flight's line a rival starts its dive: a gate glide's (only as fast as its landing
 *  can take, landingCap), and a ramp flight's (only before a slow stretch). */
const GATE_DIVE_FROM = 0.35;
const RAMP_DIVE_FROM = 0.25;
/** How hard a driver brakes once down (m/s²): the track's speed profile brakes at this too. */
const LAND_BRAKE = 9.5;

const landCaps = new WeakMap<Track, Map<number, number>>();
/**
 * The fastest a gate glide may land at sample `land` and still brake (at LAND_BRAKE) to keep its
 * wheels down over every crest within a dive's braking reach. A crest whose road curves over by k
 * (1/m) throws a car faster than sqrt(9.81 / k) into a plain hop (RAMP.crestSpeed's rule), and in
 * the air the car can neither steer nor brake while the road bends away under it. A listed crest
 * launches a ramp flight instead, which flies itself down the road, so it doesn't count. Infinity:
 * no crest limits the landing. Kept per track and landing.
 */
export function landingCap(t: Track, land: number): number {
  let caps = landCaps.get(t);
  if (!caps) landCaps.set(t, (caps = new Map()));
  let cap = caps.get(land);
  if (cap !== undefined) return cap;
  cap = Infinity;
  const listed = routePlacements(t.def).ramps.filter((r) => r.kind === 'crest');
  const reach = Math.ceil((DIVE_MAX_SPEED * DIVE_MAX_SPEED) / (2 * LAND_BRAKE) / t.ds);
  for (let j = 0; j <= reach; j++) {
    const k = t.raceIdx(land + j);
    // the grade's fall over 4 samples: the road's curvature over the top
    const over = (t.grade[t.raceIdx(k - 2)] - t.grade[t.raceIdx(k + 2)]) / (4 * t.ds);
    if (over <= 1e-4) continue;
    const s = t.sAt(k);
    if (listed.some((r) => s >= r.s - RAMP.crestBefore && s <= r.s + RAMP.crestAfter)) continue;
    cap = Math.min(cap, Math.sqrt(9.81 / over + 2 * LAND_BRAKE * j * t.ds));
  }
  caps.set(land, cap);
  return cap;
}

export interface AIStyle {
  id: string;
  name: string;
  skill: number; // 0..1, fraction of the ideal corner speed used
  aggression: number; // 0..1: how eagerly it overtakes and how late it brakes
  line: number; // 0..1: how closely it follows the racing line
  consistency: number; // 0..1: lower means it wanders and misjudges corners
  drift: number; // 0..1: how keenly it flicks the car sideways into tight corners
}

/** Seconds an AI driver waits after a boost before it starts another (so the flames don't
 *  flicker). */
const AI_BOOST_REST = 0.6;
/** Metres of road ahead an AI driver needs clear of braking before it boosts. */
const AI_BOOST_CLEAR = 80;
/** The least drift keenness of a rival that boosts. Drifting is the only way to fill the bar,
 *  and on the F1 handling a car slides only when flicked into a corner: at 0.5 most rivals made no
 *  flick in a whole race on Thousand Lanterns. At 0.85 they flick into corners up to about 63 m
 *  round, as the keenest drifters do. (The test pilot keeps its own drift: AIDriver.driftFloor.) */
export const BOOST_DRIFT = 0.85;

/** The test pilot that drives the player's car in automated runs. */
export const PILOT: AIStyle = { id: 'pilot', name: 'Pilot', skill: 1, aggression: 0.6, line: 1, consistency: 1, drift: 0.6 };

export class AIDriver {
  car: Vehicle;
  track: Track;
  style: AIStyle;
  laneOffset = 0;
  private laneTarget = 0;
  private stuck = 0;
  private wobble = Math.random() * 100;
  /** extra speed multiplier set by the race (rubber band, difficulty, weather) */
  pace = 1;
  /** finished, on a cool-down lap: gives way to a car alongside instead of rubbing against it */
  cooling = false;
  respawnRequest = false;
  /** test pilot only: drive through open wing gates */
  useGates = false;
  /** test pilot only: set by the race when it may take a wing gate (gates are free: always) */
  wingReady = false;
  /** rivals: the gate the race has cleared this driver to glide from, or -1 */
  gateTarget = -1;
  /** set by the race each step from the rival's tune: a ceiling on the target speed (m/s) */
  speedCap = Infinity;
  /** set by the race: pull over to the road's right (+1) or left (-1) edge; 0 = race on */
  pullOver = 0;
  /** set by the race: leave the player room (fairTraffic in src/game/fairPlay.ts) */
  fair = false;
  /** set by the race: the player's car (for fair play) */
  player: Vehicle | null = null;
  /** set by the race each step: how keenly this driver spends its boost (0 never; the rival's
   *  tune, or 1 for the test pilot) and how full its bar is */
  boostWill = 0;
  boostBar = 0;
  /** the least drift keenness while it boosts: BOOST_DRIFT for a rival. The race sets 0 for the
   *  test pilot, whose drift is its own (a city's checks and the demo drive it at theirs) */
  driftFloor = BOOST_DRIFT;
  /** test pilot only, set by the race: boost with cars close in front too (at the green light,
   *  as the first race's hint tells a player to) */
  boostInPack = false;
  /** seconds before this driver starts another boost, and its bar when the one under way began */
  private boostRest = 0;
  private boostFrom = 0;
  /** a repeatable number for this driver's own rolls */
  private seed = 7;
  private advice: TrafficAdvice = { lane: 0, vt: 0 };
  private flick = 0;
  private flickWait = 0;
  private slideTime = 0;
  /** seconds a drifter keeps the power on into a slide before driving it out again */
  static slideHold = 1.0;
  /** the gate the test pilot is lining up for, or -1 */
  private committed = -1;
  private pathTick = 0;
  private vPath = 95;
  private px = [0, 0, 0];
  private pz = [0, 0, 0];
  input: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: true };

  constructor(car: Vehicle, track: Track, style: AIStyle) {
    this.car = car;
    this.track = track;
    this.style = style;
    car.driftEnabled = style.drift > 0;
    car.holoSolid = true;
    for (const ch of style.id) this.seed = (Math.imul(this.seed, 31) + ch.charCodeAt(0)) | 0;
  }

  /** Spend the boost here? All of these hold (a boost runs on until the bar is empty or one fails):
   *  the bar has at least 0.25 (to start one); the car is on the ground and not lining up for a
   *  gate; over the next AI_BOOST_CLEAR m (from its own look-ahead point) the speeds it aims for
   *  never fall below its speed now (no braking point: a corner exit or a straight); it isn't
   *  slowing for traffic, fair play or its cap (vt, its target now); and nobody is close in front.
   *  A boost under way has some slack on the speeds, and from a bar of half or more it spends
   *  half (so a good drift pays for two); a new one waits AI_BOOST_REST seconds after the last. A
   *  boostWill below 1 takes a repeatable share of the straights. */
  private wantsBoost(i: number, speed: number, scale: number, vt: number, others: Vehicle[]) {
    const car = this.car, t = this.track, on = car.boosting;
    if (this.boostWill <= 0 || car.airborne || this.committed >= 0) return false;
    if (on && this.boostFrom >= 0.5 && this.boostBar <= this.boostFrom / 2) return false;
    if (this.boostBar <= 0 || (!on && (this.boostBar < 0.25 || this.boostRest > 0))) return false;
    if (this.boostWill < 1 && roll(this.seed, Math.floor((i * t.ds) / 150)) >= this.boostWill) return false;
    const slack = on ? 2 : 1;
    if (vt < speed - slack) return false;
    const from = Math.round((6 + speed * 0.25) / t.ds), n = Math.round(AI_BOOST_CLEAR / t.ds);
    let lo = Infinity;
    for (let d = from; d <= n; d += 2) lo = Math.min(lo, t.speed[t.raceIdx(i + d)]);
    if (Math.min(lo * scale, this.speedCap) < speed - slack) return false;
    if (this.boostInPack) return true;
    const sinH = Math.sin(car.heading), cosH = Math.cos(car.heading);
    for (const o of others) {
      if (o === car) continue;
      const ox = o.x - car.x, oz = o.z - car.z;
      const f = ox * sinH + oz * cosH, side = -ox * cosH + oz * sinH;
      if (f > 0 && f < 30 && Math.abs(side) < 3) return false;
    }
    return true;
  }

  /** How strongly a gate shapes the path at sample k: 0 far away, 1 on its kicker,
   *  easing in over [far, near] metres before it and out over 40 m after the lip. */
  private gateWeight(k: number, g: WingGate, near: number, far: number): number {
    const t = this.track;
    const past = t.forward(g.kickFrom, k);
    if (past >= 0 && past <= t.forward(g.kickFrom, g.launch)) return 1;
    const after = t.forward(g.launch, k) * t.ds;
    if (after >= 0 && after < 40) return smoothstep(40, 0, after);
    const ahead = t.forward(k, g.kickFrom) * t.ds;
    if (ahead >= 0 && ahead <= far) return smoothstep(far, near, ahead);
    return 0;
  }

  /** The lateral offset this driver aims for at sample k. */
  private pathOff(k: number): number {
    const t = this.track;
    let off = t.lineOff[k] * lerp(0.55, 1, this.style.line) + this.laneOffset;
    for (let gi = 0; gi < t.gates.length; gi++) {
      const g = t.gates[gi];
      if (gi === this.committed) {
        const w = this.gateWeight(k, g, 45, 110);
        if (w > 0) off = lerp(off, g.side * (g.latIn + g.latOut) * 0.5, w);
      } else {
        // stay out of kicker lanes: a gate can rise under a rival at any moment
        const w = this.gateWeight(k, g, 25, 70);
        if (w > 0) {
          const lim = lerp(t.halfW[k], g.latIn - 1.8, w);
          if (off * g.side > lim) off = lim * g.side;
        }
      }
    }
    // a kicker narrower than the road: line up on it over the last 90 m (ramps throw everyone)
    for (const kk of kickersOf(t).kickers) {
      if (kk.half < 0) continue;
      const lip = Math.round((kk.from + kk.len) / t.ds);
      const ahead = t.forward(k, t.closed ? t.idx(lip) : lip) * t.ds;
      if (ahead >= 0 && ahead <= 90) off = lerp(off, kk.lat, smoothstep(90, 30, ahead));
    }
    if (this.pullOver) off = this.pullOver * (t.halfW[k] - 1.8);
    const lim = t.halfW[k] - 1.6;
    return clamp(off, -lim, lim);
  }

  private pathPoint(k: number, slot: number) {
    const t = this.track, o = this.pathOff(k);
    this.px[slot] = t.x[k] + t.rx[k] * o;
    this.pz[slot] = t.z[k] + t.rz[k] * o;
  }

  /** Signed curvature of this driver's path at sample k (positive = turning right);
   *  also leaves the path's heading there in pathHd. */
  private pathHd = 0;
  private pathCurv(k: number, step: number): number {
    const t = this.track;
    this.pathPoint(t.raceIdx(k - step), 0);
    this.pathPoint(k, 1);
    this.pathPoint(t.raceIdx(k + step), 2);
    const ax = this.px[1] - this.px[0], az = this.pz[1] - this.pz[0];
    const bx = this.px[2] - this.px[1], bz = this.pz[2] - this.pz[1];
    const cx = this.px[2] - this.px[0], cz = this.pz[2] - this.pz[0];
    const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz), lc = Math.hypot(cx, cz);
    this.pathHd = lc > 1e-3 ? Math.atan2(cx, cz) : Math.atan2(t.tx[k], t.tz[k]);
    return la * lb * lc > 1e-6 ? (2 * (ax * bz - az * bx)) / (la * lb * lc) : 0;
  }

  /** The fastest this driver could be going now and still take its own path ahead
   *  (ideal grip, like the track's speed profile). Stops looking at `stop` samples. */
  private pathSpeed(i: number, stop: number): number {
    const t = this.track;
    const step = Math.max(1, Math.round(8 / t.ds));
    let v = 95;
    for (let m = 1; m <= 12; m++) {
      const d = m * step;
      if (stop >= 0 && d > stop) break;
      const kap = Math.abs(this.pathCurv(t.raceIdx(i + d), step));
      const vc = Math.sqrt((1.05 * 9.81) / Math.max(kap, 1e-4));
      v = Math.min(v, Math.sqrt(vc * vc + 2 * 9.5 * d * t.ds));
    }
    return v;
  }

  update(dt: number, others: Vehicle[], gripScale = 1): DriveInput {
    const car = this.car, t = this.track;
    const inp = this.input;
    const speed = car.speed;
    const i = car.index;
    this.wobble += dt;
    inp.handbrake = false;
    if (car.glideGate) {
      // the wing flies itself. A gate glide takes the speed dive (the throttle dives) from
      // GATE_DIVE_FROM of its line, up to the fastest landing whose road it can keep to after (a
      // crest just past it would throw a faster car off the road); a ramp flight dives only to land
      // sooner before a slow stretch
      const g = car.glideGate;
      let dive: boolean;
      if (car.glideGateIndex < FLIGHT_LINE) dive = car.glideT >= GATE_DIVE_FROM && speed < landingCap(t, g.land);
      else dive = car.glideT >= RAMP_DIVE_FROM && t.speed[t.raceIdx(g.land + Math.round(40 / t.ds))] < speed - 10;
      inp.steer = 0; inp.throttle = dive ? 1 : 0; inp.brake = 0; inp.wing = false;
      return inp;
    }
    // line up for the gate the race cleared (rivals), or for an open gate or one the
    // full meter will open (test pilot)
    this.committed = -1;
    if (this.gateTarget >= 0) {
      const gi = this.gateTarget, g = t.gates[gi];
      const ahead = t.forward(i, g.launch) * t.ds;
      const after = t.forward(g.launch, i) * t.ds;
      if ((ahead >= 0 && ahead < 170) || (after >= 0 && after < 40 && t.kickRaise[gi] > 0.3)) this.committed = gi;
    } else if (this.useGates) {
      for (let gi = 0; gi < t.gates.length && this.committed < 0; gi++) {
        const g = t.gates[gi];
        const ahead = t.forward(i, g.launch) * t.ds;
        const after = t.forward(g.launch, i) * t.ds;
        if ((ahead >= 0 && ahead < 170 && (this.wingReady || t.kickRaise[gi] > 0.3)) || (after >= 0 && after < 40 && t.kickRaise[gi] > 0.3)) this.committed = gi;
      }
    }
    // steering: curvature feedforward + heading and lateral feedback (Stanley style)
    // on the path this driver wants, a little ahead of the front axle
    const look = clamp(7 + speed * 0.5, 9, 42);
    const j = t.raceIdx(i + Math.round(look / t.ds));
    const wob = Math.sin(this.wobble * 0.37) * (1 - this.style.consistency) * 1.2;
    const offHere = lerp(this.pathOff(i), this.pathOff(j), 0.35) + wob;
    const pre = t.raceIdx(i + Math.round((2 + speed * 0.12) / t.ds));
    const kappa = this.pathCurv(pre, 4);
    const pathHd = this.pathHd;
    const wb = car.a + car.b;
    const ff = Math.atan(wb * kappa) * 1.12;
    const eLat = car.lat - offHere; // positive = right of where we want to be
    const eHead = wrapAngle(car.heading - pathHd); // positive = pointing left of the path
    const delta = ff + eHead * 0.9 - Math.atan((1.4 * eLat) / (speed + 3)) - car.yawRate * 0.02;
    inp.steer = clamp(delta / car.maxSteerAt(speed), -1, 1);
    // target speed: the profile a little ahead, scaled by skill, grip and pace
    const k = t.raceIdx(i + Math.round((6 + speed * 0.25) / t.ds));
    let vt = Math.min(t.speed[k], t.speed[t.raceIdx(k + 4)]);
    // off the racing line (a gate lane, a passing move) the path itself may be tighter;
    // a raised gate's lip ends the look (the wing takes over there)
    const lipStop = this.committed >= 0 && t.kickRaise[this.committed] > 0.3 ? t.forward(i, t.gates[this.committed].launch) : -1;
    if (--this.pathTick <= 0) {
      this.pathTick = 4; // 30 Hz is plenty
      this.vPath = this.pathSpeed(i, lipStop);
    }
    vt = Math.min(vt, this.vPath);
    const skill = lerp(0.8, 0.975, this.style.skill) * this.pace;
    vt = vt * skill * Math.sqrt(gripScale) * (car.def.physics.grip / 1.05) ** 0.5;
    if (this.committed >= 0) {
      // carry launch speed on the final run-up, but only once lined up
      const g = t.gates[this.committed];
      const toLip = t.forward(i, g.launch) * t.ds;
      const lined = Math.abs(car.lat - g.side * (g.latIn + g.latOut) * 0.5) < 2.5;
      if (toLip >= 0 && toLip < 75 && lined) vt = Math.max(vt, 33);
    }
    // traffic: slow a little behind a car, pick a side to pass
    const sinH = Math.sin(car.heading), cosH = Math.cos(car.heading);
    this.laneTarget *= 0.995;
    for (const o of others) {
      if (o === car) continue;
      const ox = o.x - car.x, oz = o.z - car.z;
      const f = ox * sinH + oz * cosH;
      const r = -ox * cosH + oz * sinH;
      if (f > 0 && f < 18 && Math.abs(r) < 2.6) {
        if (o.speed < speed) {
          if (this.style.aggression > 0.3) this.laneTarget = r > 0 ? -3.2 : 3.2;
          else vt = Math.min(vt, o.speed + 1);
        }
      }
      // a cool-down lap: a car alongside (or about to be) gets the room, and when it is level or
      // ahead, the lead as well
      if (this.cooling && Math.abs(f) < (car.def.length + o.def.length) / 2 + 3 && Math.abs(r) < (car.def.width + o.def.width) / 2 + 1.5) {
        this.laneTarget = r > 0 ? -3.2 : 3.2;
        // (never below a walking pace: asked to stop, the brake would put it in reverse)
        if (f > -1) vt = Math.min(vt, Math.max(4, o.speed - 2));
      }
    }
    if (this.fair) {
      const adv = fairTraffic(car, this.player, others, this.laneTarget, vt, this.advice);
      this.laneTarget = adv.lane;
      vt = adv.vt;
    }
    this.laneOffset += (this.laneTarget - this.laneOffset) * Math.min(1, dt * 0.9);
    // drifters flick the handbrake into tight corners: the slide fills their boost (every rival
    // that boosts drifts at least BOOST_DRIFT keenly)
    const drift = this.boostWill > 0 ? Math.max(this.style.drift, this.driftFloor) : this.style.drift;
    this.flickWait = Math.max(0, this.flickWait - dt);
    if (this.flick > 0) {
      // hold it until the tail steps out
      this.flick = car.drifting ? 0 : this.flick - dt;
      inp.handbrake = this.flick > 0;
    } else if (drift > 0 && this.flickWait <= 0 && this.committed < 0 && !car.drifting && !car.airborne && speed > 17 && speed < 45 && Math.abs(inp.steer) > 0.2) {
      // at the turn-in of a tight corner (keen drifters slide through medium ones too)
      if (Math.abs(kappa) > 1 / (22 + 48 * drift) && Math.random() < dt * 12 * drift) {
        this.flick = 0.5;
        this.flickWait = 3;
      }
    }
    vt = Math.min(vt, this.speedCap);
    const err = vt - speed;
    if (err > 0) {
      inp.throttle = clamp(0.35 + err * 0.4, 0, 1);
      inp.brake = 0;
    } else if (err < -1.2 - (1 - this.style.aggression) * 0.8) {
      inp.throttle = 0;
      inp.brake = clamp(-err * 0.22, 0.15, 1);
    } else {
      inp.throttle = clamp(0.3 + err * 0.2, 0, 0.6);
      inp.brake = 0;
    }
    // running wide through a fast bend with the wheel near full lock: the tyres are at their limit,
    // so lift until the nose comes back to the line, as a driver would (flat out, it would ride the
    // outside wall)
    if (!car.drifting && speed > 24) {
      const wide = -eLat * Math.sign(kappa); // metres outside its path on this bend
      const lift = smoothstep(0.6, 0.95, Math.abs(inp.steer)) * smoothstep(0.5, 2.5, wide) * smoothstep(24, 32, speed);
      inp.throttle = Math.min(inp.throttle, lerp(1, 0.1, lift));
    }
    // a drifter keeps the power on into the slide (lifting would end it), then drives out
    this.slideTime = car.drifting ? this.slideTime + dt : 0;
    if (car.drifting && drift > 0 && err > -5 && this.slideTime < AIDriver.slideHold) {
      inp.throttle = Math.max(inp.throttle, 0.45 + 0.3 * drift);
      inp.brake = 0;
    }
    // the boost (spent flat out)
    this.boostRest = car.boosting ? AI_BOOST_REST : Math.max(0, this.boostRest - dt);
    if (!car.boosting) this.boostFrom = this.boostBar;
    inp.wing = this.wantsBoost(i, speed, skill * Math.sqrt(gripScale) * (car.def.physics.grip / 1.05) ** 0.5, vt, others);
    if (inp.wing) { inp.throttle = 1; inp.brake = 0; }
    // unstick
    if (speed < 2 && inp.throttle > 0.3 && !car.airborne) this.stuck += dt; else this.stuck = Math.max(0, this.stuck - dt);
    const corridor = t.halfW[car.index] + t.shoulder + 3;
    if (this.stuck > 2.5 || Math.abs(car.lat) > corridor + 6 || car.events.splash || car.y < -2) {
      this.respawnRequest = true;
      this.stuck = 0;
    }
    return inp;
  }
}
