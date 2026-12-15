import { describe, it, expect } from 'vitest';
import { careerRun, trackFor } from './careerFixture';
import { careerRaces } from '../src/game/careerRules';
import { PILOT } from '../src/game/ai';
import { routePlacements } from '../src/world/placements';

// Career race 1 in normal play, whole races: the test pilot drives the player as the game's
// autopilot does (PILOT, Normal, the career's starting boost), against the event's own seeded
// field. On every seed it keeps the first race's promise (GAMEPLAY.md 11.5): a boost before 10 s, a
// flight off the early kicker before 40 s, and a glide from every wing gate on the route (on Golden
// Gates, the Koi Garden), with no respawn. Route-agnostic: whichever event opens the career.

const SEEDS = [3, 7, 11, 18, 29];
const def = careerRaces()[0];

describe(`career race 1 (${def.id}): the first race's promise, in normal play`, () => {
  const track = trackFor(def.route);
  const kicker = routePlacements(track.def).ramps.find((r) => r.kind === 'kicker');

  it('has a kicker 150–600 m after the start', () => {
    expect(kicker, 'no kicker on the first race\'s route').toBeDefined();
    const at = kicker!.s - (track.closed ? 0 : track.sAt(track.startIndex));
    expect(at).toBeGreaterThanOrEqual(150);
    expect(at).toBeLessThanOrEqual(600);
  });

  for (const seed of SEEDS) {
    it(`seed ${seed}: boosts, flies the kicker and glides every gate`, () => {
      let boostAt = Infinity, flyAt = Infinity;
      const glides: number[] = [];
      const run = careerRun(def, PILOT, {
        careerIndex: 0, seed, gates: true,
        onStep: (race, events) => {
          for (const e of events) {
            if (e.type === 'boostOn') boostAt = Math.min(boostAt, race.time);
            if (e.type === 'launch' && e.racer === 'player') {
              if (e.via === 'ramp') flyAt = Math.min(flyAt, race.time);
              else if (race.player.car.glideGate) glides.push(race.player.car.glideGateIndex);
            }
          }
        },
      });
      expect(run.race.player.finished, 'finished').toBe(true);
      expect(run.respawns, 'respawns').toBe(0);
      expect(boostAt, 'first boost (s)').toBeLessThan(10);
      expect(flyAt, 'first ramp flight (s)').toBeLessThan(40);
      // a glide from each gate on every lap
      const laps = track.closed ? def.laps : 1;
      expect(glides.length, `glides (gates ${glides.join(', ')})`).toBe(track.gates.length * laps);
      track.gates.forEach((_, g) => expect(glides.filter((x) => x === g).length, `gate ${g}`).toBe(laps));
    }, 240_000);
  }
});
