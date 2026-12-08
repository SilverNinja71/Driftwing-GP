import { describe, it, expect } from 'vitest';
import { DIAMOND } from '../../src/cities/japan/events';
import { SUMMIT } from '../../src/cities/japan/land';
import { japan } from '../../src/cities/japan';
import { sunDirection } from '../../src/render/tod';
import { Track } from '../../src/world/track';
import { ROUTES } from '../../src/world/routes';
import { EVENT_BY_ID, isRace } from '../../src/game/events';
import { RIVAL_BY_ID, RIVALS, rivalCar, playerCar } from '../../src/game/roster';
import { CARS, CAR_BY_ID } from '../../src/car/carDefs';
import { defaultCarSetup } from '../../src/core/save';
import { AIDriver, PILOT } from '../../src/game/ai';
import { DT } from '../../src/car/physics';
import { Race } from '../../src/game/race';
import { alongS } from '../../src/game/finishStop';

/** A seeded Math.random for the whole-race tests (the rivals' starts and the AI's wobble use it). */
function seedRandom(seed: number) {
  let s = seed | 0;
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An event with its five rivals and the player driven as ?autopilot=1 drives it: the pilot
 *  drifts and takes the wing gates. Counts the player's glides and everyone's respawns. */
function autopilotRace(eventId: string, seconds: number, after = 0) {
  const def = EVENT_BY_ID[eventId];
  const t = tracks[def.route];
  const race = new Race(def, t);
  race.difficulty = 'normal';
  const car = playerCar(CARS.map((c) => c.id), 'albatross', def.classes).id;
  def.rivals.forEach((id, k) => {
    const r = RIVAL_BY_ID[id];
    race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, CAR_BY_ID[car].cls)], defaultCarSetup(r.colour), r.colour, r.style, k);
  });
  const player = race.addRacer('player', 'You', CAR_BY_ID[car], defaultCarSetup(), '#fff', null, def.rivals.length);
  race.autopilot = new AIDriver(player.car, t, PILOT);
  race.autopilot.useGates = true;
  player.car.holoSolid = false;
  player.car.driftEnabled = true;
  let respawns = 0, glides = 0, done = -1;
  const respawn = race.respawn.bind(race);
  race.respawn = (r) => { respawns++; respawn(r); };
  const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  for (let n = 0; n < seconds / DT && (done < 0 || race.time < done + after); n++) {
    race.step(idle);
    for (const ev of race.events) if (ev.type === 'glideStart') glides++;
    if (done < 0 && race.racers.every((r) => r.finished)) done = race.time;
  }
  return { race, player, t, respawns, glides };
}

const tracks = Object.fromEntries(Object.keys(japan.routes).map((id) => [id, new Track(ROUTES[id]())]));

describe('Lake Kagami\'s events', () => {
  for (const e of japan.events) {
    it(`${e.id}: a valid event on a route that suits it`, () => {
      const t = tracks[e.route];
      expect(t, e.route).toBeDefined();
      expect(e.laps).toBeGreaterThanOrEqual(1);
      if (e.type === 'circuit') expect(t.closed).toBe(true);
      if (e.type === 'sprint') { expect(t.closed).toBe(false); expect(e.laps).toBe(1); }
      // the sky sweeps forward through the day, and its weather keys run in order from 0 to 1
      expect(Number.isFinite(e.sweep.from) && Number.isFinite(e.sweep.to)).toBe(true);
      expect(e.sweep.to).toBeGreaterThan(e.sweep.from);
      const keys = e.sweep.weather ?? [];
      expect(keys[0].t).toBe(0);
      for (let k = 1; k < keys.length; k++) expect(keys[k].t).toBeGreaterThan(keys[k - 1].t);
      for (const k of keys) for (const v of [k.wet, k.rain, k.cloud, k.fog]) expect(v >= 0 && v <= 1).toBe(true);
      expect(e.classes.length).toBeGreaterThan(0);
      for (const c of e.classes) expect(CARS.some((car) => car.cls === c), c).toBe(true);
      expect(e.reward).toBeGreaterThan(0);
      expect(e.blurb.length).toBeGreaterThan(20);
      if (isRace(e.type)) {
        // five rivals, each a real one, each with a car for the event
        expect(e.rivals.length).toBe(5);
        expect(new Set(e.rivals).size).toBe(5);
        for (const r of e.rivals) {
          expect(RIVAL_BY_ID[r], r).toBeDefined();
          expect(e.classes).toContain(CAR_BY_ID[rivalCar(RIVAL_BY_ID[r], e.classes, 'A')].cls);
        }
        // a race's medals go by finishing place; the target is Zenith's winning time
        expect(e.targets.slice(0, 3)).toEqual([0, 0, 0]);
        expect(e.targets[3]).toBeGreaterThan(0);
      } else {
        expect(e.rivals).toEqual([]);
        // bronze, silver, gold, Zenith: each faster than the last
        for (let k = 1; k < 4; k++) expect(e.targets[k], `${e.id} target ${k}`).toBeLessThan(e.targets[k - 1]);
        expect(e.targets[3]).toBeGreaterThan(0);
      }
    });
  }

  it('the rivals of the season all race somewhere', () => {
    const racing = new Set(japan.events.flatMap((e) => e.rivals));
    expect([...racing].sort()).toEqual(RIVALS.map((r) => r.id).sort());
  });
});

