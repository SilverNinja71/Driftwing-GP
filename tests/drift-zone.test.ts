// Thousand Gates' drift zone, the Bamboo Esses (450–960 m): drift points scored there count
// exactly DRIFT_ZONE_MULT times over, in the same chunks as without the zone, and the Nitro bar
// fills BOOST.zoneBonus times as fast there (the owner's nitro rule,
// docs/HANDLING_AND_NITRO_NOTES.md), and the zone is announced once on the way in and once on the
// way out (DESIGN.md 1.5, 2.5 and 5.6).

import { describe, it, expect, vi } from 'vitest';
import { Track } from '../src/world/track';
import { ROUTES } from '../src/world/routes';
import { CITY_BY_ID } from '../src/cities';
import { EVENT_BY_ID } from '../src/game/events';
import { Race, DRIFT_ZONE_MULT, type EventDef, type RaceEvent, type SkillKind } from '../src/game/race';
import { CAR_BY_ID } from '../src/car/carDefs';
import { DT } from '../src/car/physics';
import { AIDriver, PILOT } from '../src/game/ai';
import { RIVAL_BY_ID, rivalCar } from '../src/game/roster';
import { defaultCarSetup } from '../src/core/save';
import { mulberry32 } from '../src/core/rng';
import { BOOST } from '../src/game/boost';

type ZoneEvent = Extract<RaceEvent, { type: 'driftZone' }>;
type AddSkill = { addSkill(kind: SkillKind, points: number, label: string): void };

/** A drift event on the sprint, as the Bamboo Esses are laid out for one. */
const DRIFT: EventDef = {
  id: 'bamboo-drift', name: 'Bamboo Drift', type: 'drift', route: 'japan-gates', laps: 1, classes: ['A', 'B', 'C', 'D'],
  sweep: { from: 16.0, to: 16.8, weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.35, fog: 0 }], sunYaw: 0.4, baseCloud: 0.35 },
  rivals: [], targets: [4000, 8000, 13000, 21000], reward: 0, blurb: '',
};
const IDLE = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
const gates = new Track(ROUTES['japan-gates']());
const noZones = new Track({ ...ROUTES['japan-gates'](), driftZones: undefined });
const FROM = 450, TO = 960;

/** One step of a run: where the player was, whether the drift block gathered points, and the
 *  exact points of each drift chunk banked (the skill event's are rounded), with the chain
 *  multiplier each was banked at; and the Nitro bar after it, with what the step added to it. */
interface Step { s: number; gathering: boolean; inZone: boolean; banked: { points: number; mult: number }[]; meter: number; gain: number; events: RaceEvent[] }

/** Watches `race` step by step: call `begin()` before each race step and `step()` after it. */
function recorder(race: Race) {
  const proto = Race.prototype as unknown as AddSkill;
  const original = proto.addSkill;
  const mults: number[] = [];
  const addSkill = vi.spyOn(proto, 'addSkill').mockImplementation(function (this: Race, ...args) {
    mults.push(this.mult);
    return original.apply(this, args);
  });
  const steps: Step[] = [];
  let seen = 0, before = race.meter;
  return {
    steps,
    begin() { before = race.meter; },
    step() {
      const car = race.player.car;
      const banked: Step['banked'] = [];
      for (let n = seen; n < addSkill.mock.calls.length; n++) {
        const [kind, points] = addSkill.mock.calls[n];
        if (kind === 'drift') banked.push({ points, mult: mults[n] });
      }
      seen = addSkill.mock.calls.length;
      steps.push({
        s: race.track.sAt(car.index),
        gathering: race.state === 'racing' && car.drifting && car.speed > 12,
        inZone: gates.zoneAt[car.index] >= 0, // the same yardstick for a run on noZones
        banked,
        meter: race.meter,
        gain: race.meter - before,
        events: [...race.events],
      });
    },
    done: () => addSkill.mockRestore(),
  };
}

/** The drift chunks of a run, each with where its points were gathered: all inside the zone,
 *  none inside, or some. */
function chunks(steps: Step[]) {
  const out: { s: number; points: number; mult: number; inside: 'all' | 'none' | 'some' }[] = [];
  let inside = 0, outside = 0;
  for (const st of steps) {
    if (st.gathering) { if (st.inZone) inside++; else outside++; }
    for (const { points, mult } of st.banked) {
      out.push({ s: st.s, points, mult, inside: !outside ? 'all' : !inside ? 'none' : 'some' });
      inside = outside = 0;
    }
    if (!st.gathering) inside = outside = 0; // a drift that ends drops what it gathered
  }
  return out;
}

