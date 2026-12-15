import { describe, it, expect } from 'vitest';
import { careerRun, proxies, trackFor, placeOnOpenRoute } from './careerFixture';
import { careerRaces } from '../src/game/careerRules';
import { FINISH_GAPS, WAIT_MIN, isGuarded } from '../src/game/rivalPace';
import { Race, type Racer } from '../src/game/race';
import { AIDriver } from '../src/game/ai';
import { DT } from '../src/car/physics';
import { mulberry32 } from '../src/core/rng';
import { defaultCarSetup } from '../src/core/save';
import { rivalsFor } from '../src/game/roster';
import { addGrid } from '../src/game/demo';

// Career races 1–3 through the real Race: the band, the podium guard and the contract's hold,
// speed cap and pull-over. The player is an AI proxy of a chosen standard.

const P = proxies();
const races = careerRaces().slice(0, 3);
const SLOW = 120_000;

const IDLE = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };

/**
 * The first open-road career race with three rivals and the player placed by hand: [metres before
 * the line, lat, speed] for each rival in grid order, then the player. Racing from the first step.
 */
function placed(driver: keyof typeof P, seed: number, cars: [number, number, number][]) {
  const def = careerRaces().find((e) => !trackFor(e.route).closed)!;
  const random = Math.random;
  Math.random = mulberry32(seed);
  try {
    const t = trackFor(def.route);
    const race = new Race(def, t);
    race.careerIndex = 0;
    const player = addGrid(race, rivalsFor(def).slice(0, cars.length - 1), 'albatross', defaultCarSetup());
    const end = t.sAt(t.raceEnd);
    race.racers.forEach((r, k) => {
      const [before, lat, speed] = cars[k];
      placeOnOpenRoute(race, r, t.idx(Math.round((end - before - t.sAt(0)) / t.ds)), lat, speed);
    });
    race.state = 'racing';
    race.countdown = 0;
    player.car.holoSolid = false;
    race.autopilot = new AIDriver(player.car, t, P[driver]);
    return { race, track: t };
  } finally {
    Math.random = random;
  }
}

/** Fails the test if a guarded rival glides a gate that lands within 500 m of the line. (Only wing
 *  gates: a ramp's flight is short, and every car fast enough takes it. Thousand Gates' hump bridge
 *  is a crest whose flight lands about 265 m from the line, and the hold still keeps a guarded
 *  rival that flies it behind the player: the podium checks cover that.) */
function noLateGlides(fails: string[]) {
  const was = new Map<Racer, boolean>();
  return (race: Race) => {
    for (const r of race.racers) {
      const g = r.car.glideGate;
      if (g && !was.get(r) && r.ai && isGuarded(race, r) && race.track.gates.includes(g)) {
        const t = race.track;
        const land = race.totalLength - (r.progress + t.forward(r.lastIndex, g.land) * t.ds);
        if (land < 500) fails.push(`${r.id} glided at ${r.progress.toFixed(0)} m, landing ${land.toFixed(0)} m from the line`);
      }
      was.set(r, !!g);
    }
  };
}

describe('career races 1–3: a podium for every player', () => {
  races.forEach((def, k) => {
    it(`race ${k + 1}: weak, awful and awful at 80 % all finish in the top three`, () => {
      const late: string[] = [];
      for (const [name, style, slow] of [['weak', P.weak, 1], ['awful', P.awful, 1], ['awful ×0.8', P.awful, 0.8]] as const) {
        for (const seed of [11, 18]) {
          const r = careerRun(def, style, { careerIndex: k, seed, slow, gates: true, onStep: noLateGlides(late) });
          expect(r.race.player.finished, `${name}, seed ${seed}`).toBe(true);
          expect(r.position, `${name}, seed ${seed}`).toBeLessThanOrEqual(3);
        }
      }
      expect(late).toEqual([]);
    }, 3 * SLOW); // six whole races (race 2 is two laps of Mirror Lake)
  });

  it('the leaders wait: a player at 80 % of the pilot\'s pace finishes within 6 s of the winner', () => {
    // the band reaches full stretch 150 m from the player, and a rival ahead stretches it twice as far
    races.forEach((def, k) => {
      for (const seed of [11, 18]) {
        const r = careerRun(def, P.pilot, { careerIndex: k, seed, slow: 0.8, gates: true });
        const winner = Math.min(...Object.values(r.times).filter((ms) => ms > 0));
        expect((r.times.player - winner) / 1000, `race ${k + 1}, seed ${seed}`).toBeLessThan(6);
      }
    });
  }, SLOW);

  it('with the player away from the keyboard from 20 s, every rival still finishes within 5 minutes', () => {
    // (early in the race: a short first race, as Golden Gates is, can be almost over at 60 s, and a
    // player who stops then coasts over the line)
    const r = careerRun(races[0], P.avg, { careerIndex: 0, seed: 11, afkAt: 20, maxS: 300, gates: true });
    for (const o of r.race.racers) if (o.ai) expect(o.finished, o.id).toBe(true);
    expect(r.race.player.finished).toBe(false);
  }, SLOW);

  it('a rewind resets the guard: no rival behind the player is capped below 10 m/s after it', () => {
    // the player 1200 m from the line (inside the guard), a guarded rival 30 m behind, the two
    // leaders well ahead; 6 s on, rewind 5 s
    const { race } = placed('avg', 5, [[900, -2, 40], [920, 2, 40], [1230, 1.5, 40], [1200, -1.5, 40]]);
    const p = race.player, held = race.racers[2];
    for (let n = 0; n < 6 / DT; n++) race.step(IDLE);
    expect(isGuarded(race, held)).toBe(true);
    expect(held.tune.speedCap).toBeLessThan(Infinity);
    race.rewindStep(5);
    race.endRewind();
    let low = Infinity;
    for (let n = 0; n < 2 / DT; n++) {
      race.step(IDLE);
      const ahead = held.progress - p.progress;
      if (ahead > -80 && !held.tune.hold) low = Math.min(low, held.tune.speedCap);
    }
    expect(low).toBeGreaterThanOrEqual(10);
  }, SLOW);
});

