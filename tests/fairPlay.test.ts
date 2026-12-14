import { describe, it, expect } from 'vitest';
import { proxies, trackFor, placeOnOpenRoute } from './careerFixture';
import { careerRaces } from '../src/game/careerRules';
import { Race } from '../src/game/race';
import { AIDriver } from '../src/game/ai';
import { DT, Vehicle } from '../src/car/physics';
import { mulberry32 } from '../src/core/rng';
import { defaultCarSetup } from '../src/core/save';
import { RIVALS, RIVAL_BY_ID } from '../src/game/roster';
import { CAR_BY_ID } from '../src/car/carDefs';
import { addGrid } from '../src/game/demo';
import { rampFlightZones } from '../src/world/placements';

// Fair play (career race 4 on, where nothing holds rivals back): a faster rival coming up behind
// the player gets past without hitting them or squeezing them.

const P = proxies();
/** thirty seeded races of a few seconds each: about 3 s alone, more on a busy machine */
const SLOW = 60_000;
const IDLE = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
const def = careerRaces().find((e) => !trackFor(e.route).closed)!;

/** Road samples where the speed profile stays high for the next 250 m, with no ramp's flight in
 *  the next 500 m (the 10 s a pass has: cars in the air can't pass each other). */
function straights() {
  const t = trackFor(def.route), ahead = Math.round(250 / t.ds), out: number[] = [];
  const zones = rampFlightZones(t.def);
  for (let i = t.startIndex + 50; i < t.raceEnd - ahead - 50; i += 7) {
    let ok = !zones.some((z) => z.to >= t.sAt(i) && z.from <= t.sAt(i) + 500);
    for (let j = 0; j <= ahead && ok; j += 3) ok = t.speed[i + j] >= 48;
    if (ok) out.push(i);
  }
  return out;
}

/** A rival 8–20 m behind the player and 4–9 m/s faster; the player at 75 % of an average pace. */
function closeFollow(seed: number) {
  const t = trackFor(def.route), spots = straights(), rnd = mulberry32(seed * 7919);
  const random = Math.random;
  Math.random = mulberry32(seed);
  try {
    const race = new Race(def, t);
    race.careerIndex = 3;
    const player = addGrid(race, [RIVALS[seed % RIVALS.length].id], 'albatross', defaultCarSetup());
    const rival = race.racers[0];
    const i = spots[Math.floor(rnd() * spots.length)];
    const behind = 8 + rnd() * 12, lat = (rnd() - 0.5) * 4, dlat = (rnd() - 0.5) * 2, v = 32 + rnd() * 8, dv = 4 + rnd() * 5;
    placeOnOpenRoute(race, player, i, lat, v);
    placeOnOpenRoute(race, rival, i - Math.round(behind / t.ds), lat + dlat, v + dv);
    race.state = 'racing';
    race.countdown = 0;
    const pilot = new AIDriver(player.car, t, P.avg);
    pilot.pace = 0.75;
    player.car.holoSolid = false;
    race.autopilot = pilot;
    let worst = 0, side = Infinity, passedAt = -1;
    for (let n = 0; n < 10 / DT; n++) {
      race.step(IDLE);
      for (const e of race.events) if (e.type === 'impact' && e.racer !== 'wall') worst = Math.max(worst, e.speed);
      // side by side, with the rival behind or level: how far apart (centre to centre)
      const pc = player.car, rc = rival.car, ox = pc.x - rc.x, oz = pc.z - rc.z;
      const f = ox * Math.sin(rc.heading) + oz * Math.cos(rc.heading);
      const r = -ox * Math.cos(rc.heading) + oz * Math.sin(rc.heading);
      if (f > -1 && f < 3) side = Math.min(side, Math.abs(r));
      if (passedAt < 0 && rival.progress > player.progress + 10) passedAt = race.time;
    }
    return { worst, side, passedAt, fair: rival.tune.fair };
  } finally {
    Math.random = random;
  }
}

describe('fair play', () => {
  it('in 30 close-following set-ups a faster rival gets past with no knock above 4 m/s, giving room', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const r = closeFollow(seed);
      expect(r.fair, `seed ${seed}`).toBe(true);
      expect(r.worst, `seed ${seed}: impact (m/s)`).toBeLessThanOrEqual(4);
      expect(r.side, `seed ${seed}: side by side (m)`).toBeGreaterThanOrEqual(2.4);
      expect(r.passedAt, `seed ${seed}: got past`).toBeGreaterThan(0);
    }
  }, SLOW);

  it("with fair off, the player's car changes nothing", () => {
    const t = trackFor(def.route), spots = straights();
    let changed = 0;
    for (let k = 0; k < 12; k++) {
      const i = spots[k % spots.length], lat = (k % 5) - 2;
      const drive = (fair: boolean, knows: boolean) => {
        const random = Math.random;
        Math.random = mulberry32(k);
        try {
          const me = new Vehicle(CAR_BY_ID.albatross, t);
          const you = new Vehicle(CAR_BY_ID.albatross, t);
          me.placeOnRoad(i, lat, 40);
          you.placeOnRoad(i + Math.round((3 + k) / t.ds), lat + 0.5 * ((k % 3) - 1), 34);
          const ai = new AIDriver(me, t, RIVAL_BY_ID.nyx.style);
          ai.fair = fair;
          ai.player = knows ? you : null;
          const out = [];
          for (let n = 0; n < 4; n++) out.push({ ...ai.update(DT, [me, you]) });
          return out;
        } finally {
          Math.random = random;
        }
      };
      expect(drive(false, true), `set-up ${k}`).toEqual(drive(false, false));
      if (JSON.stringify(drive(true, true)) !== JSON.stringify(drive(true, false))) changed++;
    }
    // and with it on, it does
    expect(changed).toBeGreaterThan(0);
  });
});
