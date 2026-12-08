import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { Vehicle, DT, BOTTOM_OUT_VY_MAX } from '../src/car/physics';
import { CAR_BY_ID } from '../src/car/carDefs';
import { Race } from '../src/game/race';
import { EVENT_BY_ID } from '../src/game/events';

// A car moved by something other than its own motion (Race.collideCars pushing two cars apart,
// a respawn, a rewind) must not read the jump in ground height as the ground rising under it:
// that used to throw cars hundreds of metres into the air after a push into a hillside.
const t = new Track(ROUTES['japan-lake']());
const hold = { throttle: 0, brake: 0.3, steer: 0, handbrake: false, wing: false, analogSteer: false };

/** the steepest climb on the lap (the back road up to the street's south end, about 9 %) */
function steepest() {
  let best = 0;
  for (let i = 0; i < t.n; i++) if (t.grade[i] > t.grade[best]) best = i;
  return best;
}

function settled(i: number) {
  const car = new Vehicle(CAR_BY_ID.albatross, t);
  car.placeOnRoad(i, 0, 0);
  for (let k = 0; k < 2 / DT; k++) car.step(hold);
  return car;
}

/** steps for 1.5 s after a disturbance: the largest upward speed, the longest time in the air and
 *  the most the body rose above where it rests */
function after(car: Vehicle, rest: number) {
  let vy = -Infinity, air = 0, longest = 0, rise = 0;
  for (let k = 0; k < 1.5 / DT; k++) {
    car.step(hold);
    vy = Math.max(vy, car.vy);
    air = car.airborne ? air + DT : 0;
    longest = Math.max(longest, air);
    rise = Math.max(rise, car.y - t.ground(car.x, car.z, car.index).y - rest);
  }
  return { vy, longest, rise };
}

describe('heave: only the car\'s own motion moves the ground under it', () => {
  it('a car pushed up the steepest climb onto ground 0.25 m higher only hops on its springs', () => {
    const i = steepest();
    expect(t.grade[i]).toBeGreaterThan(0.08);
    const car = settled(i);
    const rest = car.y - t.ground(car.x, car.z, car.index).y;
    // a push along the road, as collideCars separates two cars in one step: far enough up the
    // climb (about 2.9 m) for the ground to stand 0.25 m higher
    const push = 0.25 / t.grade[i];
    car.x += Math.sin(car.heading) * push;
    car.z += Math.cos(car.heading) * push;
    car.movedBy();
    const r = after(car, rest);
    expect(r.vy, 'upward speed (m/s)').toBeLessThanOrEqual(BOTTOM_OUT_VY_MAX);
    expect(r.vy).toBeLessThan(3);
    expect(r.longest, 'time in the air (s)').toBeLessThanOrEqual(0.2);
    expect(r.rise, 'rise above its rest height (m)').toBeLessThan(0.2);
  });
});

describe('heave: the caps on what the ground can do to a car', () => {
  it('a jump in the ground nothing flagged (over 2 m up in one step) is read as no more than 30 m/s', () => {
    const i = steepest();
    const car = settled(i);
    const rest = car.y - t.ground(car.x, car.z, car.index).y;
    // moved 25 m up the hill without movedBy(): the ground "rose" about 2.2 m in one step, 260 m/s; the
    // ground speed cap (GROUND_VEL_MAX) and the bottom-out cap keep the kick to under 20 m/s
    car.x += Math.sin(car.heading) * 25;
    car.z += Math.cos(car.heading) * 25;
    const r = after(car, rest);
    expect(r.vy, 'upward speed (m/s)').toBeLessThan(20);
  });
});

describe('heave: a shove between two cars in a race', () => {
  it('Race.collideCars, after the finish, tells both cars it moved them, so neither reads the push as the ground rising (and leaves racing as it was)', () => {
    const race = new Race(EVENT_BY_ID['japan-mirror-dawn'], t);
    const me = race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#fff', null, 0);
    const other = race.addRacer('rival', 'Rival', CAR_BY_ID.albatross, undefined, '#f00', null, 1);
    const i = steepest();
    me.car.placeOnRoad(i, 0, 0);
    other.car.placeOnRoad(i, 1, 0); // overlapping, a metre to the side
    const moved = new Set<Vehicle>();
    for (const c of [me.car, other.car]) {
      const own = c.movedBy.bind(c);
      c.movedBy = () => { moved.add(c); own(); };
    }
    const collide = () => (race as unknown as { collideCars(): void }).collideCars();
    const x0 = me.car.x, z0 = me.car.z;
    // both still racing: the push is left to the suspension, as it always was
    collide();
    expect(Math.hypot(me.car.x - x0, me.car.z - z0), 'pushed apart (m)').toBeGreaterThan(0.2);
    expect(moved.size, 'marked while racing').toBe(0);
    // the other car has finished
    me.car.placeOnRoad(i, 0, 0);
    other.car.placeOnRoad(i, 1, 0);
    other.finished = true;
    collide();
    expect(moved.has(me.car) && moved.has(other.car)).toBe(true);
  });
});