const zoneEvents = (steps: Step[]) =>
  steps.flatMap((st) => st.events.filter((e): e is ZoneEvent => e.type === 'driftZone').map((e) => ({ ...e, s: st.s })));

/** A scripted run: the player placed on the road every step from `from` to `to` m at `speed`,
 *  sliding at `angle(s)` radians (0: gripping), scored by the race's own skills step. */
function scripted(track: Track, from: number, to: number, angle: (s: number) => number, speed = 22) {
  const race = new Race(DRIFT, track);
  const car = race.addRacer('player', 'You', CAR_BY_ID.shearwater, defaultCarSetup(), '#fff', null, 0).car;
  race.state = 'racing';
  race.countdown = 0;
  const skills = (race as unknown as { skills(dt: number): void }).skills.bind(race);
  const rec = recorder(race);
  try {
    for (let s = from; s < to; s += speed * DT) {
      car.placeOnRoad(Math.round(s / track.ds), 0, speed);
      car.driftAngle = angle(s);
      car.drifting = car.driftAngle > 0;
      race.events.length = 0;
      rec.begin();
      skills(DT);
      rec.step();
    }
  } finally { rec.done(); }
  return { race, steps: rec.steps };
}

/** The pilot in the shearwater from the grid to `until` m, keener to slide than any rival (the
 *  esses are fast bends that the rivals take on grip), with Math.random seeded so a run on either
 *  track drives exactly the same line. It never boosts (its bar is emptied after every step), so it
 *  slides the esses end to end, as the zone was built for. `then` may act on the race after any
 *  step (`k`: the step's index in the steps returned). */
function pilot(track: Track, until: number, then?: (race: Race, s: number, k: number) => void) {
  const random = vi.spyOn(Math, 'random').mockImplementation(mulberry32(7));
  const race = new Race(DRIFT, track);
  const player = race.addRacer('player', 'You', CAR_BY_ID.shearwater, defaultCarSetup(), '#fff', null, 0);
  race.autopilot = new AIDriver(player.car, track, { ...PILOT, drift: 2 });
  const rec = recorder(race);
  try {
    for (let n = 0; n < 120 / DT && track.sAt(player.car.index) < until; n++) {
      rec.begin();
      race.step(IDLE);
      rec.step();
      race.meter = 0;
      then?.(race, track.sAt(player.car.index), rec.steps.length - 1);
    }
  } finally { rec.done(); random.mockRestore(); }
  return { race, steps: rec.steps };
}

/** The same run with and without the zone: the same chunks at the same places, each worth exactly
 *  DRIFT_ZONE_MULT times as much when it was all gathered inside, and the Nitro bar filling
 *  BOOST.zoneBonus times as fast inside (until it is full) and exactly as fast outside. */
function expectZoneDoubles(zoned: Step[], plain: Step[]) {
  expect(zoned.map((st) => st.s)).toEqual(plain.map((st) => st.s)); // the same drive
  zoned.forEach((st, k) => {
    if (st.meter < 1) expect(st.gain, `${st.s} m`).toBeCloseTo(plain[k].gain * (st.inZone ? BOOST.zoneBonus : 1), 12);
  });
  const a = chunks(zoned), b = chunks(plain);
  expect(a.length).toBe(b.length);
  a.forEach((c, k) => {
    expect(c.s).toBe(b[k].s);
    if (c.inside === 'none') expect(c.points, `${c.s} m`).toBe(b[k].points);
    else if (c.inside === 'all') expect(c.points, `${c.s} m`).toBe(b[k].points * DRIFT_ZONE_MULT);
    else {
      expect(c.points, `${c.s} m`).toBeGreaterThan(b[k].points);
      expect(c.points, `${c.s} m`).toBeLessThan(b[k].points * DRIFT_ZONE_MULT);
    }
  });
  return a;
}