describe('Lake Kagami\'s roads', () => {
  for (const [id, t] of Object.entries(tracks)) {
    it(`${id}: every sample is a finite number on a sensible road`, () => {
      const land = t.def.land;
      for (let i = 0; i < t.n; i++) {
        for (const v of [t.x[i], t.y[i], t.z[i], t.curv[i], t.bank[i], t.speed[i], t.lineOff[i]]) expect(Number.isFinite(v), `${id} sample ${i}`).toBe(true);
        expect(Number.isFinite(land.height(t.x[i], t.z[i])), `${id} ground at ${i}`).toBe(true);
        expect(t.halfW[i] >= 4 && t.halfW[i] <= 12, `${id} half width ${t.halfW[i]} at ${i}`).toBe(true);
        expect(Math.abs(t.grade[i]) < 0.15, `${id} grade ${t.grade[i]} at ${i}`).toBe(true);
      }
      expect(t.startIndex).toBeLessThan(t.raceEnd);
      expect(t.raceEnd).toBeLessThanOrEqual(t.n - 1);
      expect(t.gates.length).toBeGreaterThan(0);
    });

    it(`${id}: the road never runs into itself, except where one part bridges over another`, () => {
      // samples further apart along the road than a bend's own width must keep their asphalt and
      // shoulders apart, or pass one over the other with headroom
      // (cells as wide as two walls' reach, so any pair close enough to touch is in neighbouring cells)
      let reach = 0;
      for (let i = 0; i < t.n; i++) reach = Math.max(reach, t.wallOffset(i));
      const cell = 2 * reach + 1, grid = new Map<string, number[]>();
      const key = (x: number, z: number) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
      for (let i = 0; i < t.n; i++) {
        const k = key(t.x[i], t.z[i]);
        (grid.get(k) ?? grid.set(k, []).get(k)!).push(i);
      }
      const along = (i: number, j: number) => {
        const d = Math.abs(i - j) * t.ds;
        return t.closed ? Math.min(d, t.n * t.ds - d) : d;
      };
      let worst = Infinity, at = '';
      for (let i = 0; i < t.n; i++) {
        const cx = Math.floor(t.x[i] / cell), cz = Math.floor(t.z[i] / cell);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
          for (const j of grid.get(`${cx + a},${cz + b}`) ?? []) {
            if (j <= i || along(i, j) < 80) continue;
            const gap = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]) - t.wallOffset(i) - t.wallOffset(j);
            const over = Math.abs(t.y[i] - t.y[j]) > 5 && (t.bridge[i] || t.bridge[j]);
            if (!over && gap < worst) { worst = gap; at = `${i} and ${j}`; }
          }
        }
      }
      expect(worst, `closest approach between ${at}`).toBeGreaterThan(0);
    });
  }
});

