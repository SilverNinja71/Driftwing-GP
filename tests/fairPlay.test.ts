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
/** the fastest these set-ups' cars go (m/s): the rival starts at up to 49 and both accelerate */
const TOP = 65;
// New York's Rainlight Run: long straights with room for the set-ups (55 samples). The first open
// route, Japan's Thousand Gates, has 2 since its hump bridge rose to 5.5 m (it floats a car from
// 38 m/s, and every causeway sample had it in the next 500 m) and its last samples reach the line.
const def = careerRaces().find((e) => e.id === 'newyork-rainlight-run')!;

/** Road samples where the speed profile stays high for the next 250 m, with no flight and no finish
 *  line in the next 500 m (the 10 s a pass has: cars in the air can't pass each other, and past the
 *  line progress stops): no ramp's flight, no wing gate's glide and no crest that throws a car at TOP. */
function straights() {
  const t = trackFor(def.route), ahead = Math.round(250 / t.ds), win = Math.round(500 / t.ds), out: number[] = [];
  const zones = rampFlightZones(t.def);
  const throws = (k: number) => ((t.grade[t.raceIdx(k - 2)] - t.grade[t.raceIdx(k + 2)]) / (4 * t.ds)) * TOP * TOP > 9.81;
  for (let i = t.startIndex + 50; i + win <= t.raceEnd; i += 7) {
    let ok = !zones.some((z) => z.to >= t.sAt(i) && z.from <= t.sAt(i) + 500) && !t.gates.some((g) => g.launch <= i + win && g.land >= i);
    for (let k = i; k <= i + win && ok; k++) ok = !throws(k);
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

/** The player braking for a bend (brake 0.3 or 0.4: 5.7 or 7 m/s² from 52 m/s) with a rival coming
 *  up behind, 16 or 28 m back and 6 or 14 m/s faster, a little to either side: the closest it gets
 *  alongside (m) and its hardest knock (m/s). */
function brakingAhead(rival: string, behind: number, dv: number, brake: number, dl: number) {
  const t = trackFor(def.route), i = straights()[0];
  const random = Math.random;
  Math.random = mulberry32(7);
  try {
    const race = new Race(def, t);
    race.careerIndex = 3;
    const player = addGrid(race, [rival], 'albatross', defaultCarSetup());
    const r = race.racers[0];
    placeOnOpenRoute(race, player, i, 0.3, 52);
    placeOnOpenRoute(race, r, i - Math.round(behind / t.ds), 0.3 + dl, 52 + dv);
    race.state = 'racing';
    race.countdown = 0;
    player.car.holoSolid = false;
    let worst = 0, side = Infinity;
    for (let n = 0; n < 6 / DT; n++) {
      const b = race.time > 0.3 && player.car.speed > 25 ? brake : 0;
      race.step({ ...IDLE, throttle: b ? 0 : 0.6, brake: b });
      for (const e of race.events) if (e.type === 'impact' && e.racer !== 'wall') worst = Math.max(worst, e.speed);
      const pc = player.car, rc = r.car, ox = pc.x - rc.x, oz = pc.z - rc.z;
      const f = ox * Math.sin(rc.heading) + oz * Math.cos(rc.heading);
      if (f > -1 && f < 3) side = Math.min(side, Math.abs(-ox * Math.cos(rc.heading) + oz * Math.sin(rc.heading)));
    }
    return { worst, side };
  } finally {
    Math.random = random;
  }
}

describe('fair play', () => {
  it('in 30 close-following set-ups a faster rival gets past with no knock above 4 m/s, giving room', () => {
    // (enough road for thirty: a route that lost its straights would test one stretch thirty times)
    expect(straights().length).toBeGreaterThanOrEqual(30);
    for (let seed = 1; seed <= 30; seed++) {
      const r = closeFollow(seed);
      expect(r.fair, `seed ${seed}`).toBe(true);
      expect(r.worst, `seed ${seed}: impact (m/s)`).toBeLessThanOrEqual(4);
      expect(r.side, `seed ${seed}: side by side (m)`).toBeGreaterThanOrEqual(2.4);
      expect(r.passedAt, `seed ${seed}: got past`).toBeGreaterThan(0);
    }
  }, SLOW);

  it('a rival closing fast on a player braking for a bend sheds the closing speed before it is alongside', () => {
    // (it used to close in at its own speed until 12 m back, too late from 10 m/s or more: it hit such
    // a player at 11 m/s and more. A player stopping harder than 7 m/s² right in front of it can still
    // be caught: that is a brake test.)
    for (const { id } of RIVALS) for (const behind of [16, 28]) for (const dv of [6, 14]) for (const brake of [0.3, 0.4]) for (const dl of [0.6, -0.9]) {
      const r = brakingAhead(id, behind, dv, brake, dl), at = `${id} ${behind} m back, ${dv} m/s faster, brake ${brake}, ${dl} m across`;
      expect(r.worst, `${at}: impact (m/s)`).toBeLessThanOrEqual(4);
      expect(r.side, `${at}: side by side (m)`).toBeGreaterThanOrEqual(2.4);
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
