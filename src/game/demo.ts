// The perfect run: after three losses on one event, the game offers to show it won. The race is
// simulated ahead of time (in chunks, a few milliseconds a frame) with the player's own car driven by
// the AI at its best, then played back with the replay player. Nothing is scored or saved.
//
// It shares the live race's track and Math.random, so each chunk installs the run's own random
// generator and its own kicker heights, and puts the live ones back afterwards.

import { Race, type EventDef, type Racer } from './race';
import { AIDriver, type AIStyle } from './ai';
import type { Track } from '../world/track';
import type { DriveInput } from '../core/input';
import { CAR_BY_ID } from '../car/carDefs';
import { defaultCarSetup, type CarSetup } from '../core/save';
import { mulberry32 } from '../core/rng';
import { RIVAL_BY_ID, rivalCar } from './roster';
import { isWin } from './careerRules';

export const PERFECT: AIStyle = { id: 'perfect', name: 'Perfect run', skill: 1, aggression: 0.5, line: 1, consistency: 1, drift: 0.6 };

/** The perfect driver's pace on each try. A try that doesn't win, or respawns (a perfect run never
 *  needs one), is raced again at the next; each try goes on with the run's own random numbers, so it
 *  is a new race too. */
export const DEMO_PACE = [1.03, 1.06, 1.03];

/** The seed of an event's perfect run: the same run every time it is watched. */
export function demoSeed(eventId: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < eventId.length; i++) h = Math.imul(h ^ eventId.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/** How long the replay player stays on the run's last frame before going back to the results (s). */
export const DEMO_LINGER = 1.5;

/** How long the run goes on after the player's finish (s), so the replay shows the line. */
const AFTER_FINISH = 6;
/** A run that hasn't finished by then is given up (s of race time). */
const MAX_TIME = 30 * 60;

const IDLE: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };

/**
 * Put a race's grid together the way the game does: the rivals in order (each in a car of the
 * player's class), then the player. Every race, the demo and the tools build it here, so the
 * racers are always in the same order.
 */
export function addGrid(race: Race, rivals: string[], carId: string, setup: CarSetup, name = 'You'): Racer {
  const def = race.def, cls = CAR_BY_ID[carId].cls;
  rivals.forEach((id, k) => {
    const r = RIVAL_BY_ID[id];
    race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, cls)], defaultCarSetup(r.colour), r.colour, r.style, k);
  });
  return race.addRacer('player', name, CAR_BY_ID[carId], setup, setup.paint, null, rivals.length);
}

/** Did this finished race beat the event: P1, the sun beaten, or Gold? */
export function raceWon(race: Race): boolean {
  const p = race.player;
  if (!p.finished) return false;
  return isWin(race.def.type, { medal: race.medal(), position: p.position, bestMs: p.finishMs, bestScore: race.score, plays: 1 });
}

export interface DemoOptions {
  careerIndex: number;
  difficulty: Race['difficulty'];
  /** the starting boost (the first career race starts with some) */
  meter?: number;
}

export interface DemoRunner {
  /** Simulate up to n more steps; true once the run is over. */
  step(n: number): boolean;
  /** the run so far (the second try's, if the first fell short) */
  race: Race;
  /** 0..1, for the "Preparing" overlay */
  progress: number;
  /** finished and won, with no respawn */
  success: boolean;
  /** the player's respawns in the run shown */
  respawns: number;
}

/** A perfect run of one event, raced against the live race's rivals in the live race's order. */
export function demoRunner(def: EventDef, track: Track, rivals: string[], carId: string, setup: CarSetup, seed: number, opts: DemoOptions): DemoRunner {
  const rng = mulberry32(seed);
  const kick = new Float32Array(track.kickRaise.length);
  let attempt = 0, race!: Race, done = false, success = false, respawns = 0, finishedAt = -1;

  /** Run fn with this run's random numbers and kicker heights, then put the live ones back. */
  const scoped = <T>(fn: () => T): T => {
    const random = Math.random, raise = track.kickRaise;
    Math.random = rng;
    track.kickRaise = kick;
    try { return fn(); } finally { Math.random = random; track.kickRaise = raise; }
  };

  const build = () => {
    race = new Race(def, track);
    race.demo = true;
    race.careerIndex = opts.careerIndex;
    race.difficulty = opts.difficulty;
    if (opts.meter !== undefined) race.meter = opts.meter;
    const player = addGrid(race, rivals, carId, setup);
    const pilot = new AIDriver(player.car, track, PERFECT);
    pilot.pace = DEMO_PACE[attempt];
    pilot.useGates = true;
    race.autopilot = pilot;
    player.car.holoSolid = false;
    respawns = 0;
    finishedAt = -1;
  };
  scoped(build);

  const runner: DemoRunner = {
    get race() { return race; },
    get progress() {
      if (done) return 1;
      // each try takes the bar a share of the way that is left
      const p = Math.min(0.99, race.player.progress / race.totalLength), left = 0.5 ** attempt;
      return 1 - left + left * (attempt + 1 < DEMO_PACE.length ? 0.5 : 1) * p;
    },
    get success() { return success; },
    get respawns() { return respawns; },
    step(n: number) {
      if (done) return true;
      return scoped(() => {
        for (let k = 0; k < n && !done; k++) {
          race.step(IDLE);
          for (const e of race.events) if (e.type === 'respawn') respawns++;
          const p = race.player;
          if (p.finished && finishedAt < 0) finishedAt = race.time;
          const over = (finishedAt >= 0 && (race.time - finishedAt >= AFTER_FINISH || race.racers.every((r) => r.finished)))
            || race.time > MAX_TIME;
          if (!over) continue;
          success = raceWon(race) && respawns === 0;
          if (success || attempt + 1 >= DEMO_PACE.length) { done = true; break; }
          attempt++;
          build();
        }
        return done;
      });
    },
  } as DemoRunner;
  return runner;
}
