import { describe, it, expect } from 'vitest';
import { CAR_BY_ID } from '../src/car/carDefs';
import { DT } from '../src/car/physics';
import { Race } from '../src/game/race';
import { EVENT_BY_ID, FIRST_EVENT } from '../src/game/events';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { DEFAULT_KEYS, type DriveInput } from '../src/core/input';

function setupRace() {
  const ev = EVENT_BY_ID[FIRST_EVENT];
  const track = new Track(ROUTES[ev.route]());
  const race = new Race(ev, track);
  race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#d9342b', null, 0);
  // skip countdown
  race.state = 'racing';
  race.countdown = 0;
  race.player.car.frozen = false;
  return { race, track };
}

function driveStraight(race: Race, seconds: number, nitro = false) {
  const inp: DriveInput = { throttle: 1, brake: 0, steer: 0, handbrake: false, wing: nitro, analogSteer: false };
  const steps = Math.round(seconds / DT);
  const events: string[] = [];
  for (let i = 0; i < steps; i++) {
    race.step(inp);
    for (const e of race.events) events.push(e.type);
  }
  return events;
}

describe('drift-charged nitro boost', () => {
  it('binds KeyN to nitro by default', () => {
    expect(DEFAULT_KEYS.nitro).toContain('KeyN');
  });

  it('charges nitro while drifting and is completely deterministic', () => {
    const run = () => {
      const { race, track } = setupRace();
      // start at 34 m/s on the centreline and kick the rear out with handbrake + steering
      race.player.car.placeOnRoad(track.startIndex + 5, 0, 34);
      const flick: DriveInput = { throttle: 1, brake: 0, steer: 1, handbrake: true, wing: false, analogSteer: false };
      let driftedSteps = 0;
      for (let i = 0; i < 45; i++) {
        race.step(flick);
        if (race.player.car.drifting) driftedSteps++;
      }
      const slide: DriveInput = { throttle: 1, brake: 0, steer: 0.45, handbrake: false, wing: false, analogSteer: false };
      for (let i = 0; i < 120; i++) {
        race.step(slide);
        if (race.player.car.drifting) driftedSteps++;
      }
      return {
        driftedSteps,
        nitro: race.meter,
        x: race.player.car.x,
        z: race.player.car.z,
        speed: race.player.car.speed,
      };
    };

    const a = run();
    const b = run();
    expect(a.driftedSteps).toBeGreaterThan(20);
    expect(a.nitro).toBeGreaterThan(0.05);
    expect(a).toEqual(b);
  });

  it('fires nitro on the nitro key (input.wing), boosts speed noticeably, drains the meter, and emits boostOn/boostOff', () => {
    const base = setupRace().race;
    const boosted = setupRace().race;
    boosted.meter = 0.6;

    driveStraight(base, 1.5, false);
    const evs = driveStraight(boosted, 1.5, true);

    expect(evs).toContain('boostOn');
    expect(boosted.meter).toBeLessThan(0.25);
    expect(boosted.player.car.speed).toBeGreaterThan(base.player.car.speed + 4);

    // releasing nitro emits boostOff
    const offEvs = driveStraight(boosted, 0.05, false);
    expect(offEvs).toContain('boostOff');
    expect(boosted.player.car.boosting).toBe(false);
  });

  it('restores nitro cleanly on rewind', () => {
    const { race } = setupRace();
    race.meter = 0.5;
    driveStraight(race, 0.25, false);
    const savedNitro = race.meter;
    driveStraight(race, 0.8, true);
    expect(race.meter).toBeLessThan(savedNitro - 0.15);

    race.rewindStep(0.85);
    race.endRewind();
    expect(race.meter).toBeCloseTo(savedNitro, 2);
    expect(race.player.car.boosting).toBe(false);
  });
});