describe('where the drift zone is', () => {
  it('zoneAt is 0 on 450–960 m of Thousand Gates and -1 everywhere else', () => {
    expect(gates.zones).toEqual([{ from: FROM, to: TO, name: 'Bamboo Esses' }]);
    expect(gates.zoneAt.length).toBe(gates.n);
    const wrong: number[] = [];
    for (let i = 0; i < gates.n; i++) {
      const s = gates.sAt(i);
      if (gates.zoneAt[i] !== (s >= FROM && s <= TO ? 0 : -1)) wrong.push(s);
    }
    expect(wrong).toEqual([]);
  });

  it('the routes without one have none (Thousand Gates has its own)', () => {
    // the lead's city; a later city pins its own drift zones in tests/cities/<key>.test.ts
    const others = CITY_BY_ID.japan.routeOrder.filter((id) => id !== 'japan-gates');
    expect(others.length).toBe(1);
    for (const id of others) {
      const t = new Track(ROUTES[id]());
      expect(t.zones, id).toEqual([]);
      expect(t.zoneAt.length, id).toBe(t.n);
      expect(t.zoneAt.every((z) => z === -1), id).toBe(true);
    }
  });

  it('10 s of racing on Mirror Lake announces no zone and throws nothing', () => {
    const def = EVENT_BY_ID['japan-mirror-dawn'];
    const track = new Track(ROUTES['japan-lake']());
    const race = new Race(def, track);
    def.rivals.forEach((id, k) => {
      const r = RIVAL_BY_ID[id];
      race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, 'C')], defaultCarSetup(r.colour), r.colour, r.style, k);
    });
    const player = race.addRacer('player', 'You', CAR_BY_ID.shearwater, defaultCarSetup(), '#fff', null, def.rivals.length);
    race.autopilot = new AIDriver(player.car, track, { ...PILOT, drift: 1 });
    const types = new Set<string>();
    for (let n = 0; n < 20 / DT && race.time < 10; n++) {
      race.step(IDLE);
      for (const e of race.events) types.add(e.type);
    }
    expect(race.time).toBeGreaterThanOrEqual(10);
    expect(types.has('driftZone')).toBe(false);
  });
});

describe('scripted drifts', () => {
  // slides of every length: long ones bank chunks past 120 points, short ones bank what they
  // gathered when they end (over 30), and the shortest drop it
  const slides = (s: number) => {
    const k = Math.floor(s / 37) % 4, t = s % 37;
    const len = [30, 6, 1.5, 18][k];
    return t < len ? 0.25 + 0.15 * Math.sin(s / 7) : 0;
  };

  it('before the zone (0–440 m) a drift scores the same as with no zones defined', () => {
    const zoned = scripted(gates, 0, 440, slides), plain = scripted(noZones, 0, 440, slides);
    const c = expectZoneDoubles(zoned.steps, plain.steps);
    expect(c.length).toBeGreaterThan(8);
    expect(c.every((k) => k.inside === 'none')).toBe(true);
    expect(zoned.race.score + zoned.race.chain).toBe(plain.race.score + plain.race.chain);
    expect(zoneEvents(zoned.steps)).toEqual([]);
  });

  it('inside it the same drift banks the same chunks, each worth twice as much, and the Nitro bar fills faster', () => {
    expect(DRIFT_ZONE_MULT).toBe(2);
    const zoned = scripted(gates, 460, 950, slides), plain = scripted(noZones, 460, 950, slides);
    const c = expectZoneDoubles(zoned.steps, plain.steps);
    expect(c.length).toBeGreaterThan(20);
    expect(c.every((k) => k.inside === 'all')).toBe(true);
    // chunks banked by the 120-point rule and at a slide's end, and the multiplier climbs alike
    expect(c.some((k) => k.points / DRIFT_ZONE_MULT > 120)).toBe(true);
    expect(c.some((k) => k.points / DRIFT_ZONE_MULT < 120)).toBe(true);
    expect(zoned.race.mult).toBe(plain.race.mult);
    // every slide is inside the zone, so the whole fill is BOOST.zoneBonus times as much (these
    // slides fill about 0.42 of the Nitro bar through the Bamboo Esses, and 0.31 without the zone)
    expect(zoned.steps.at(-1)!.meter).toBeCloseTo(plain.steps.at(-1)!.meter * BOOST.zoneBonus, 9);
    expect(zoned.steps.at(-1)!.meter).toBeGreaterThan(0.3);
  });

  it('a slide across either end of the zone doubles only the points scored inside', () => {
    const always = (s: number) => 0.3 + 0.1 * Math.sin(s / 5);
    const zoned = scripted(gates, 430, 990, always), plain = scripted(noZones, 430, 990, always);
    const c = expectZoneDoubles(zoned.steps, plain.steps);
    for (const kind of ['none', 'all', 'some'] as const) expect(c.some((k) => k.inside === kind), kind).toBe(true);
    expect(c.filter((k) => k.inside === 'some').length).toBe(2); // one chunk at each end
  });

  it('is announced once on the way in and once on the way out', () => {
    const run = scripted(gates, 430, 990, () => 0);
    expect(zoneEvents(run.steps).map(({ on, name, s }) => ({ on, name, s }))).toEqual([
      { on: true, name: 'Bamboo Esses', s: FROM },
      { on: false, name: 'Bamboo Esses', s: TO + gates.ds },
    ]);
  });
});

