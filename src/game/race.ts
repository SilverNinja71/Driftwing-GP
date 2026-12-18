// One event in progress: cars, checkpoints, laps, positions, the boost bar, wing gates and ramp
// flights, skill chains, rewind, ghosts and the time-of-day sweep. Pure TypeScript.

import { Vehicle, DT } from '../car/physics';
import { FinishStop, STOP, alongS } from './finishStop';
import type { CarDef } from '../car/carDefs';
import type { CarSetup } from '../core/save';
import type { DriveInput } from '../core/input';
import { AIDriver, PILOT, type AIStyle } from './ai';
import { GLIDE, type Track, type WingGate } from '../world/track';
import type { SkySweep, WeatherKey } from '../render/tod';
import { sweepHour, sweepWeather } from '../render/tod';
import { clamp, lerp, smoothstep, wrapAngle } from '../core/math';
import { ReplayTape } from './replay';
import { tuneRival } from './rivalPace';
import { DEFAULT_TUNE, HOLD_DECEL, HOLD_GAP, traitsFor, type RivalTune } from './gameplay';
import { BOOST, FLIGHT_LINE, roll } from './boost';
import { boostPads, padAt, PAD, type BoostPad } from '../world/boostPads';
import { onRamp, rampLine, rampWindows, ringsOf } from './flight';
import { FLY, RAMP } from '../world/placements';

export type EventType = 'sprint' | 'circuit' | 'drift' | 'timeattack' | 'sunset';

export interface EventDef {
  id: string;
  name: string;
  type: EventType;
  route: string;
  laps: number;
  sweep: SkySweep;
  classes: string[]; // allowed car classes
  rivals: string[]; // rival ids (empty for solo events)
  /** medal targets: ms for timed events, points for drift, unused for races */
  targets: [number, number, number, number];
  blurb: string;
  /** sunset events: the race must end before this hour */
  deadline?: number;
  /** rivals' pace for this event (1 = flat out); early events go easier on newcomers */
  pace?: number;
  /** where the event's postcard puts the sun, as fractions of the card's width and height
   *  (default: across the sky by the hour) */
  cardSun?: { x: number; y: number };
  /** kept in the code but out of the tour: no menu, cup or career step lists it (each cup runs its
   *  three best races). EVENT_BY_ID still finds it, so ?event= and old saves keep working. */
  hidden?: boolean;
}

export interface Racer {
  id: string;
  name: string;
  car: Vehicle;
  ai: AIDriver | null;
  colour: string;
  progress: number; // continuous distance along the route (m), laps included
  lap: number;
  nextCp: number;
  finished: boolean;
  finishMs: number;
  position: number;
  lastIndex: number;
  ghostTimer: number; // seconds of no car collisions after a respawn
  /** open routes, once finished: drives the car to its own spot on the run-off */
  stop?: FinishStop;
  /** rivals: their own boost bar 0..1, filled by drifting (the player's is Race.meter; the
   *  name is from when it charged the wing) */
  wing: number;
  /** rivals: the gate they are cleared to glide from, or -1 */
  gate: number;
  /** rivals: how they race this step (set by tuneRival in src/game/rivalPace.ts) */
  tune: RivalTune;
  /** the ramp this racer last flew from (index into the route's ramps, -1 none) and its progress
   *  then: a crest's window can't launch the same car twice */
  rampSite: number;
  rampAt: number;
  /** the boost key is held with a boost under way (Race.burn): it may be paused (in the air,
   *  in reverse, during a landing's burst) and goes on afterwards while the bar lasts */
  boostHeld: boolean;
  /** the boost pad the car is on (world/boostPads.ts), or -1: a pad pays once per pass */
  padOn?: number;
}

export type RaceEvent =
  | { type: 'checkpoint'; delta: number | null; ms: number }
  | { type: 'lap'; lap: number; ms: number; best: boolean }
  | { type: 'finish'; position: number; ms: number }
  | { type: 'position'; from: number; to: number }
  | { type: 'skill'; kind: SkillKind; points: number; label: string }
  | { type: 'chainBanked'; points: number }
  | { type: 'chainLost'; points: number }
  | { type: 'gate'; open: boolean; reason?: string }
  | { type: 'glideStart' }
  | { type: 'glideEnd'; clean: boolean; rescued: boolean }
  | { type: 'wrongWay' }
  | { type: 'respawn' }
  | { type: 'impact'; speed: number; racer: string }
  | { type: 'overtake'; by: string; on: string }
  | { type: 'sunset' }
  | { type: 'finalLap' }
  | { type: 'driftZone'; on: boolean; name: string }
  /** any car leaves the ground with its wing out ('player' is the player) */
  | { type: 'launch'; racer: string; via: 'gate' | 'ramp' }
  /** any car's flight ends: clean or perfect (and the boost it earned), or rescued; seconds in
   *  the air and metres flown */
  | { type: 'land'; racer: string; clean: boolean; perfect: boolean; rescued: boolean; air: number; dist: number }
  /** any car flies through a glowing ring (count: rings this flight) */
  | { type: 'ring'; racer: string; count: number }
  /** the player's boost: starts, stops, and the bar fills up */
  | { type: 'boostOn' }
  | { type: 'boostOff' }
  | { type: 'boostFull' }
  /** any car drives over a boost pad (a burst of nitro) */
  | { type: 'boostPad'; racer: string };

export type SkillKind = 'drift' | 'nearMiss' | 'slipstream' | 'clean' | 'air' | 'landing' | 'overtake' | 'ring';

export interface GhostFrame { t: number; x: number; y: number; z: number; h: number; p: number; r: number; s: number; w: number }

interface Snapshot {
  t: number;
  cars: number[][];
  racers: { progress: number; lap: number; nextCp: number; lastIndex: number; finished: boolean; finishMs: number; wing: number; gate: number; rampSite: number; rampAt: number }[];
  meter: number;
  raise: number[];
  /** each wing gate's latch and warning (Race.gateLatched, gateWarned) */
  latched: boolean[];
  warned: boolean[];
  score: number;
  chain: number;
  mult: number;
  zone: number;
}

const CHAIN_TIME = 3.2;

/** Seconds after a flight ends in which a car still only nudges others sideways (cars land side
 *  by side off the same ramp). */
const SOFT_LANDING = 0.3;
/** Seconds after a flight ends in which a respawn in a wing gate's shortcut counts the car as
 *  landed (it comes back after the landing, not before the gate). */
const LANDED_S = 2;

/** A held rival standing short of the line: the finish stop's resting brake, which pins a stopped
 *  car (a brake over 0.5 that slow selects reverse in physics.ts, and drove held rivals backwards). */
const HOLD_INPUT: DriveInput = { throttle: 0, brake: STOP.hold, steer: 0, handbrake: false, wing: false, analogSteer: true };

/** Drift points scored inside a route's drift zone count this many times over. */
export const DRIFT_ZONE_MULT = 2;

/** Rivals and wing gates: playerBlocks() is asked with RIVAL_CLEAR before a rival lines up for a
 *  gate and with RIVAL_YIELD while it is lined up (the margins are there, judged against the
 *  rival), so a ramp never rises in front of a player who can't glide. */
const RIVAL_CLEAR = 320;
const RIVAL_YIELD = 140;
/** Seconds after a rival glides from a gate before the next rival may line up for it. */
const RIVAL_GATE_GAP = 8;
/** Seconds from the green light in which the test pilot boosts with cars close in front (main.ts
 *  shows the first race's boost hint until about then). */
