// Halvard Pass's drift zone, the Flats and the Rim (272–870 m): drift points scored there count
// exactly DRIFT_ZONE_MULT times over, in the same chunks as without the zone, with the same meter,
// and the zone is announced once on the way in and once on the way out (DESIGN.md 1.5, 2.5 and 5.6).

import { describe, it, expect, vi } from 'vitest';
import { Track } from '../src/world/track';
import { ROUTES, ROUTE_ORDER } from '../src/world/routes';
import { EVENT_BY_ID } from '../src/game/events';
import { Race, DRIFT_ZONE_MULT, type RaceEvent, type SkillKind } from '../src/game/race';
import { CAR_BY_ID } from '../src/car/carDefs';
import { DT } from '../src/car/physics';
import { AIDriver, PILOT } from '../src/game/ai';
import { RIVAL_BY_ID, rivalCar } from '../src/game/roster';
import { defaultCarSetup } from '../src/core/save';
import { mulberry32 } from '../src/core/rng';

type ZoneEvent = Extract<RaceEvent, { type: 'driftZone' }>;
type AddSkill = { addSkill(kind: SkillKind, points: number, label: string): void };

const TARNSIDE = EVENT_BY_ID['tarnside-drift'];
const IDLE = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
const halvard = new Track(ROUTES.halvard());
const noZones = new Track({ ...ROUTES.halvard(), driftZones: undefined });
const FROM = 272, TO = 870;

/** One step of a run: where the player was, whether the drift block gathered points, and the
 *  exact points of each drift chunk banked (the skill event's are rounded). */
interface Step { s: number; gathering: boolean; inZone: boolean; banked: number[]; meter: number; events: RaceEvent[] }

/** Watches `race` step by step: call `step()` after each race step. */
function recorder(race: Race) {
  const addSkill = vi.spyOn(Race.prototype as unknown as AddSkill, 'addSkill');
  const steps: Step[] = [];
  let seen = 0;
  return {
    steps,
    step() {
      const car = race.player.car;
      const calls = addSkill.mock.calls.slice(seen);
      seen = addSkill.mock.calls.length;
      steps.push({
        s: race.track.sAt(car.index),
        gathering: race.state === 'racing' && car.drifting && car.speed > 12,
        inZone: halvard.zoneAt[car.index] >= 0, // the same yardstick for a run on noZones
        banked: calls.filter((c) => c[0] === 'drift').map((c) => c[1]),
        meter: race.meter,
        events: [...race.events],
      });
    },
    done: () => addSkill.mockRestore(),
  };
}

/** The drift chunks of a run, each with where its points were gathered: all inside the zone,
 *  none inside, or some. */
function chunks(steps: Step[]) {
  const out: { s: number; points: number; inside: 'all' | 'none' | 'some' }[] = [];
  let inside = 0, outside = 0;
  for (const st of steps) {
    if (st.gathering) { if (st.inZone) inside++; else outside++; }
    for (const points of st.banked) {
      out.push({ s: st.s, points, inside: !outside ? 'all' : !inside ? 'none' : 'some' });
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
  const race = new Race(TARNSIDE, track);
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
      skills(DT);
      rec.step();
    }
  } finally { rec.done(); }
  return { race, steps: rec.steps };
}

/** The drift-1 pilot in the shearwater from the grid to `until` m, with Math.random seeded so a
 *  run on either track drives exactly the same line. It never boosts (its bar is emptied after
 *  every step), so it slides the Rim end to end, as the zone was built for. `then` may act on the
 *  race after any step (`k`: the step's index in the steps returned). */
function pilot(track: Track, until: number, then?: (race: Race, s: number, k: number) => void) {
  const random = vi.spyOn(Math, 'random').mockImplementation(mulberry32(7));
  const race = new Race(TARNSIDE, track);
  const player = race.addRacer('player', 'You', CAR_BY_ID.shearwater, defaultCarSetup(), '#fff', null, 0);
  race.autopilot = new AIDriver(player.car, track, { ...PILOT, drift: 1 });
  const rec = recorder(race);
  try {
    for (let n = 0; n < 120 / DT && track.sAt(player.car.index) < until; n++) {
      race.step(IDLE);
      rec.step();
      race.meter = 0;
      then?.(race, track.sAt(player.car.index), rec.steps.length - 1);
    }
  } finally { rec.done(); random.mockRestore(); }
  return { race, steps: rec.steps };
}