describe('the hold is fair', () => {
  /** A guarded rival `before` m from the line with the player `gap` m behind, both at `speed`; the
   *  two leaders 280–300 m further on. */
  function heldAhead(driver: keyof typeof P, seed: number, before: number, speed: number, lat: number, plat: number, gap: number) {
    const random = Math.random;
    const { race } = placed(driver, seed, [[before - 300, -2, speed], [before - 280, 2, speed], [before, lat, speed], [before + gap, plat, speed]]);
    // the run's own random numbers, as careerRun does
    Math.random = mulberry32(seed + 100);
    try {
      const player = race.player, held = race.racers[2];
      let worst = 0, heldSteps = 0, ghost = 0;
      for (let n = 0; n < 25 / DT && !player.finished; n++) {
        race.step(IDLE);
        if (held.tune.hold) heldSteps++;
        // (the contract ghosts every held rival in the last 115 m)
        if (held.ghostTimer > 0 && race.totalLength - held.progress > 115) ghost += DT;
        for (const e of race.events) if (e.type === 'impact' && e.racer !== 'wall') worst = Math.max(worst, e.speed);
      }
      return { worst, heldSteps, ghost, finished: player.finished, position: player.position };
    } finally {
      Math.random = random;
    }
  }

  it('a player close behind a held rival never runs into it harder than 4 m/s', () => {
    // held from well before its braking point, and caught just as it starts braking, at 10 and 20 m
    const setUps: [number, number, number, number, number][] = [];
    for (const [k, speed] of [[1, 40], [2, 44], [3, 37], [4, 42]] as const) {
      for (const [lat, plat] of [[0, 0], [-1.5, -1.5], [1.5, 1.5], [0.5, -0.5], [2, 1]]) {
        setUps.push([k, 360, speed, lat, plat], [k, Math.round((speed * speed) / 8 + 25), speed, lat, plat]);
      }
    }
    let n = 0;
    for (const driver of ['avg', 'awful'] as const) {
      for (const [seed, before, speed, lat, plat] of setUps) {
        const gap = n++ % 2 ? 20 : 10;
        const r = heldAhead(driver, seed, before, speed, lat, plat, gap);
        const what = `${driver} s${seed} ${before} m at ${speed} m/s, lat ${lat}/${plat}, ${gap} m behind`;
        expect(r.heldSteps, what).toBeGreaterThan(0);
        expect(r.worst, `${what}: impact (m/s)`).toBeLessThanOrEqual(4);
        // it lets the player through only while they would otherwise hit it
        expect(r.ghost, `${what}: let through (s)`).toBeLessThan(3);
        expect(r.finished, what).toBe(true);
        expect(r.position, what).toBeLessThanOrEqual(3);
      }
    }
  }, SLOW);
});

describe('the podium guard looks like a race', () => {
  /** A career race with the pilot held to `slow`: its result, and every rival that stood still
   *  (under 2 m/s) for more than half a second after the start, with the least distance (m) it then
   *  was from the line. */
  function watch(k: number, slow: number, seed: number) {
    const stood = new Map<string, { id: string; s: number; at: number }>();
    const res = careerRun(races[k], P.pilot, {
      careerIndex: k, seed, slow, gates: true,
      onStep: (race) => {
        if (race.state !== 'racing' || race.time < 10) return;
        for (const r of race.racers) {
          if (!r.ai || r.finished || r.car.speed >= 2) continue;
          const o = stood.get(r.id) ?? { id: r.id, s: 0, at: Infinity };
          o.s += DT;
          o.at = Math.min(o.at, race.totalLength - r.progress);
          stood.set(r.id, o);
        }
      },
    });
    return { res, stands: [...stood.values()].filter((o) => o.s > 0.5) };
  }

  it('a slow player: no rival stops, and the three behind finish about 1.5, 3 and 4.5 s after them', () => {
    const { res, stands } = watch(0, 0.72, 7);
    expect(res.position).toBe(3);
    expect(stands).toEqual([]);
    const you = res.times.player;
    const behind = Object.values(res.times).filter((ms) => ms > you).map((ms) => (ms - you) / 1000).sort((a, b) => a - b);
    expect(behind.length).toBe(FINISH_GAPS.length);
    FINISH_GAPS.forEach((gap, i) => expect(Math.abs(behind[i] - gap), `${i + 1}: +${behind[i].toFixed(2)} s`).toBeLessThan(0.6));
  }, 4 * SLOW);

  it('a very slow player: a rival waits only out of view of the line, and the leaders stay within reach', () => {
    races.forEach((_, k) => {
      const { res, stands } = watch(k, 0.55, 7);
      expect(res.position, `race ${k + 1}`).toBeLessThanOrEqual(3);
      for (const o of stands) expect(o.at, `race ${k + 1}: ${o.id} stood ${o.s.toFixed(1)} s`).toBeGreaterThanOrEqual(WAIT_MIN - 10);
      const winner = Math.min(...Object.values(res.times).filter((ms) => ms > 0));
      expect((res.times.player - winner) / res.times.player, `race ${k + 1}: the winner's lead`).toBeLessThan(0.15);
    });
  }, 4 * SLOW);
});
