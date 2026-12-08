import { describe, it, expect } from 'vitest';
import { Race, type Racer } from '../src/game/race';
import { RIVAL_BY_ID } from '../src/game/roster';
import { CAR_BY_ID } from '../src/car/carDefs';
import { DT } from '../src/car/physics';
import { GLIDE } from '../src/world/track';
import { defaultCarSetup } from '../src/core/save';
import { careerRaces } from '../src/game/careerRules';
import { trackFor } from './careerFixture';

// A rival may only raise a wing gate's ramp where it can't meet the player: judged against the
// rival (how soon each of them reaches the ramp), not by the player's distance alone, so a slow
// player trailing the pack no longer stops every rival gliding. Route-agnostic: the first career
// race whose route has a wing gate.

const def = careerRaces().find((d) => trackFor(d.route).gates.length > 0)!;
const track = trackFor(def.route);
const gi = 0, gate = track.gates[gi];
const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
/** The road sample m metres past the gate's lip (negative: before it). */
const fromLip = (m: number) => track.idx(gate.launch + Math.round(m / track.ds));
const toLip = (r: Racer) => track.forward(r.car.index, gate.launch) * track.ds;

/** A two-car race outside the career (Hard: rivals take every gate they may): the rival `rivalBefore` m
 *  short of the lip on its kicker lane at 32 m/s, the player `playerBefore` m short at `speed`. */
function setup(rivalBefore: number, playerBefore: number, speed = 30) {
  const race = new Race({ ...def, rivals: ['mags'] }, track);
  race.difficulty = 'hard';
  const m = RIVAL_BY_ID.mags;
  const rival = race.addRacer(m.id, m.short, CAR_BY_ID.albatross, defaultCarSetup(m.colour), m.colour, m.style, 0);
  const player = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, 1);
  const place = (r: Racer, i: number, v: number, lat = 0) => {
    r.car.placeOnRoad(i, lat, v);
    r.lastIndex = r.car.index;
    r.progress = track.sAt(r.lastIndex) - track.sAt(track.startIndex);
  };
  place(rival, fromLip(-rivalBefore), 32, gate.side * (gate.latIn + gate.latOut) * 0.5);
  place(player, fromLip(-playerBefore), speed);
  race.state = 'racing';
  race.countdown = 0;
  rival.wing = 1;
  track.kickRaise.fill(0);
  return { race, rival, player };
}

describe('rivals and the wing gates', () => {
  it('a rival glides while the player is well behind it, and has left the ramp long before the player gets there', () => {
    // 250 m back and slow: within the old 320 m veto, which stopped every rival ahead of a slow player
    for (const [at, speed] of [[250, 16], [360, 30]]) {
      const { race, rival, player } = setup(150, at, speed);
      race.step(idle);
      expect(rival.gate, `player ${at} m short at ${speed} m/s`).toBe(gi);
      let flew = -1;
      for (let n = 0; n < 12 / DT && flew < 0; n++) {
        race.step(idle);
        if (rival.car.glideGate) flew = toLip(player);
      }
      expect(flew, `player ${at} m short at ${speed} m/s`).toBeGreaterThan(GLIDE.kickLen + 30);
    }
  });

  it('no rival lines up while the player is close behind it, or between it and the ramp', () => {
    for (const at of [200, 250, 100]) {
      const { race, rival } = setup(150, at);
      race.step(idle);
      expect(rival.gate, `player ${at} m short`).toBe(-1);
    }
    // nor while the player is far back but much faster
    const fast = setup(150, 420, 75);
    fast.race.step(idle);
    expect(fast.rival.gate).toBe(-1);
  });

  it('a rival lined up gives the gate back when the player closes in', () => {
    const { race, rival, player } = setup(150, 400);
    race.step(idle);
    expect(rival.gate).toBe(gi);
    player.car.placeOnRoad(fromLip(-120), 0, 30);
    player.lastIndex = player.car.index;
    for (let n = 0; n < 2 / DT && rival.gate >= 0; n++) race.step(idle);
    expect(rival.gate).toBe(-1);
    expect(rival.car.glideGate).toBe(null);
  });
});