const PILOT_PACK_BOOST = 10;

/** A car in the air, or just landed: it only nudges other cars sideways (Race.nudgeApart). */
function soft(car: Vehicle) {
  return !!car.glideGate || car.sinceFlight < SOFT_LANDING;
}

/** What a step of drifting on the ground adds to a boost bar (the player's and the rivals' alike):
 *  BOOST.fill a second at a full slide and speed, × the car's boostFill. */
function driftFill(car: Vehicle, dt: number) {
  if (!car.drifting || car.airborne || car.glideGate) return 0;
  const b = BOOST;
  return b.fill * dt * smoothstep(b.driftAngle[0], b.driftAngle[1], car.driftAngle) * smoothstep(b.driftSpeed[0], b.driftSpeed[1], car.speed) * traitsFor(car.def.id).boostFill;
}

export class Race {
  def: EventDef;
  track: Track;
  racers: Racer[] = [];
  player!: Racer;
  state: 'countdown' | 'racing' | 'finished' = 'countdown';
  countdown = 3.2;
  time = 0; // seconds since the green light
  events: RaceEvent[] = [];
  /** the player's boost bar 0..1, filled by drifting (B may set the starting bar before the
   *  first step) */
  meter = 0;
  /** this race's own flight lines (ramp flights): a car flying line i has glideGateIndex
   *  FLIGHT_LINE + i. Tracks are shared, so these belong to the race. */
  flights: WingGate[] = [];
  score = 0; // banked skill points
  chain = 0; // points in the current chain
  mult = 1;
  chainTimer = 0;
  cleanSince = 0; // time of the last wall hit
  splits: number[] = []; // ms at each checkpoint this run
  bestSplits: number[] | null = null;
  lapStart = 0;
  bestLap = Infinity;
  ghost: GhostFrame[] = [];
  private ghostTimer = 0;
  rewinding = false;
  rewindsUsed = 0;
  private snaps: Snapshot[] = [];
  private snapTimer = 0;
  private gateWarned: boolean[] = [];
  private gateLatched: boolean[] = [];
  /** race time a rival last glided from each gate */
  private rivalGateAt: number[] = [];
  private wrongWayTime = 0;
  private pendingPos = 0;
  private pendingSince = 0;
  private slipTime = 0;
  private nearMissCd = new Map<string, number>();
  private driftAccum = 0;
  /** the drift zone the player is in, -1 for none (a Race is built per race) */
  private zone = -1;
  /** the zone's extra points in the drift chunk being gathered: banked with it, so a zone
   *  multiplies the points but not the chunks, and the chain multiplier grows as it would without */
  private zoneBonus = 0;
  private airAccum = 0;
  progress01 = 0;
  hour = 0;
  weather: WeatherKey = { t: 0, wet: 0, rain: 0, cloud: 0.3, fog: 0 };
  gripScale = 1;
  /** boostFull has been announced since the bar last fell below 0.95 */
  boostFullAnnounced = false;
  finalLapAnnounced = false;
  sunsetHit = false;
  autopilot: AIDriver | null = null;
  /** on a circuit, the player's car after the finish: driven round a gentle lap, as finished rivals
   *  are, instead of braking to a stop on the racing line in front of cars still lapping */
  coolDown: AIDriver | null = null;
  /** every car, for the replay (made on the first step, once the grid is full) */
  tape: ReplayTape | null = null;
  rubberBand = 1;
  difficulty: 'easy' | 'normal' | 'hard' = 'normal';
  /** which career race this is (0 = the first), or -1 outside the career */
  careerIndex = -1;
  /** the rivals' learned pace factor from the save (aiAdapt.ts): 1 = as fitted */
  adapt = 1;
  /** the perfect run shown after three losses (simulated, never scored) */
  demo = false;
  /** a time trial: starter car, no rivals, ghost */
  timeTrial = false;

  constructor(def: EventDef, track: Track) {
    this.def = def;
    this.track = track;
    this.gateWarned = track.gates.map(() => false);
    this.gateLatched = track.gates.map(() => false);
    this.rivalGateAt = track.gates.map(() => -Infinity);
    track.kickRaise.fill(0);
    this.updateSweep();
  }

  /** the route's boost pads (world/boostPads.ts): the game turns them on (enableBoostPads); the
   *  physics tests and the pace fits race without them */
  pads: BoostPad[] = [];
  enableBoostPads() { this.pads = boostPads(this.track); }

  /** A car on the ground that rolls onto a boost pad gets its burst of nitro, once per pass. */
  private boostPadsStep() {
    const t = this.track;
    for (const r of this.racers) {
      const c = r.car;
      if (r.finished || c.airborne || c.glideGate) { r.padOn = -1; continue; }
      const i = c.index;
      const lat = (c.x - t.x[i]) * t.rx[i] + (c.z - t.z[i]) * t.rz[i];
      const k = padAt(t, this.pads, i, lat);
      if (k >= 0 && k !== r.padOn) {
        c.boost = Math.max(c.boost, PAD.burst);
        this.events.push({ type: 'boostPad', racer: r.id });
      }
      r.padOn = k;
    }
  }

  get laps() {
    return this.track.closed ? Math.max(1, this.def.laps) : 1;
  }

  get totalLength() {
    return this.track.closed ? this.track.length * this.laps : this.track.sAt(this.track.finishIndex) - this.track.sAt(this.track.startIndex);
  }

  /** The HUD's "Route" figure on an open road: the player's own share of it, 1 once over the
   *  line. (progress01 drives the sky, and in a sunset run it is the clock, not the road.) */
  get routeShare() {
    const p = this.player;
    if (p.finished) return 1;
    return this.def.type === 'sunset' ? clamp(p.progress / this.totalLength, 0, 1) : this.progress01;
  }

  /** Whether a racer still has a wing gate's lip to reach before the finish: none after a
   *  sprint's last gate, or once past a circuit's last gate on the last lap. */
  gateAhead(r: Racer = this.player) {
    const t = this.track;
    return t.gates.some((g) => {
      const d = t.forward(r.lastIndex, g.launch);
      return d > 0 && r.progress + d * t.ds < this.totalLength;
    });
  }

  /** Road metres from a racer to the nearest ramp (a kicker's lip, a crest's top) still ahead of
   *  it before the finish; Infinity when none is. */
  rampAhead(r: Racer = this.player) {
    const t = this.track;
    let best = Infinity;
    for (const site of rampWindows(t).ramps) {
      const d = t.forward(r.lastIndex, t.idx(Math.round(site.s / t.ds))) * t.ds;
      if (d > 0 && r.progress + d < this.totalLength) best = Math.min(best, d);
    }
    return best;
  }

  /** Road metres from a racer to the nearest wing gate's lip still ahead of it before the finish;
   *  Infinity when none is. */
  gateDistance(r: Racer = this.player) {
    const t = this.track;
    let best = Infinity;
    for (const g of t.gates) {
      const d = t.forward(r.lastIndex, g.launch) * t.ds;
      if (d > 0 && r.progress + d < this.totalLength) best = Math.min(best, d);
    }
    return best;
  }

