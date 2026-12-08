import { describe, it, expect, vi } from 'vitest';
import { Track } from '../src/world/track';
import { DT } from '../src/car/physics';
import { CAR_BY_ID } from '../src/car/carDefs';
import { Race, type Racer } from '../src/game/race';
import { HOLD_GAP } from '../src/game/gameplay';
import { RIVAL_BY_ID } from '../src/game/roster';
import { defaultCarSetup } from '../src/core/save';
import { IDLE, SPRINT, placeAt, straightRoute } from './flightFixtures';

// The contract's hold, speedCap and fair contact (race.ts), which the career's podium guard relies
// on. B's tuneRival rewrites the tune every step (the stub turns the hold off), so it is mocked to
// set the tune under test.

const pace = vi.hoisted(() => ({ tune: {} as Partial<import('../src/game/gameplay').RivalTune> }));
vi.mock('../src/game/rivalPace', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/game/rivalPace')>();
  const { DEFAULT_TUNE } = await import('../src/game/gameplay');
  return {
    ...real,
    tuneRival: (...a: Parameters<typeof real.tuneRival>) => {
      real.tuneRival(...a);
      Object.assign(a[1].tune, DEFAULT_TUNE, pace.tune);
    },
  };
});

const track = new Track(straightRoute({ length: 1600 }));
const rv = Object.values(RIVAL_BY_ID)[0];

/** A race on the straight fixture with one rival and the player, already racing. */
function pair() {
  const race = new Race(SPRINT, track);
  const rival = race.addRacer(rv.id, rv.short, CAR_BY_ID.albatross, defaultCarSetup(rv.colour), rv.colour, rv.style, 0);
  const player = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, 1);
  race.state = 'racing';
  race.countdown = 0;
  for (const r of race.racers) r.car.frozen = false;
  let respawns = 0;
  const respawn = race.respawn.bind(race);
  race.respawn = (r: Racer) => {
    if (r === rival) respawns++;
    respawn(r);
  };
  return { race, rival, player, respawns: () => respawns };
}

/** Road metres `toLine` short of the race's line. */
const before = (race: Race, toLine: number) => track.sAt(track.startIndex) + race.totalLength - toLine;
const toLine = (race: Race, r: Racer) => race.totalLength - r.progress;

describe('a held rival', () => {
  it('stands 25 ± 3 m short of the line until released, then races on, and never respawns', () => {
    pace.tune = { hold: true };
    const { race, rival, player, respawns } = pair();
    placeAt(race, player, before(race, 900), 0);
    placeAt(race, rival, before(race, 500), 40, 1);
    rival.nextCp = track.checkpoints.length - 1;
    let stoodAt = NaN, x = 0, z = 0, moved = 0;
    for (let n = 0; n < 60 / DT; n++) {
      race.step(IDLE);
      const c = rival.car;
      if (c.speed < 0.3 && Number.isNaN(stoodAt)) { stoodAt = toLine(race, rival); x = c.x; z = c.z; }
      if (!Number.isNaN(stoodAt)) moved = Math.max(moved, Math.hypot(c.x - x, c.z - z));
    }
    // held for 60 s: it stands all the while (no creeping, no reversing) and its unstick timer
    // never fires
    expect(stoodAt, 'stopped short of the line (m)').toBeGreaterThanOrEqual(HOLD_GAP - 3);
    expect(stoodAt).toBeLessThanOrEqual(HOLD_GAP + 3);
    expect(moved, 'moved while standing (m)').toBeLessThan(0.5);
    expect(rival.finished).toBe(false);
    pace.tune = {};
    for (let n = 0; n < 20 / DT && !rival.finished; n++) race.step(IDLE);
    expect(rival.finished, 'released, it races to the line').toBe(true);
    expect(respawns()).toBe(0);
  });

  it('is ghosted (no car contact) inside 115 m of the line, and only there', () => {
    pace.tune = { hold: true };
    const { race, rival, player } = pair();
    placeAt(race, player, before(race, 900), 0);
    placeAt(race, rival, before(race, 400), 40, 1);
    const ghost: [number, boolean][] = [];
    for (let n = 0; n < 30 / DT; n++) {
      race.step(IDLE);
      ghost.push([toLine(race, rival), rival.ghostTimer > 0]);
    }
    const inside = ghost.filter(([d]) => d < HOLD_GAP + 90 - 1), outside = ghost.filter(([d]) => d > HOLD_GAP + 90 + 1);
    expect(inside.length).toBeGreaterThan(0);
    expect(outside.length).toBeGreaterThan(0);
    expect(inside.every(([, g]) => g), 'ghosted inside').toBe(true);
    expect(outside.some(([, g]) => g), 'ghosted outside').toBe(false);
    // and it pulled over to the edge on its side
    expect(Math.abs(rival.car.lat), 'pulled over (m)').toBeGreaterThan(track.halfW[rival.car.index] - 3);
  });
});

describe('speedCap', () => {
  // the AI cruises a little over its target: it only brakes beyond 1.2-2.0 m/s over (ai.ts)
  it('limits a rival to its cap on an open straight', () => {
    const top = (cap: number) => {
      pace.tune = { speedCap: cap };
      const { race, rival, player } = pair();
      placeAt(race, player, before(race, 1300), 0, -4);
      placeAt(race, rival, before(race, 1200), 10, 2);
      let v = 0;
      for (let n = 0; n < 25 / DT; n++) {
        race.step(IDLE);
        v = Math.max(v, rival.car.speed);
      }
      return v;
    };
    const free = top(Infinity), capped = top(22);
    expect(free, 'free top speed (m/s)').toBeGreaterThan(35);
    expect(capped, 'capped top speed (m/s)').toBeLessThanOrEqual(22 + 2);
    expect(capped).toBeGreaterThan(22 - 1);
  });
});

describe('fair contact', () => {
  /** The rival runs into the back of the player, off-centre; the largest change one step's car
   *  contacts make to the player's yaw rate, and whether they touched at all. */
  function bump(fair: boolean) {
    pace.tune = { fair };
    const { race, rival, player } = pair();
    placeAt(race, player, before(race, 800), 20, 0);
    placeAt(race, rival, before(race, 800 + 4.4), 27, 0.9);
    const hit = race as unknown as { collideCars(): void };
    const collide = hit.collideCars.bind(race);
    let kick = 0, touched = false;
    hit.collideCars = () => {
      const c = player.car, yaw = c.yawRate, x = c.x, z = c.z;
      collide();
      kick = Math.max(kick, Math.abs(c.yawRate - yaw));
      if (c.x !== x || c.z !== z) touched = true;
    };
    for (let n = 0; n < 1 / DT; n++) race.step(IDLE);
    return { kick, touched };
  }

  it("leaves the player's yaw rate unchanged (an unfair knock turns the player's car)", () => {
    const fair = bump(true), rough = bump(false);
    expect(fair.touched && rough.touched, 'the cars touched').toBe(true);
    expect(fair.kick).toBe(0);
    expect(rough.kick).toBeGreaterThan(0);
  });
});
