import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track, type RouteDef, type RunoffDef } from '../src/world/track';
import { Vehicle, DT } from '../src/car/physics';
import { CAR_BY_ID } from '../src/car/carDefs';
import { AIDriver, PILOT } from '../src/game/ai';
import { Race } from '../src/game/race';
import { EVENTS } from '../src/game/events';
import { defaultCarSetup } from '../src/core/save';

// The run-off: road built past an open route's old end, where finished cars stop. It must leave
// the race exactly as it was: every sample up to the old end, the finish line, the race distance,
// the checkpoints, the gates and the walls, bit for bit (best times and ghosts depend on them).

/** a run-off for routes that don't have one of their own yet */
const TEST_RUNOFF: RunoffDef = { stopAt: 150, legs: [{ len: 60, curv: 0.5, grade: -0.03 }, { len: 140, curv: 1.5, grade: 0 }] };

const ARRAYS = ['x', 'y', 'z', 'tx', 'tz', 'rx', 'rz', 'halfW', 'bank', 'curv', 'grade', 'bridge', 'lineOff', 'lineCurv', 'lineHeading', 'speed', 'zoneAt'] as const;

for (const id of ['japan-gates', 'baycity-fogline']) {
  const def = ROUTES[id]();
  const withDef: RouteDef = def.runoff ? def : { ...def, runoff: TEST_RUNOFF };
  const plain = new Track({ ...def, runoff: undefined });
  const t = new Track(withDef);
  const ro = withDef.runoff!;

  describe(`${id}: the run-off`, () => {
    it('adds its length after the old road end', () => {
      const len = ro.legs.reduce((a, l) => a + l.len, 0);
      expect(t.raceEnd).toBe(plain.n - 1);
      expect(t.n).toBe(plain.n + Math.round(len / t.ds));
      expect(plain.raceEnd).toBe(plain.n - 1);
    });

    it('leaves the race as it was, bit for bit, up to the old end', () => {
      expect(t.finishIndex).toBe(plain.finishIndex);
      expect(t.startIndex).toBe(plain.startIndex);
      expect(t.length).toBe(plain.length);
      expect(t.checkpoints).toEqual(plain.checkpoints);
      expect(JSON.stringify(t.gates)).toBe(JSON.stringify(plain.gates));
      expect(JSON.stringify(t.zones)).toBe(JSON.stringify(plain.zones));
      for (const a of ARRAYS) {
        const p = plain[a], q = t[a].subarray(0, plain.n);
        let same = p.length === q.length;
        for (let i = 0; same && i < p.length; i++) if (!Object.is(p[i], q[i])) same = false;
        expect(same, a).toBe(true);
      }
      expect(t.walls.slice(0, plain.walls.length)).toEqual(plain.walls);
      expect(t.walls.length).toBeGreaterThan(plain.walls.length);
    });

    it('never lets racing look onto it', () => {
      expect(t.raceIdx(t.n - 1)).toBe(t.raceEnd);
      expect(t.raceIdx(t.raceEnd + 40)).toBe(t.raceEnd);
      expect(t.raceIdx(t.finishIndex)).toBe(t.finishIndex);
      expect(t.idx(t.n + 5)).toBe(t.n - 1);
    });

    it('a racing driver near the line plans on the race\'s samples only, never the run-off\'s', () => {
      // a copy whose run-off is poison: a driver that read any of it would steer or brake by NaN
      const p = new Track(withDef);
      for (const k of ['x', 'z', 'curv', 'lineOff', 'lineCurv', 'lineHeading', 'speed'] as const) p[k].fill(NaN, p.raceEnd + 1);
      const car = new Vehicle(CAR_BY_ID.albatross, p);
      car.placeOnRoad(p.raceEnd - 12, 0, 60);
      const ai = new AIDriver(car, p, PILOT);
      for (let k = 0; k < 10; k++) {
        const inp = ai.update(DT, []);
        expect(Number.isFinite(inp.throttle + inp.brake + inp.steer), `step ${k}`).toBe(true);
      }
    });

    it('carries on smoothly from the old end, with no drift zone on it', () => {
      for (let i = t.raceEnd; i < t.n - 1; i++) {
        expect(Math.hypot(t.x[i + 1] - t.x[i], t.z[i + 1] - t.z[i]), `step at ${i}`).toBeCloseTo(t.ds, 1);
        expect(Math.abs(t.y[i + 1] - t.y[i]), `rise at ${i}`).toBeLessThan(0.25);
        expect(t.zoneAt[i + 1]).toBe(-1);
      }
    });

    it('the ground past the asphalt carries on level with the road, then meets the land', () => {
      const e = t.n - 1;
      const at = (past: number, lat = 0) => {
        const x = t.x[e] + t.tx[e] * past + t.rx[e] * lat, z = t.z[e] + t.tz[e] * past + t.rz[e] * lat;
        return { h: t.terrainHeight(x, z), nat: t.def.land.height(x, z) };
      };
      for (const past of [1, 4, 6.5]) for (const lat of [-5, 0, 5]) expect(Math.abs(at(past, lat).h - (t.y[e] - 0.25)), `${past} m past, ${lat} across`).toBeLessThan(0.3);
      // and far enough on, it is the land again
      const far = at(60);
      expect(far.h).toBeCloseTo(far.nat, 3);
      // never a cliff: from the apron to the land, no step of more than 2 m in a metre
      for (const lat of [-4, 0, 4]) for (let p = 6; p < 40; p += 1) expect(Math.abs(at(p + 1, lat).h - at(p, lat).h)).toBeLessThan(2);
      // where it falls away it is a built bank, about 1:1.5, not a square plinth over a drop
      const road = t.y[e] - 0.25;
      for (const lat of [-4, 0, 4]) for (let p = 6; p < 40; p += 0.5) {
        const a = at(p, lat).h, b = at(p + 0.5, lat).h;
        if (a < road && b < road) expect(Math.abs(b - a) / 0.5, `${p} m past, ${lat} across`).toBeLessThan(0.72);
      }
    });
  });
}

describe('closed routes have no run-off', () => {
  it('japan-lake: raceEnd is the last sample', () => {
    const g = new Track(ROUTES['japan-lake']());
    expect(g.raceEnd).toBe(g.n - 1);
    expect(g.raceIdx(g.n + 3)).toBe(g.idx(g.n + 3));
  });
});

describe('the sun setting just short of the line', () => {
  for (const id of ['japan-gates', 'baycity-fogline']) {
    it(`${id}: even a car far faster than any today is given a spot no further than the run-off's last`, () => {
      const t = new Track(ROUTES[id]());
      const ev = EVENTS.find((e) => e.route === id)!;
      const race = new Race(ev, t);
      const r = race.addRacer('player', 'You', CAR_BY_ID.skua, defaultCarSetup(), '#fff', null, 0);
      // 5 m short of the line at 90 m/s
      r.car.placeOnRoad(t.finishIndex - Math.round(5 / t.ds), 1.5, 90);
      (race as unknown as { assignStop(x: typeof r): void }).assignStop(r);
      const sLine = t.sAt(t.finishIndex);
      expect(r.stop, 'a stop').toBeTruthy();
      expect(r.stop!.spot.s).toBeLessThanOrEqual(sLine + t.def.runoff!.stopAt + 1e-6);
    });
  }
});