  addRacer(id: string, name: string, def: CarDef, setup: CarSetup | undefined, colour: string, style: AIStyle | null, grid: number) {
    const car = new Vehicle(def, this.track, setup);
    const ai = style ? new AIDriver(car, this.track, style) : null;
    const r: Racer = { id, name, car, ai, colour, progress: 0, lap: 0, nextCp: 0, finished: false, finishMs: 0, position: grid + 1, lastIndex: 0, ghostTimer: 0, wing: 0, gate: -1, tune: { ...DEFAULT_TUNE }, rampSite: -1, rampAt: 0, boostHeld: false };
    // the car's boost and wing trade-offs; the race's flight lines and the route's rings
    const traits = traitsFor(def.id);
    car.boostPower = traits.boostThrust;
    car.wingLift = traits.wingLift;
    car.wingSteer = traits.wingSteer;
    car.flights = this.flights;
    car.rings = ringsOf(this.track);
    // every rival drifts (drifting fills its boost)
    if (ai) car.driftEnabled = true;
    this.racers.push(r);
    if (!ai) this.player = r;
    this.placeOnGrid(r, grid);
    return r;
  }

  placeOnGrid(r: Racer, grid: number) {
    const t = this.track;
    const row = Math.floor(grid / 2), col = grid % 2;
    const start = t.closed ? t.idx(-3 - row * 5) : t.startIndex - row * 5 - 1;
    const lat = (col ? 1 : -1) * Math.min(2.6, t.halfW[t.idx(start)] * 0.38);
    r.car.placeOnRoad(start, lat, 0);
    r.lastIndex = r.car.index;
    r.lap = t.closed && r.lastIndex > t.n / 2 ? -1 : 0;
    r.progress = t.closed ? r.lap * t.length + t.sAt(r.lastIndex) : t.sAt(r.lastIndex) - t.sAt(t.startIndex);
    r.nextCp = 0;
    r.finished = false;
  }

  private updateSweep() {
    const s = this.def.sweep;
    this.hour = sweepHour(s, this.progress01);
    this.weather = sweepWeather(s, this.progress01);
    this.gripScale = lerp(1, 0.72, this.weather.wet);
  }

  /** Advance one physics step. playerInput is ignored while the autopilot drives. */
  step(playerInput: DriveInput) {
    this.events.length = 0;
    if (this.rewinding) return;
    const dt = DT;
    if (this.state === 'countdown') {
      this.countdown -= dt;
      for (const r of this.racers) { r.car.frozen = true; r.car.clearEvents(); }
      if (this.countdown <= 0) {
        this.state = 'racing';
        // the whole field starts with the bar the player starts with (the first career race's,
        // else none): drifting is the only way to fill it after the green, and a road with few
        // tight corners (Thousand Gates, outside the Koi Garden) would leave the rivals' empty
        for (const r of this.racers) {
          r.car.frozen = false;
          if (r.ai) r.wing = Math.max(r.wing, this.meter);
        }
      }
      this.updateGhost(dt);
      this.recordTape();
      return;
    }
    this.time += dt;
    const lead = this.leaderProgress();
    // rivals' pace and manners: tuneRival, per rival, in the loop below
    for (const r of this.racers) {
      r.car.clearEvents();
      r.car.wetness = this.weather.wet;
      if (r.ghostTimer > 0) r.ghostTimer -= dt;
    }
    const cars = this.racers.map((r) => r.car);
    for (const r of this.racers) {
      let input: DriveInput;
      if (r.stop) {
        input = r.stop.update(dt, cars);
        this.burn(r, false, dt); // a stopping car never boosts
        r.car.step(input);
        this.keepOnRunoff(r, dt);
        continue;
      }
      if (r.ai) {
        r.ai.cooling = r.finished;
        tuneRival(this, r, dt);
        r.ai.gateTarget = r.gate;
        r.ai.boostWill = r.tune.boostWill;
        r.ai.boostBar = r.wing;
        input = this.rivalInput(r, dt, cars);
        if (r.ai.respawnRequest) { r.ai.respawnRequest = false; this.respawn(r); }
      } else if (this.coolDown && r.finished) {
        input = { ...this.coolDown.update(dt, cars, this.gripScale), wing: false };
        if (this.coolDown.respawnRequest) { this.coolDown.respawnRequest = false; this.respawn(r); }
      } else if (this.autopilot) {
        // gates are free: the test pilot takes every one it can line up for, and boosts as a rival
        // does, except that in the first PILOT_PACK_BOOST s it boosts in the pack too (as the first
        // race's hint tells a player to at the green light). A pilot told never to drift (drift 0)
        // never boosts either: a driver that boosts drifts at least half as keenly as the keenest
        // (ai.ts), which would overrule it.
        this.autopilot.wingReady = true;
        this.autopilot.boostWill = this.autopilot.style.drift > 0 ? 1 : 0;
        this.autopilot.boostBar = this.meter;
        this.autopilot.boostInPack = this.time < PILOT_PACK_BOOST;
        input = this.autopilot.update(dt, cars, this.gripScale);
        if (this.autopilot.respawnRequest) { this.autopilot.respawnRequest = false; if (!r.finished) this.respawn(r); }
      } else input = playerInput;
      if (r.finished && !r.ai && !this.coolDown) input = { throttle: 0, brake: 0.3, steer: 0, handbrake: false, wing: false, analogSteer: false };
      this.burn(r, input.wing && !r.finished && (!r.ai || r.tune.boostWill > 0), dt);
      r.car.step(input);
    }
    this.collideCars();
    for (const r of this.racers) this.track_(r);
    if (this.pads.length) this.boostPadsStep();
    this.updatePositions();
    this.skills(dt);
    this.rivalWings(dt);
    this.updateGates(dt);
    this.updateRamps();
    // a car that took off this step stops boosting (its flight began after its burn)
    for (const r of this.racers) {
      if (!r.car.glideGate || !r.car.boosting) continue;
      r.car.boosting = false;
      if (r === this.player) this.events.push({ type: 'boostOff' });
    }
    this.flightEvents();
    // progress through the event drives the sky
    this.progress01 = clamp(lead / this.totalLength, 0, 1);
    if (this.def.type === 'timeattack' || this.def.type === 'drift' || this.def.type === 'sunset') this.progress01 = clamp(this.player.progress / this.totalLength, 0, 1);
    if (this.def.type === 'sunset') this.progress01 = clamp(this.time / (this.def.targets[0] / 1000), 0, 1);
    this.updateSweep();
    if (this.def.type === 'sunset' && !this.sunsetHit && this.state === 'racing' && this.progress01 >= 1) {
      this.sunsetHit = true;
      this.events.push({ type: 'sunset' });
      this.finishPlayer();
    }
    // rewind buffer
    this.snapTimer += dt;
    if (this.snapTimer >= 0.05 && this.state === 'racing') {
      this.snapTimer = 0;
      this.pushSnapshot();
    }
    this.updateGhost(dt);
    this.recordTape();
    void lerp;
  }

  private recordTape() {
    this.tape ??= new ReplayTape(this.racers.length, this.track.gates.length);
    this.tape.capture(this);
  }

  private leaderProgress() {
    let p = 0;
    for (const r of this.racers) p = Math.max(p, r.progress);
    return p;
  }

