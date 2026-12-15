import { describe, it, expect } from 'vitest';
import { AIDriver, PILOT, landingCap } from '../src/game/ai';
import { DIVE_MAX_SPEED, DT } from '../src/car/physics';
import { Race } from '../src/game/race';
import { Track } from '../src/world/track';
import { ROUTES } from '../src/world/routes';
import { mulberry32 } from '../src/core/rng';
import { STARTER_CAR } from '../src/game/gameplay';
import { addGrid } from '../src/game/demo';
import { registerTimeTrials, timeTrials, ttSetup } from '../src/game/timeTrial';
import { trackFor } from './careerFixture';

// A rival (and the test pilot) dives a wing gate only up to the fastest landing its road can take:
// a crest just past the landing would throw a faster car into a plain hop, where it can neither
// steer nor brake while the road bends away (Bay City's Fogline, whose second gate lands 30 m
// before Fort Hill Steps' first crest).

registerTimeTrials();
const IDLE = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };

describe("a rival's gate dive", () => {
  it('stops short of a speed a crest past the landing would throw off the road', () => {
    const fog = trackFor('baycity-fogline');
    expect(landingCap(fog, fog.gates[1].land)).toBeLessThan(45);
    // with no crest in reach, the dive runs to its top speed
    const jp = trackFor('japan-gates');
    expect(landingCap(jp, jp.gates[0].land)).toBeGreaterThan(DIVE_MAX_SPEED);
  });

  it('a listed crest flies its own ramp flight, so it never caps a landing', () => {
    const def = ROUTES['baycity-fogline']();
    const t = new Track({ ...def, ramps: [...(def.ramps ?? []), { s: 2584, kind: 'crest' }] });
    expect(landingCap(t, t.gates[1].land)).toBeGreaterThan(landingCap(trackFor('baycity-fogline'), t.gates[1].land) + 10);
  });

  it("the time trial's pilot flies both of Fogline's gates and lands them on the road", () => {
    const def = timeTrials().find((d) => d.route === 'baycity-fogline')!;
    const random = Math.random;
    Math.random = mulberry32(1);
    try {
      const track = trackFor(def.route);
      const race = new Race(def, track);
      race.timeTrial = true;
      const player = addGrid(race, [], STARTER_CAR, ttSetup());
      const pilot = new AIDriver(player.car, track, PILOT);
      pilot.useGates = true;
      player.car.holoSolid = false;
      race.autopilot = pilot;
      const landings: number[] = [];
      let respawns = 0, gate = -1;
      for (let n = 0; n < (5 * 60) / DT && !player.finished; n++) {
        race.step(IDLE);
        if (player.car.glideGate && player.car.glideGateIndex < track.gates.length) gate = player.car.glideGateIndex;
        for (const e of race.events) {
          if (e.type === 'respawn') respawns++;
          if (e.type === 'land' && gate >= 0) {
            landings.push(player.car.speed - landingCap(track, track.gates[gate].land));
            gate = -1;
          }
        }
      }
      expect(player.finished).toBe(true);
      expect(respawns).toBe(0);
      expect(landings.length).toBe(2);
      // the dive eases off at the cap (the nose takes a moment to come up)
      for (const over of landings) expect(over).toBeLessThan(4);
    } finally {
      Math.random = random;
    }
  });
});