/** The same run with and without the zone: the same chunks at the same places, each worth exactly
 *  DRIFT_ZONE_MULT times as much when it was all gathered inside, and the same meter. */
function expectZoneDoubles(zoned: Step[], plain: Step[]) {
  expect(zoned.map((st) => st.s)).toEqual(plain.map((st) => st.s)); // the same drive
  expect(zoned.map((st) => st.meter)).toEqual(plain.map((st) => st.meter));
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
  it('zoneAt is 0 on 272–870 m of Halvard Pass and -1 everywhere else', () => {
    expect(halvard.zones).toEqual([{ from: FROM, to: TO, name: 'The Flats and the Rim' }]);
    expect(halvard.zoneAt.length).toBe(halvard.n);
    const wrong: number[] = [];
    for (let i = 0; i < halvard.n; i++) {
      const s = halvard.sAt(i);
      if (halvard.zoneAt[i] !== (s >= FROM && s <= TO ? 0 : -1)) wrong.push(s);
    }
    expect(wrong).toEqual([]);
  });

  it('the other four routes have none', () => {
    const others = ROUTE_ORDER.filter((id) => id !== 'halvard');
    expect(others.length).toBe(4);
    for (const id of others) {
      const t = new Track(ROUTES[id]());
      expect(t.zones, id).toEqual([]);
      expect(t.zoneAt.length, id).toBe(t.n);
      expect(t.zoneAt.every((z) => z === -1), id).toBe(true);
    }
  });

  it('10 s of racing on Greywater Pines announces no zone and throws nothing', () => {
    const def = EVENT_BY_ID['golden-pines'];
    const track = new Track(ROUTES.greywater());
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

  it('before the zone (0–270 m) a drift scores the same as with no zones defined', () => {
    const zoned = scripted(halvard, 0, 270, slides), plain = scripted(noZones, 0, 270, slides);
    const c = expectZoneDoubles(zoned.steps, plain.steps);
    expect(c.length).toBeGreaterThan(8);
    expect(c.every((k) => k.inside === 'none')).toBe(true);
    expect(zoned.race.score + zoned.race.chain).toBe(plain.race.score + plain.race.chain);
    expect(zoneEvents(zoned.steps)).toEqual([]);
  });

  it('inside it the same drift banks the same chunks, each worth twice as much, and the meter gains the same', () => {
    expect(DRIFT_ZONE_MULT).toBe(2);
    const zoned = scripted(halvard, 280, 860, slides), plain = scripted(noZones, 280, 860, slides);
    const c = expectZoneDoubles(zoned.steps, plain.steps);
    expect(c.length).toBeGreaterThan(20);
    expect(c.every((k) => k.inside === 'all')).toBe(true);
    // chunks banked by the 120-point rule and at a slide's end, and the multiplier climbs alike
    expect(c.some((k) => k.points / DRIFT_ZONE_MULT > 120)).toBe(true);
    expect(c.some((k) => k.points / DRIFT_ZONE_MULT < 120)).toBe(true);
    expect(zoned.race.mult).toBe(plain.race.mult);
    expect(zoned.steps.at(-1)!.meter).toBeGreaterThan(0.5);
  });

  it('a slide across either end of the zone doubles only the points scored inside', () => {
    const always = (s: number) => 0.3 + 0.1 * Math.sin(s / 5);
    const zoned = scripted(halvard, 250, 900, always), plain = scripted(noZones, 250, 900, always);
    const c = expectZoneDoubles(zoned.steps, plain.steps);
    for (const kind of ['none', 'all', 'some'] as const) expect(c.some((k) => k.inside === kind), kind).toBe(true);
    expect(c.filter((k) => k.inside === 'some').length).toBe(2); // one chunk at each end
  });

  it('is announced once on the way in and once on the way out', () => {
    const run = scripted(halvard, 250, 900, () => 0);
    expect(zoneEvents(run.steps).map(({ on, name, s }) => ({ on, name, s }))).toEqual([
      { on: true, name: 'The Flats and the Rim', s: FROM },
      { on: false, name: 'The Flats and the Rim', s: TO + halvard.ds },
    ]);
  });
});

describe('the pilot through the Flats', () => {
  const zoned = pilot(halvard, 900), plain = pilot(noZones, 900);

  it('slides there count exactly twice, in the same chunks', () => {
    const c = expectZoneDoubles(zoned.steps, plain.steps);
    expect(c.filter((k) => k.inside === 'all').length).toBeGreaterThan(40);
    // the banked score follows, give or take the rounding of each chunk
    const z = zoned.race.score + zoned.race.chain, p = plain.race.score + plain.race.chain;
    expect(Math.abs(z - 2 * p)).toBeLessThanOrEqual(c.length);
    expect(p).toBeGreaterThan(5000);
  });

  it('hears of the zone once on the way in and once on the way out, and never without one', () => {
    expect(zoneEvents(zoned.steps).map(({ on, name }) => ({ on, name }))).toEqual([
      { on: true, name: 'The Flats and the Rim' }, { on: false, name: 'The Flats and the Rim' },
    ]);
    expect(zoneEvents(plain.steps)).toEqual([]);
  });

  it('a restart (a new race on the same track) announces the zone again', () => {
    const again = pilot(halvard, 300);
    expect(zoneEvents(again.steps).map((e) => e.on)).toEqual([true]);
  });

  it('a respawn inside the zone keeps it, and slides after it still count twice', () => {
    // R, as main.ts respawns: between two steps, back on the road a few metres behind (at the
    // first bends, so the pilot has the Rim left to slide on)
    let at = -1;
    const respawn = (race: Race, s: number) => {
      if (at >= 0 || s < 380) return;
      race.respawn(race.player);
      expect(race.events.map((e) => e.type)).toContain('respawn');
      at = race.track.sAt(race.player.car.index);
    };
    const z = pilot(halvard, 900, respawn);
    expect(at).toBeGreaterThan(FROM);
    at = -1;
    const p = pilot(noZones, 900, respawn);
    const c = expectZoneDoubles(z.steps, p.steps);
    expect(c.filter((k) => k.inside === 'all' && k.s > 400).length).toBeGreaterThan(10);
    expect(zoneEvents(z.steps).map((e) => e.on)).toEqual([true, false]);
  });
});

describe('rewinding through the zone', () => {
  /** The pilot driven to `to` m, rewound `back` s as the game does (main.ts stepRace: rewind
   *  steps while the key is held, endRewind on letting go), then driven on to `on` m: where the
   *  rewind landed, and the zone events from then on. */
  function rewound(to: number, back: number, on: number) {
    let at = -1, landed = -1;
    const run = pilot(halvard, on, (race, s, k) => {
      if (at >= 0 || s < to) return;
      for (let held = 0; held < back; held += 1 / 60) race.rewindStep(1 / 60);
      race.endRewind();
      landed = halvard.sAt(race.player.car.index);
      at = k;
    });
    expect(at).toBeGreaterThan(0);
    return { landed, after: zoneEvents(run.steps.slice(at + 1)).map((e) => e.on) };
  }

  it('rewinding inside the zone announces nothing new', () => {
    const r = rewound(500, 2, 900);
    expect(r.landed).toBeGreaterThan(FROM);
    expect(r.after).toEqual([false]); // only the way out
  });

  it('rewinding back into the zone after leaving it does not announce it again', () => {
    const r = rewound(TO + 20, 3, 950);
    expect(r.landed).toBeGreaterThanOrEqual(FROM);
    expect(r.landed).toBeLessThanOrEqual(TO);
    expect(r.after).toEqual([false]);
  });

  it('rewinding back out before the zone announces it once more on the way back in', () => {
    const r = rewound(FROM + 15, 3, 400);
    expect(r.landed).toBeLessThan(FROM);
    expect(r.after).toEqual([true]);
  });
});