  /** A rival's controls with its tune applied. A hold brakes it to a stop HOLD_GAP m short of the
   *  line, pulled over and passing through other cars; speedCap limits its target speed. */
  private rivalInput(r: Racer, dt: number, cars: Vehicle[]): DriveInput {
    const ai = r.ai!, tune = r.tune;
    let cap = tune.speedCap;
    ai.pullOver = 0;
    if (tune.hold && !r.finished) {
      const toLine = this.totalLength - r.progress;
      cap = Math.min(cap, Math.sqrt(2 * HOLD_DECEL * Math.max(0, toLine - HOLD_GAP)));
      if (toLine < HOLD_GAP + 90) {
        r.ghostTimer = Math.max(r.ghostTimer, 0.1);
        ai.pullOver = r.car.lat >= 0 ? 1 : -1;
      }
      // standing: the AI is skipped, so its unstick timer can't respawn it past the line
      if (cap < 1 && r.car.speed < 2.5) return HOLD_INPUT;
    }
    ai.speedCap = cap;
    ai.fair = tune.fair;
    ai.player = this.player.car;
    return ai.update(dt, cars, this.gripScale);
  }

  /** The boost key: held, it burns the bar (the player's Race.meter, a rival's wing) at
   *  BOOST.burn a second. A boost starts with at least BOOST.minStart in the bar and runs while
   *  the key is held and the bar lasts, but the bar only burns while it pushes the car: on the
   *  ground, going forwards, and not during a landing's burst (which pushes on its own). */
  private burn(r: Racer, held: boolean, dt: number) {
    const car = r.car;
    const was = car.boosting;
    const bar = r.ai ? r.wing : this.meter;
    // (rivals still racing after the player has finished boost on)
    r.boostHeld = held && this.state !== 'countdown' && (r.boostHeld ? bar > 0 : bar >= BOOST.minStart);
    car.boosting = r.boostHeld && !car.glideGate && !car.airborne && car.gear !== -1 && car.boost <= 0;
    if (car.boosting) {
      const left = Math.max(0, bar - BOOST.burn * dt);
      if (r.ai) r.wing = left; else this.meter = left;
    }
    if (r === this.player && car.boosting !== was) this.events.push({ type: car.boosting ? 'boostOn' : 'boostOff' });
  }

  /** Progress, checkpoints, laps, finish and wrong-way for one racer. */
  private track_(r: Racer) {
    const t = this.track, car = r.car;
    const i = car.index;
    const step = t.forward(r.lastIndex, i);
    // only accept moving forward by plausible amounts (the glide jumps ahead)
    const maxJump = car.glideGate || car.events.glideEnd ? 400 : 40;
    if (step > 0 && step < maxJump / t.ds) {
      if (t.closed && i < r.lastIndex) r.lap++;
      r.lastIndex = i;
    } else if (t.closed && step > t.n - 40 / t.ds) {
      // went backwards across the line
      if (i > r.lastIndex) r.lap = Math.max(0, r.lap - 1);
      r.lastIndex = i;
    } else if (step >= t.n * 0.5 && t.closed) {
      r.lastIndex = i;
    }
    // open routes: progress stops at the old road end, where it always stopped (the rubber band,
    // positions and the sky read it; the run-off past it is only for stopping)
    r.progress = t.closed ? r.lap * t.length + t.sAt(r.lastIndex) : t.sAt(Math.min(r.lastIndex, t.raceEnd)) - t.sAt(t.startIndex);
    // rivals keep counting after the player finishes, so they get real finishing times
    if (r.finished || this.state === 'countdown' || (this.state === 'finished' && !r.ai)) return;
    // checkpoints count only when crossed inside the road width
    const cps = t.checkpoints;
    const cpIndex = cps[r.nextCp % cps.length];
    const lapOfCp = Math.floor(r.nextCp / cps.length);
    const cpProgress = t.closed ? lapOfCp * t.length + (cpIndex === 0 ? t.length : t.sAt(cpIndex)) : t.sAt(cpIndex) - t.sAt(t.startIndex);
    if (r.progress >= cpProgress) {
      const inside = Math.abs(car.lat) <= t.halfW[i] + t.shoulder + 1.5;
      if (inside) {
        r.nextCp++;
        const total = t.closed ? cps.length * this.laps : cps.length;
        const ms = this.time * 1000;
        if (r === this.player) {
          const k = r.nextCp - 1;
          this.splits[k] = ms;
          const best = this.bestSplits?.[k];
          this.events.push({ type: 'checkpoint', delta: best !== undefined ? ms - best : null, ms });
          if (t.closed && r.nextCp % cps.length === 0) {
            const lapMs = ms - this.lapStart;
            const isBest = lapMs < this.bestLap;
            this.bestLap = Math.min(this.bestLap, lapMs);
            this.lapStart = ms;
            if (r.nextCp < total) this.events.push({ type: 'lap', lap: r.nextCp / cps.length + 1, ms: lapMs, best: isBest });
            if (r.nextCp === total - cps.length && !this.finalLapAnnounced && this.laps > 1) {
              this.finalLapAnnounced = true;
              this.events.push({ type: 'finalLap' });
            }
          }
          if (this.def.type === 'circuit' || this.def.type === 'sprint' || this.def.type === 'timeattack' || this.def.type === 'sunset' || this.def.type === 'drift') {
            // clean section bonus between checkpoints
            if (this.time - this.cleanSince > 6 && k > 0) this.addSkill('clean', 250, 'Clean section');
            this.cleanSince = this.time;
          }
        }
        if (r.nextCp >= total) {
          r.finished = true;
          r.finishMs = ms;
          this.assignStop(r);
          if (r === this.player) this.finishPlayer();
        }
      }
    }
    // wrong way (player only)
    if (r === this.player && car.speed > 4) {
      const road = t.pointAt(i).heading;
      const err = Math.abs(wrapAngle(Math.atan2(car.vx, car.vz) - road));
      this.wrongWayTime = err > 2.1 ? this.wrongWayTime + DT : 0;
      if (this.wrongWayTime > 1.5 && this.wrongWayTime - DT <= 1.5) this.events.push({ type: 'wrongWay' });
    }
  }

  private finishPlayer() {
    if (this.state === 'finished') return;
    const p = this.player;
    if (!p.finished) { p.finished = true; p.finishMs = this.time * 1000; }
    this.assignStop(p);
    this.bankChain();
    this.state = 'finished';
    this.updatePositions();
    this.racers.filter((r) => r.finished).sort((a, b) => a.finishMs - b.finishMs).forEach((r, k) => { r.position = k + 1; });
    const done = this.racers.filter((r) => r.finished).length;
    this.racers.filter((r) => !r.finished).sort((a, b) => b.progress - a.progress).forEach((r, k) => { r.position = done + k + 1; });
    this.events.push({ type: 'finish', position: p.position, ms: p.finishMs });
  }