describe('an autopilot race at Lake Kagami', () => {
  it('drives two laps of Mirror Lake with five rivals, gliding Heron Inlet each lap, with no respawns', () => {
    seedRandom(77);
    const { race, player, respawns, glides } = autopilotRace('japan-mirror-dawn', 400);
    expect(player.finished, 'the player finished').toBe(true);
    expect(race.racers.every((r) => r.finished), 'every rival finished').toBe(true);
    expect(respawns, 'respawns').toBe(0);
    expect(glides, 'the player\'s glides over the inlet').toBe(2);
    expect(player.finishMs / 1000).toBeLessThan(170);
  }, 90_000);

  // the event the Drive button starts on a first visit: the wing has to open on it
  for (const seed of [11, 2026]) {
    it(`Golden Gates, seed ${seed}: everyone finishes, the player glides the Koi Garden, and all six stop in the run-off`, () => {
      seedRandom(seed);
      const { race, player, t, respawns, glides } = autopilotRace('japan-golden-gates', 200, 25);
      expect(race.racers.every((r) => r.finished), 'everyone finished').toBe(true);
      expect(respawns, 'respawns').toBe(0);
      expect(glides, 'the player\'s glide over the Koi Garden').toBe(1);
      expect(player.finishMs / 1000, 'the glide saves its 10 s').toBeLessThan(66);
      const line = t.sAt(t.finishIndex);
      for (const r of race.racers) {
        expect(r.car.speed, `${r.id} at rest`).toBeLessThan(0.5);
        const s = alongS(t, r.car);
        expect(s, `${r.id} past the line`).toBeGreaterThan(line + 20);
        expect(s, `${r.id} short of the road's end`).toBeLessThan(t.sAt(t.n - 1) - 40);
        expect(Math.abs(r.car.lat), `${r.id} on the asphalt`).toBeLessThan(t.halfW[r.car.index]);
      }
    }, 90_000);
  }
});

// a car that crashes or falls in late in a glide comes back after the landing, not back before the
// gate: early in the shortcut it still steps back to the road before the lip
describe('respawning in a wing shortcut', () => {
  for (const [id, eventId] of [['japan-gates', 'japan-golden-gates'], ['japan-lake', 'japan-mirror-dawn']]) {
    it(`${id}: the first half steps back before the gate, the second half lands just after the landing`, () => {
      const t = tracks[id];
      expect(t.gates.length).toBeGreaterThan(0);
      for (const g of t.gates) {
        const race = new Race(EVENT_BY_ID[eventId], t);
        const r = race.addRacer('player', 'You', CAR_BY_ID[playerCar(CARS.map((c) => c.id), 'albatross', EVENT_BY_ID[eventId].classes).id], defaultCarSetup(), '#fff', null, 0);
        const span = t.forward(g.launch, g.land);
        const at = (i: number) => { r.lastIndex = t.idx(i); race.respawn(r); return r.lastIndex; };
        // just past the lip, and a little short of the middle: back on the road before the gate
        for (const i of [g.launch + 3 + 5, g.launch + 3 + Math.floor(span / 2) - 2]) {
          const back = at(i);
          expect(t.inShortcut(back), `${id} from ${i}`).toBe(false);
          expect(t.delta(back, g.launch), `${id} from ${i}: before the lip`).toBeGreaterThan(0);
        }
        // past the middle, at the landing and just after it: the first road sample after the shortcut
        for (const i of [g.launch + 3 + Math.ceil(span / 2) + 2, g.land + 3, g.land + 3 + 6]) {
          expect(at(i), `${id} from ${i}`).toBe(t.idx(g.land + 7));
          expect(t.inShortcut(r.lastIndex)).toBe(false);
        }
        // well clear of the shortcut, a respawn is the usual few samples back
        expect(at(g.land + 40)).toBe(t.idx(g.land + 37));
      }
    });
  }
});

describe('Diamond Takane', () => {
  it('sets the sun on the summit, seen from the start line, at the deadline', () => {
    const t = new Track(ROUTES['japan-lake']());
    const i = t.startIndex;
    const d = [SUMMIT.x - t.x[i], SUMMIT.y - t.y[i], SUMMIT.z - t.z[i]];
    const sun = sunDirection(DIAMOND.hour, DIAMOND.yaw);
    const cos = (sun.x * d[0] + sun.y * d[1] + sun.z * d[2]) / Math.hypot(d[0], d[1], d[2]);
    expect((Math.acos(Math.min(1, cos)) * 180) / Math.PI).toBeLessThan(0.3);
    const e = EVENT_BY_ID['japan-diamond'];
    expect(e.sweep.to).toBe(DIAMOND.hour);
    expect(e.deadline).toBe(DIAMOND.hour);
    expect(e.sweep.sunYaw).toBe(DIAMOND.yaw);
  });
});
