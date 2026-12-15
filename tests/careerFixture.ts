// Career races run headless for the career tests: the real Race, the real rivals and the player's
// car driven by an AI "player" of a chosen standard. Route-agnostic: races come from careerRaces().

import { Race, type EventDef, type RaceEvent, type Racer } from '../src/game/race';
import { Track } from '../src/world/track';
import { ROUTES } from '../src/world/routes';
import { AIDriver, BOOST_DRIFT, PILOT, type AIStyle } from '../src/game/ai';
import { DT } from '../src/car/physics';
import { mulberry32 } from '../src/core/rng';
import { defaultCarSetup } from '../src/core/save';
import { playerCar, rivalsFor } from '../src/game/roster';
import { CARS } from '../src/car/carDefs';
import { addGrid } from '../src/game/demo';
import { startingBar } from '../src/game/careerRules';

/** The proxies' drift. Drifting fills the Nitro bar, and rivals drift to fill theirs, so the proxies
 *  drift as keenly as a rival that boosts (otherwise "the pilot wins" fails for the wrong reason).
 *  The career's paces (RACE_PACE, the bands) are fitted with these proxies. */
export const PROXY_DRIFT = BOOST_DRIFT;

/** AI stand-ins for players of every standard. */
export function proxies(drift = PROXY_DRIFT): Record<'pilot' | 'avg' | 'weak' | 'awful', AIStyle> {
  return {
    pilot: { ...PILOT, drift },
    avg: { id: 'avg', name: 'Avg', skill: 0.55, aggression: 0.4, line: 0.8, consistency: 0.85, drift },
    weak: { id: 'weak', name: 'Weak', skill: 0.25, aggression: 0.3, line: 0.6, consistency: 0.7, drift },
    awful: { id: 'awful', name: 'Awful', skill: 0, aggression: 0.2, line: 0.3, consistency: 0.4, drift },
  };
}

const tracks = new Map<string, Track>();
export function trackFor(route: string) {
  let t = tracks.get(route);
  if (!t) tracks.set(route, (t = new Track(ROUTES[route]())));
  return t;
}

export interface RunOptions {
  careerIndex: number;
  seed: number;
  /** the player proxy held to this share of its target speed */
  slow?: number;
  /** the player stops driving at this race time (s) */
  afkAt?: number;
  difficulty?: Race['difficulty'];
  /** simulated seconds before giving up */
  maxS?: number;
  /** the player proxy takes the wing gates (as the game's test pilot does) */
  gates?: boolean;
  /** called after every step */
  onStep?: (race: Race, events: readonly RaceEvent[]) => void;
}

export interface RunResult {
  race: Race;
  position: number;
  /** finishing times by racer id (ms; 0 = not finished) */
  times: Record<string, number>;
  respawns: number;
}

/** A career race with the field the game would give it, the player driven by `driver`. */
export function careerRun(def: EventDef, driver: AIStyle, o: RunOptions): RunResult {
  const random = Math.random;
  Math.random = mulberry32(o.seed);
  try {
    const track = trackFor(def.route);
    const race = new Race(def, track);
    race.careerIndex = o.careerIndex;
    race.difficulty = o.difficulty ?? 'normal';
    race.meter = startingBar(o.careerIndex);
    const car = playerCar(CARS.map((c) => c.id), 'albatross', def.classes).id;
    const player = addGrid(race, rivalsFor(def), car, defaultCarSetup());
    const pilot = new AIDriver(player.car, track, driver);
    pilot.pace = o.slow ?? 1;
    pilot.useGates = o.gates ?? false;
    player.car.holoSolid = false;
    race.autopilot = pilot;
    const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
    let respawns = 0;
    const maxS = o.maxS ?? 600;
    for (let n = 0; n < maxS / DT; n++) {
      race.autopilot = o.afkAt !== undefined && race.time > o.afkAt ? null : pilot;
      race.step(idle);
      for (const e of race.events) if (e.type === 'respawn') respawns++;
      o.onStep?.(race, race.events);
      if (race.racers.every((r) => r.finished)) break;
    }
    const times: Record<string, number> = {};
    for (const r of race.racers) times[r.id] = r.finished ? r.finishMs : 0;
    return { race, position: player.position, times, respawns };
  } finally {
    Math.random = random;
  }
}

/** Put a racer on an open route at road sample i (progress and checkpoints to match). */
export function placeOnOpenRoute(race: Race, r: Racer, i: number, lat: number, speed: number) {
  const t = race.track;
  r.car.placeOnRoad(i, lat, speed);
  r.lastIndex = r.car.index;
  r.progress = t.sAt(Math.min(r.lastIndex, t.raceEnd)) - t.sAt(t.startIndex);
  r.nextCp = t.checkpoints.filter((cp) => t.sAt(cp) - t.sAt(t.startIndex) <= r.progress).length;
}