  /** Open routes with a run-off: a finished car's own spot to stop at. Spots go by finishing order,
   *  the first finisher furthest down the run-off, each later car behind: 10 m apart in a lane, and
   *  13 m from the player's either side, so the results camera's orbit stays clear. The lane is the
   *  side the car crossed on, split left/right for a photo finish, or the emptier one when nobody is
   *  near. */
  private assignStop(r: Racer) {
    const t = this.track, ro = t.def.runoff;
    if (t.closed && r === this.player && !this.coolDown) {
      const cool = new AIDriver(r.car, t, { ...PILOT, drift: 0 });
      cool.pace = 0.7;
      cool.cooling = true;
      cool.useGates = false;
      this.coolDown = cool;
    }
    if (r.stop || t.closed || !ro) return;
    const car = r.car;
    const sLine = t.sAt(t.finishIndex);
    const sCar = alongS(t, car);
    const plan = lerp(STOP.plan, STOP.planWet, clamp(this.weather.wet, 0, 1));
    let spot: number, lane: number;
    if (sCar < sLine - 4) {
      // the sun set before the line: stop on the road ahead, in the lane it is in
      lane = car.lat >= 0 ? 1 : -1;
      // (never past the run-off's last parking spot: the road is closed beyond it, see roadEnd.ts)
      spot = Math.min(sCar + (car.speed * car.speed) / (2 * plan) + 20, sLine + ro.stopAt);
    } else {
      const first = sLine + ro.stopAt;
      const spotIn = (ln: number) => {
        let sp = first;
        for (const o of this.racers) {
          if (!o.stop || o === r) continue;
          const sep = o === this.player || r === this.player ? STOP.playerGap : Math.sign(o.stop.spot.lane) === ln ? STOP.gap : 0;
          if (sep) sp = Math.min(sp, o.stop.spot.s - sep);
        }
        return sp;
      };
      const own = car.lat >= 0 ? 1 : -1;
      lane = own;
      // a car alongside (within 9 m along the road, a photo finish): the one on the left takes the
      // left lane and the one on the right the right lane, so neither crosses the other
      let dBeside = 9, beside = 0;
      for (const o of this.racers) {
        if (o === r) continue;
        const d = Math.abs(alongS(t, o.car) - sCar);
        if (d < dBeside) { dBeside = d; beside = o.car.lat > car.lat ? -1 : 1; }
      }
      if (beside) lane = beside;
      else {
        const near = this.racers.some((o) => o !== r && Math.abs(alongS(t, o.car) - sCar) < 40);
        // (a fast car keeps its side: crossing the road at speed is a long lane change)
        if (!near && car.speed < STOP.farLaneBelow && spotIn(-own) > spotIn(own) + 0.5) lane = -own;
      }
      spot = spotIn(lane);
    }
    r.stop = new FinishStop(car, t, { s: spot, lane: lane * STOP.lane }, this.weather.wet);
    if (r.ai) this.dropGate(r);
  }

  /** A stopping car shoved well off the asphalt or into the water, stuck (throttle on and going
   *  nowhere) or at rest facing back along the road, for 3 s, goes back to its spot. */
  private keepOnRunoff(r: Racer, dt: number) {
    const stop = r.stop!, car = r.car, t = this.track;
    const off = Math.abs(car.lat) > t.halfW[car.index] + 3 || car.surface === 'water' || stop.stuck > 0.5 || stop.restingBackwards;
    stop.lost = off ? stop.lost + dt : 0;
    if (stop.lost < 3) return;
    stop.lost = 0;
    car.placeOnRoad(Math.round(stop.spot.s / t.ds), stop.spot.lane, 0);
    stop.placed();
    r.lastIndex = car.index;
  }