describe('the pilot through the Bamboo Esses', () => {
  const zoned = pilot(gates, 1000), plain = pilot(noZones, 1000);

  it('slides there count exactly twice, in the same chunks', () => {
    const c = expectZoneDoubles(zoned.steps, plain.steps);
    expect(c.filter((k) => k.inside === 'all').length).toBeGreaterThan(12);
    // the banked score follows, chunk by chunk at the chain multiplier of the moment, give or
    // take the rounding of each (the slide out of the last bend runs on past the zone)
    const z = zoned.race.score + zoned.race.chain, p = plain.race.score + plain.race.chain;
    const plainChunks = chunks(plain.steps);
    const extra = c.reduce((sum, k, n) => sum + (k.points - plainChunks[n].points) * k.mult, 0);
    expect(Math.abs(z - p - extra)).toBeLessThanOrEqual(c.length);
    expect(extra).toBeGreaterThan(2000);
    expect(p).toBeGreaterThan(3000);
  });

  it('hears of the zone once on the way in and once on the way out, and never without one', () => {
    expect(zoneEvents(zoned.steps).map(({ on, name }) => ({ on, name }))).toEqual([
      { on: true, name: 'Bamboo Esses' }, { on: false, name: 'Bamboo Esses' },
    ]);
    expect(zoneEvents(plain.steps)).toEqual([]);
  });

  it('a restart (a new race on the same track) announces the zone again', () => {
    const again = pilot(gates, 480);
    expect(zoneEvents(again.steps).map((e) => e.on)).toEqual([true]);
  });

  it('a respawn inside the zone keeps it, and slides after it still count twice', () => {
    // R, as main.ts respawns: between two steps, back on the road a few metres behind (at the
    // first bends, so the pilot has the rest of the esses left to slide on)
    let at = -1;
    const respawn = (race: Race, s: number) => {
      if (at >= 0 || s < 560) return;
      race.respawn(race.player);
      expect(race.events.map((e) => e.type)).toContain('respawn');
      at = race.track.sAt(race.player.car.index);
    };
    const z = pilot(gates, 1000, respawn);
    expect(at).toBeGreaterThan(FROM);
    at = -1;
    const p = pilot(noZones, 1000, respawn);
    const c = expectZoneDoubles(z.steps, p.steps);
    expect(c.filter((k) => k.inside === 'all' && k.s > 580).length).toBeGreaterThan(10);
    expect(zoneEvents(z.steps).map((e) => e.on)).toEqual([true, false]);
  });
});

describe('rewinding through the zone', () => {
  /** The pilot driven to `to` m, rewound `back` s as the game does (main.ts stepRace: rewind
   *  steps while the key is held, endRewind on letting go), then driven on to `on` m: where the
   *  rewind landed, and the zone events from then on. */
  function rewound(to: number, back: number, on: number) {
    let at = -1, landed = -1;
    const run = pilot(gates, on, (race, s, k) => {
      if (at >= 0 || s < to) return;
      for (let held = 0; held < back; held += 1 / 60) race.rewindStep(1 / 60);
      race.endRewind();
      landed = gates.sAt(race.player.car.index);
      at = k;
    });
    expect(at).toBeGreaterThan(0);
    return { landed, after: zoneEvents(run.steps.slice(at + 1)).map((e) => e.on) };
  }

  it('rewinding inside the zone announces nothing new', () => {
    const r = rewound(820, 2, 1000);
    expect(r.landed).toBeGreaterThan(FROM);
    expect(r.after).toEqual([false]); // only the way out
  });

  it('rewinding back into the zone after leaving it does not announce it again', () => {
    const r = rewound(TO + 20, 3, 1050);
    expect(r.landed).toBeGreaterThanOrEqual(FROM);
    expect(r.landed).toBeLessThanOrEqual(TO);
    expect(r.after).toEqual([false]);
  });

  it('rewinding back out before the zone announces it once more on the way back in', () => {
    const r = rewound(FROM + 15, 3, 580);
    expect(r.landed).toBeLessThan(FROM);
    expect(r.after).toEqual([true]);
  });
});