  private updatePositions() {
    const sorted = [...this.racers].sort((a, b) => {
      if (a.finished && b.finished) return a.finishMs - b.finishMs;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    sorted.forEach((r, k) => {
      const pos = k + 1;
      if (r !== this.player || this.state !== 'racing' || this.racers.length < 2) { r.position = pos; return; }
      // the player's position changes only once it has held for a moment
      if (pos === r.position) { this.pendingPos = 0; return; }
      if (pos !== this.pendingPos) { this.pendingPos = pos; this.pendingSince = this.time; return; }
      if (this.time - this.pendingSince < 0.6) return;
      this.events.push({ type: 'position', from: r.position, to: pos });
      if (pos < r.position) this.addSkill('overtake', 150, 'Overtake');
      r.position = pos;
      this.pendingPos = 0;
    });
  }

  /** Respawn a racer on the road behind its progress, centred and moving. */
  respawn(r: Racer) {
    const t = this.track;
    let i = t.idx(r.lastIndex - 3);
    // never inside a glide shortcut. In its first half: back on the road before the gate. Past
    // its middle (late in a glide), or just down from a flight past the lip: on the first road
    // sample after the shortcut, so a car that comes down late keeps the detour the glide skipped
    const g = t.shortcutAt(i);
    if (g) {
      const span = t.forward(g.launch, g.land), past = t.delta(g.launch, i);
      const landed = !r.car.glideGate && r.car.sinceFlight < LANDED_S && past > 0;
      if (past > span / 2 || landed) i = t.idx(g.land + 7);
      else {
        let guard = 0;
        while (t.inShortcut(i) && guard++ < 400) i = t.idx(i - 1);
      }
    }
    const speed = clamp(r.car.speed * 0.5, 12, 30);
    r.car.placeOnRoad(i, 0, r.finished ? 0 : speed);
    r.lastIndex = i;
    r.ghostTimer = 2.5;
    if (r.ai) this.dropGate(r);
    if (r === this.player) {
      this.events.push({ type: 'respawn' });
      this.loseChain();
    }
  }

  // ---------- car to car ----------
  private collideCars() {
    const rs = this.racers;
    for (let a = 0; a < rs.length; a++) for (let b = a + 1; b < rs.length; b++) {
      const A = rs[a], B = rs[b];
      if (A.ghostTimer > 0 || B.ghostTimer > 0) continue;
      const ca = A.car, cb = B.car;
      const dx0 = cb.x - ca.x, dz0 = cb.z - ca.z;
      if (dx0 * dx0 + dz0 * dz0 > 64 || Math.abs(ca.y - cb.y) > 2) continue;
      if (soft(ca) || soft(cb)) { this.nudgeApart(A, B); continue; }
      // two circles per car
      for (const oa of [1, -1]) for (const ob of [1, -1]) {
        const la = ca.def.length * 0.26 * oa, lb = cb.def.length * 0.26 * ob;
        const ax = ca.x + Math.sin(ca.heading) * la, az = ca.z + Math.cos(ca.heading) * la;
        const bx = cb.x + Math.sin(cb.heading) * lb, bz = cb.z + Math.cos(cb.heading) * lb;
        const ra = ca.def.width * 0.5, rb = cb.def.width * 0.5;
        const dx = bx - ax, dz = bz - az;
        const d = Math.hypot(dx, dz);
        if (d >= ra + rb || d < 1e-4) continue;
        const nx = dx / d, nz = dz / d;
        const pen = ra + rb - d;
        // fair play: a rival playing fair takes the knock, and the player's car isn't turned
        const fairA = A === this.player && B.tune.fair, fairB = B === this.player && A.tune.fair;
        const ma = ca.mass * (fairA ? 3 : 1), mb = cb.mass * (fairB ? 3 : 1);
        const wa = mb / (ma + mb), wb = ma / (ma + mb);
        ca.x -= nx * pen * wa; ca.z -= nz * pen * wa;
        cb.x += nx * pen * wb; cb.z += nz * pen * wb;
        // past the line, tell both cars the push was ours, not the ground rising (a rival nudging a
        // stopped car into a hillside threw it into the sky); before it, racing is left exactly as it was
        if (A.finished || B.finished) { ca.movedBy(); cb.movedBy(); }
        const rel = (cb.vx - ca.vx) * nx + (cb.vz - ca.vz) * nz;
        if (rel < 0) {
          const j = (-(1 + 0.25) * rel) / (1 / ma + 1 / mb);
          ca.vx -= (j / ma) * nx; ca.vz -= (j / ma) * nz;
          cb.vx += (j / mb) * nx; cb.vz += (j / mb) * nz;
          // a little yaw from off-centre hits
          if (!fairA) ca.yawRate += oa * rel * 0.02;
          if (!fairB) cb.yawRate -= ob * rel * 0.02;
          const s = -rel;
          if (s > 2) {
            const who = A === this.player ? B.id : B === this.player ? A.id : '';
            if (who) {
              this.events.push({ type: 'impact', speed: s, racer: who });
              if (s > 4) this.loseChain();
              this.cleanSince = this.time;
            }
          }
        }
      }
    }
  }

  /** Two cars touching in the air (or just landed): no takedowns. They only slide apart
   *  sideways, across the flying car's line (or the road), with no knock, spin, impact or lost
   *  chain, and a wing that's out widens its car to the wing's tips. */
  private nudgeApart(A: Racer, B: Racer) {
    const ca = A.car, cb = B.car;
    const ref = ca.glideGate ? ca : cb.glideGate ? cb : ca;
    const g = ref.glideGate;
    let sx: number, sz: number;
    if (g && ref.glideGateIndex < FLIGHT_LINE) { sx = -(g.target[2] - g.start[2]) / g.span; sz = (g.target[0] - g.start[0]) / g.span; }
    else { sx = this.track.rx[ref.index]; sz = this.track.rz[ref.index]; }
    const dx = cb.x - ca.x, dz = cb.z - ca.z;
    // forward along the same axis: (sz, -sx)
    if (Math.abs(dx * sz - dz * sx) >= (ca.def.length + cb.def.length) * 0.5) return;
    const side = dx * sx + dz * sz;
    const half = (c: Vehicle) => lerp(c.def.width * 0.5, Math.max(c.def.width * 0.5, FLY.wingHalfSpan), c.wingDeploy);
    const pen = half(ca) + half(cb) - Math.abs(side);
    if (pen <= 0) return;
    const sg = side < 0 ? -1 : 1;
    // as on the ground, a rival playing fair gives way to the player
    const fairA = A === this.player && B.tune.fair, fairB = B === this.player && A.tune.fair;
    const ma = ca.mass * (fairA ? 3 : 1), mb = cb.mass * (fairB ? 3 : 1);
    const wa = mb / (ma + mb), wb = ma / (ma + mb);
    ca.x -= sx * sg * pen * wa; ca.z -= sz * sg * pen * wa;
    cb.x += sx * sg * pen * wb; cb.z += sz * sg * pen * wb;
    ca.movedBy(); cb.movedBy();
  }

  // ---------- skills, meter ----------
  private addSkill(kind: SkillKind, points: number, label: string) {
    if (this.state !== 'racing') return;
    this.chain += Math.round(points * this.mult);
    this.chainTimer = CHAIN_TIME;
    this.mult = Math.min(5, this.mult + (kind === 'drift' ? 0.02 : 0.25));
    this.events.push({ type: 'skill', kind, points: Math.round(points), label });
  }

  private bankChain() {
    if (this.chain > 0) {
      this.score += this.chain;
      this.events.push({ type: 'chainBanked', points: this.chain });
    }
    this.chain = 0;
    this.mult = 1;
  }

  private loseChain() {
    if (this.chain > 0) this.events.push({ type: 'chainLost', points: this.chain });
    this.chain = 0;
    this.mult = 1;
    this.chainTimer = 0;
  }

  private skills(dt: number) {
    const car = this.player.car;
    if (this.state !== 'racing') return;
    const ev = car.events;
    const speed = car.speed;
    // wall hits break the chain
    if (ev.impact > 4) {
      this.events.push({ type: 'impact', speed: ev.impact, racer: 'wall' });
      this.loseChain();
      this.cleanSince = this.time;
    } else if (ev.impact > 1.5) this.cleanSince = this.time;
    // drift zones: announced on the way in and out
    const zone = this.track.zoneAt[car.index];
    if (zone !== this.zone) {
      this.events.push({ type: 'driftZone', on: zone >= 0, name: this.track.zones[zone >= 0 ? zone : this.zone]?.name ?? '' });
      this.zone = zone;
    }
    // drift: the same chunks with or without a zone, each with its zone share added once more
    if (car.drifting && speed > 12) {
      const pts = car.driftAngle * 57.3 * speed * dt * 0.9;
      this.driftAccum += pts;
      if (zone >= 0) this.zoneBonus += pts * (DRIFT_ZONE_MULT - 1);
      if (this.driftAccum > 120) { this.addSkill('drift', this.driftAccum + this.zoneBonus, 'Drift'); this.driftAccum = 0; this.zoneBonus = 0; }
    } else if (this.driftAccum > 0) {
      if (this.driftAccum > 30) this.addSkill('drift', this.driftAccum + this.zoneBonus, 'Drift');
      this.driftAccum = 0;
      this.zoneBonus = 0;
    }
    // the boost bar: only drifting on the ground fills it
    this.meter = Math.min(1, this.meter + driftFill(car, dt));
    // airtime (not the glide, which pays on landing)
    if (car.airborne && !car.glideGate && car.airTime > 0.35) {
      this.airAccum += speed * dt * 2;
    } else if (this.airAccum > 0) {
      this.addSkill('air', this.airAccum, 'Airtime');
      this.airAccum = 0;
    }
    // near misses and slipstream
    let slip = false;
    for (const o of this.racers) {
      if (o === this.player) continue;
      const oc = o.car;
      const dx = oc.x - car.x, dz = oc.z - car.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > 900) continue;
      const sinH = Math.sin(car.heading), cosH = Math.cos(car.heading);
      const f = dx * sinH + dz * cosH, side = -dx * cosH + dz * sinH;
      if (f > 3 && f < 22 && Math.abs(side) < 1.8 && speed > 25) slip = true;
      const cd = this.nearMissCd.get(o.id) ?? 0;
      if (Math.abs(f) < 2.5 && Math.abs(side) > 1.9 && Math.abs(side) < 3.1 && speed > 22 && Math.abs(speed - oc.speed) > 3 && this.time > cd) {
        this.nearMissCd.set(o.id, this.time + 4);
        this.addSkill('nearMiss', 300, 'Near miss');
      }
    }
    if (slip) {
      this.slipTime += dt;
      if (this.slipTime > 1.2) { this.addSkill('slipstream', 120, 'Slipstream'); this.slipTime = 0.2; }
    } else this.slipTime = 0;
    // flight results (the burst itself is the car's: Vehicle.glideStep)
    if (ev.glideEnd) {
      const clean = ev.glideEnd === 1;
      this.events.push({ type: 'glideEnd', clean, rescued: ev.glideEnd === 3 });
      if (clean && ev.perfect) this.addSkill('landing', 1500, 'Perfect landing');
      else if (clean) this.addSkill('landing', 1000, 'Clean landing');
    }
    for (let k = 0; k < ev.ring; k++) this.addSkill('ring', 300, 'Ring');
    // chain timeout banks it
    if (this.chainTimer > 0) {
      this.chainTimer -= dt;
      if (this.chainTimer <= 0) this.bankChain();
    }
    if (this.meter >= 1 && !this.boostFullAnnounced) {
      this.boostFullAnnounced = true;
      this.events.push({ type: 'boostFull' });
    }
    if (this.meter < 0.95) this.boostFullAnnounced = false;
  }

  /** Rivals fill their own boost bars exactly as the player does, by drifting (on to their own
   *  finish); a landed or failed glide frees the gate. */
  private rivalWings(dt: number) {
    if (this.state === 'countdown') return;
    for (const r of this.racers) {
      if (!r.ai) continue;
      const c = r.car;
      if (c.events.glideEnd) this.dropGate(r);
      if (r.finished || c.glideGate) continue;
      r.wing = Math.min(1, r.wing + driftFill(c, dt));
    }
  }

  /** Every car's flight results: a landing (clean, perfect or rescued, with its time in the air
   *  and distance) and each ring it flies through. */
  private flightEvents() {
    for (const r of this.racers) {
      const ev = r.car.events;
      if (ev.glideEnd) this.events.push({ type: 'land', racer: r.id, clean: ev.glideEnd === 1, perfect: ev.glideEnd === 1 && ev.perfect, rescued: ev.glideEnd === 3, air: ev.air, dist: ev.dist });
      if (ev.ring) this.events.push({ type: 'ring', racer: r.id, count: r.car.ringCount });
    }
  }

  /** A car leaving a ramp's launch window airborne at RAMP.wingSpeed or more, travelling down
   *  the road (within about 45 degrees of it: a drift onto the ramp is fine, the wrong way isn't),
   *  flies: the race builds its flight line (every car, rivals too, and after the player's
   *  finish: ramps throw everyone). */
  private updateRamps() {
    if (this.state === 'countdown') return;
    const t = this.track, w = rampWindows(t);
    if (!w.ramps.length) return;
    for (const r of this.racers) {
      const c = r.car;
      if (r.stop || c.glideGate || !c.airborne || c.airTime >= 0.2 || c.speed < RAMP.wingSpeed) continue;
      const along = c.vx * t.tx[c.index] + c.vz * t.tz[c.index];
      if (along < RAMP.wingSpeed || along < 0.7 * Math.hypot(c.vx, c.vz)) continue;
      const k = w.at[c.index];
      if (k < 0 || (k === r.rampSite && Math.abs(r.progress - r.rampAt) < 200) || !onRamp(t, w, k, c.lat)) continue;
      const s = t.sAt(c.index) + t.project(c.x, c.z, c.index).f * t.ds;
      this.flights.push(rampLine(t, w.ramps[k], s, c));
      c.startFlight(this.flights.length - 1);
      r.rampSite = k;
      r.rampAt = r.progress;
      if (r.ai) this.dropGate(r);
      this.events.push({ type: 'launch', racer: r.id, via: 'ramp' });
      if (r === this.player) this.events.push({ type: 'glideStart' });
    }
  }

  private dropGate(r: Racer) {
    r.gate = -1;
    r.car.holoSolid = true;
  }

  /** Is the player on the run-up to gate gi (within range m of its lip) without having
   *  opened it? Then no rival may raise it. */
  private playerBlocks(gi: number, range: number) {
    if (this.gateLatched[gi] || this.player.finished) return false;
    const t = this.track;
    const car = this.player.car;
    const ahead = t.forward(car.index, t.gates[gi].launch) * t.ds;
    if (ahead < 0) return false;
    // Judged against the rival, not the player's distance alone: the kicker only rises for a
    // rival lined up within 90 m of the lip and drops as it launches, so a player who can't reach
    // the kicker until a margin after the rival leaves it is never in the way, however slow and
    // close behind the pack. RIVAL_CLEAR asks with a wider margin than RIVAL_YIELD, so a rival
    // lined up doesn't give the gate straight back.
    const spare = range === RIVAL_YIELD ? 1.5 : 3.5;
    // seconds until the player could be on the kicker, as if at least 20 m/s
    const reach = (ahead - GLIDE.kickLen) / Math.max(car.speed, 20);
    const lined = this.racers.filter((r) => r.ai && r.gate === gi && !r.car.glideGate && !r.finished);
    const rivals = lined.length ? lined : this.racers.filter((r) => r.ai && r.gate < 0 && !r.car.glideGate && !r.finished);
    for (const r of rivals) {
      const d = t.forward(r.car.index, t.gates[gi].launch) * t.ds;
      if (d > 170) continue; // too far out to line up for it
      if (reach < d / Math.max(r.car.speed, 10) + spare) return true;
    }
    return false;
  }

  /** A glide saves a rival several seconds: its tune's airWill says whether (and how often) it
   *  takes the gates. */
  private rivalMayGlide(r: Racer) {
    return r.tune.airWill > 0;
  }

  /** Hand rivals a gate on their way (gates are free; airWill decides), and take it back when
   *  they pass it, the player closes in, or the race ends. */
  private assignRivalGates() {
    const t = this.track;
    for (const r of this.racers) {
      if (!r.ai) continue;
      const c = r.car;
      if (c.glideGate) continue;
      if (r.gate >= 0) {
        const past = t.delta(t.gates[r.gate].launch, c.index) * t.ds;
        const flying = c.airborne && past >= -2 && past < 12;
        if (past > 12 || r.finished || this.state !== 'racing' || (!flying && this.playerBlocks(r.gate, RIVAL_YIELD))) this.dropGate(r);
        continue;
      }
      if (r.finished || this.state !== 'racing') continue;
      if (!this.rivalMayGlide(r)) continue;
      const ri = this.racers.indexOf(r);
      for (let gi = 0; gi < t.gates.length; gi++) {
        const ahead = t.forward(c.index, t.gates[gi].launch) * t.ds;
        // (a flocking rival takes it with the rest: no gap after the last glide, and no queue)
        const flock = r.tune.flock;
        if (ahead < 80 || ahead > 170 || (!flock && this.time - this.rivalGateAt[gi] < RIVAL_GATE_GAP) || this.playerBlocks(gi, RIVAL_CLEAR)) continue;
        // airWill: below 1 it takes a repeatable share of the gates (per racer, gate and lap)
        if (r.tune.airWill < 1 && roll(ri, gi, Math.max(0, r.lap)) >= r.tune.airWill) continue;
        if (!flock && this.racers.some((o) => o !== r && o.gate === gi && !o.car.glideGate)) continue; // one at a time
        r.gate = gi;
        c.holoSolid = false; // its holographic barrier lets it through once the gate rises
        break;
      }
    }
  }

  /** Does a rival lined up for gate gi want it raised now? Same speed and angle rules as
   *  the player's, judged on the last 90 m. */
  private rivalWants(gi: number) {
    const t = this.track, g = t.gates[gi];
    for (const r of this.racers) {
      if (!r.ai || r.gate !== gi || r.car.glideGate) continue;
      const c = r.car;
      const ahead = t.forward(c.index, g.launch) * t.ds;
      const onLip = c.airborne && t.delta(g.launch, c.index) >= -2;
      if (onLip) return true;
      if (ahead < 0 || ahead > 90) continue;
      if (c.speed < g.minSpeed + 2) continue;
      const travel = c.speed > 1 ? Math.atan2(c.vx, c.vz) : c.heading;
      if (Math.abs(wrapAngle(travel - g.bearing)) > GLIDE.maxHeadingError - 0.07) continue;
      if (Math.abs(c.lat - g.side * (g.latIn + g.latOut) * 0.5) > 3) continue;
      return true;
    }
    return false;
  }

  // ---------- wing gates ----------
  /** Why the gate in front of the player would refuse (null = it opens). */
  gateReason(gi: number): string | null {
    const car = this.player.car;
    const g = this.track.gates[gi];
    // speed and angle only matter on the final run-up (a hairpin before a gate is fine);
    // an open gate gets a little slack so it doesn't flicker at the threshold
    const near = this.track.forward(car.index, g.launch) * this.track.ds < 70;
    if (!near) return null;
    const open = this.gateLatched[gi];
    if (car.speed < g.minSpeed + (open ? 0 : 2)) return 'Too slow';
    // the direction of travel counts, so a drift onto the kicker is fine
    const travel = car.speed > 1 ? Math.atan2(car.vx, car.vz) : car.heading;
    const err = Math.abs(wrapAngle(travel - g.bearing));
    if (err > GLIDE.maxHeadingError - (open ? 0 : 0.07)) return 'Bad angle';
    return null;
  }

  private updateGates(dt: number) {
    const t = this.track;
    const car = this.player.car;
    this.assignRivalGates();
    t.gates.forEach((g, gi) => {
      const ahead = t.forward(car.index, g.launch) * t.ds;
      const approaching = ahead >= 0 && ahead < 220 && !this.player.finished;
      const onKicker = t.forward(g.kickFrom, car.index) >= 0 && t.forward(g.kickFrom, car.index) <= t.forward(g.kickFrom, g.launch) && car.lat * g.side > g.latIn - 1;
      let want = 0;
      if (approaching && this.state === 'racing' && !car.glideGate) {
        const reason = this.gateReason(gi);
        if (this.gateLatched[gi] && onKicker) want = 1;
        else want = reason === null ? 1 : 0;
        if (want === 1 && !this.gateLatched[gi]) {
          this.gateLatched[gi] = true;
          this.events.push({ type: 'gate', open: true });
        }
        if (want === 0 && this.gateLatched[gi] && !onKicker) {
          this.gateLatched[gi] = false;
          this.gateWarned[gi] = true; // this event is the warning
          this.events.push({ type: 'gate', open: false, reason: reason ?? undefined });
        }
        // a gate that refuses gets one warning per approach
        if (reason && ahead < 120 && !this.gateWarned[gi]) {
          this.gateWarned[gi] = true;
          this.events.push({ type: 'gate', open: false, reason });
        }
      } else {
        this.gateLatched[gi] = false;
        this.gateWarned[gi] = false;
      }
      if (car.glideGate === g) want = 1;
      if (want === 0 && this.state === 'racing' && this.rivalWants(gi)) want = 1;
      const cur = t.kickRaise[gi];
      t.kickRaise[gi] = clamp(cur + (want - cur) * Math.min(1, dt * 5) + (want > cur ? 1 : -1) * dt * 0.4, 0, 1);
      // leaving the lip of a raised kicker starts the glide
      if (!car.glideGate && car.airborne && car.airTime < 0.2 && t.kickRaise[gi] > 0.85 && this.gateLatched[gi]) {
        const d = t.delta(g.launch, car.index);
        if (d >= -2 && d <= 8) {
          car.startGlide(gi);
          // reported here: the glide starts after this step's events were gathered
          this.events.push({ type: 'glideStart' });
          this.events.push({ type: 'launch', racer: this.player.id, via: 'gate' });
          this.gateLatched[gi] = false;
        }
      }
      // and the same for a rival cleared for this gate
      for (const r of this.racers) {
        const rc = r.car;
        if (!r.ai || r.gate !== gi || rc.glideGate || !rc.airborne || rc.airTime >= 0.2 || t.kickRaise[gi] <= 0.85) continue;
        const d = t.delta(g.launch, rc.index);
        if (d >= -2 && d <= 8) {
          rc.startGlide(gi);
          this.rivalGateAt[gi] = this.time;
          this.events.push({ type: 'launch', racer: r.id, via: 'gate' });
        }
      }
    });
  }

  // ---------- rewind ----------
  private pushSnapshot() {
    this.snaps.push({
      t: this.time,
      cars: this.racers.map((r) => r.car.snapshot()),
      racers: this.racers.map((r) => ({ progress: r.progress, lap: r.lap, nextCp: r.nextCp, lastIndex: r.lastIndex, finished: r.finished, finishMs: r.finishMs, wing: r.wing, gate: r.gate, rampSite: r.rampSite, rampAt: r.rampAt })),
      meter: this.meter, raise: [...this.track.kickRaise], latched: [...this.gateLatched], warned: [...this.gateWarned],
      score: this.score, chain: this.chain, mult: this.mult,
      zone: this.zone,
    });
    if (this.snaps.length > 120) this.snaps.shift(); // 6 s at 20 Hz
  }

  /** Step the rewind back by dt of race time. Returns false when the buffer is empty. */
  rewindStep(dt: number): boolean {
    if (this.state !== 'racing' || this.snaps.length < 2) return false;
    if (!this.rewinding) this.rewindsUsed++;
    this.rewinding = true;
    const target = this.time - dt;
    while (this.snaps.length > 1 && this.snaps[this.snaps.length - 1].t > target) this.snaps.pop();
    const s = this.snaps[this.snaps.length - 1];
    this.time = s.t;
    this.racers.forEach((r, k) => {
      r.car.restore(s.cars[k]);
      Object.assign(r, s.racers[k]);
      if (r.ai) r.car.holoSolid = r.gate < 0 && !r.car.glideGate;
      // a rival made unfinished again races on; one still finished starts its stop afresh
      // (the snapshot doesn't hold the stop's brake ramp)
      if (!r.finished) r.stop = undefined;
      if (r === this.player && !r.finished) this.coolDown = null;
      else if (r.stop) r.stop = new FinishStop(r.car, this.track, r.stop.spot, this.weather.wet);
    });
    this.meter = s.meter;
    this.track.kickRaise.set(s.raise);
    // a gate opened on the run-up stays open (a closed one needs 2 m/s more to open again)
    this.gateLatched = [...s.latched];
    this.gateWarned = [...s.warned];
    this.score = s.score; this.chain = s.chain; this.mult = s.mult;
    this.zone = s.zone; // so a rewind inside a drift zone doesn't announce it again
    // the ghost recording and the replay follow the rewind
    while (this.ghost.length && this.ghost[this.ghost.length - 1].t > this.time) this.ghost.pop();
    this.tape?.truncate(this.time);
    return this.snaps.length > 1;
  }

  endRewind() {
    this.rewinding = false;
  }

  // ---------- ghost recording ----------
  private updateGhost(dt: number) {
    if (this.state !== 'racing') return;
    this.ghostTimer += dt;
    if (this.ghostTimer < 0.05) return;
    this.ghostTimer = 0;
    const c = this.player.car;
    this.ghost.push({ t: this.time, x: c.x, y: c.y, z: c.z, h: c.heading, p: c.pitch, r: c.roll, s: c.steer, w: c.wingDeploy });
  }

  /** Medal for the player's result: 0 none, 1 bronze, 2 silver, 3 gold, 4 zenith. */
  medal(): number {
    const p = this.player;
    const tg = this.def.targets;
    if (this.def.type === 'drift') {
      const s = this.score;
      return s >= tg[3] ? 4 : s >= tg[2] ? 3 : s >= tg[1] ? 2 : s >= tg[0] ? 1 : 0;
    }
    if (this.def.type === 'sunset' && this.sunsetHit) return 0;
    if (this.def.type === 'timeattack' || this.def.type === 'sunset') {
      const ms = p.finishMs;
      return ms <= tg[3] ? 4 : ms <= tg[2] ? 3 : ms <= tg[1] ? 2 : ms <= tg[0] ? 1 : 0;
    }
    // races: position for bronze to gold, zenith = win under the zenith time
    if (p.position === 1) return p.finishMs <= tg[3] ? 4 : 3;
    return p.position === 2 ? 2 : p.position === 3 ? 1 : 0;
  }
}
