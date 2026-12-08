// The route checks (CITY.md §6, §15.3, P1's rows), run by tests/cities/wildwest.test.ts.

import { expect } from 'vitest';
import { Track } from '../../../world/track';
import { CITY_BY_ID } from '../../index';
import { placeScenery } from '../../../world/sceneryLayout';
import { placeProps } from '../../../world/propsLayout';
import { EVENT_BY_ID } from '../../../game/events';
import { RIVAL_BY_ID, rivalCar, playerCar } from '../../../game/roster';
import { CARS, CAR_BY_ID } from '../../../car/carDefs';
import { defaultCarSetup } from '../../../core/save';
import { AIDriver, PILOT } from '../../../game/ai';
import { DT } from '../../../car/physics';
import { Race } from '../../../game/race';
import { ROUTES, ROUTE_ORDER, TUNNEL, PROSPECTORS_BENDS, HILLSIDE_BENDS, NARROWS, DANGER_SPANS } from '../routes';

let cache: Record<string, Track> | null = null;
/** Both routes, built once. */
export const tracks = () => (cache ??= Object.fromEntries(ROUTE_ORDER.map((id) => [id, new Track(ROUTES[id]())])));

const near = (v: number, want: number, tol = 1) => expect(Math.abs(v - want), `${v} vs ${want}`).toBeLessThanOrEqual(tol);
const steepest = (t: Track) => {
  let g = 0;
  for (let i = 0; i <= t.raceEnd; i++) g = Math.max(g, Math.abs(t.grade[i]));
  return g;
};

export const TESTS: [string, () => void][] = [
  ['the city registers both routes, found by id', () => {
    const c = CITY_BY_ID.wildwest;
    expect(c.routeOrder).toEqual(['wildwest-sundown', 'wildwest-goldspur']);
    for (const id of ROUTE_ORDER) {
      const def = c.routes[id]();
      expect(def.id).toBe(id);
      expect(def.city).toBe('wildwest');
      expect(def.land).toBe(c.land);
      expect((def as unknown as Record<string, unknown>).tunnels).toBeUndefined();
    }
    expect(c.routes['wildwest-sundown']().theme).toBe('mesas');
    expect(c.routes['wildwest-goldspur']().theme).toBe('goldspur');
  }],
  ['Sundown Run: 3,940 m of race on 4,006 m of road, the finish on the dry lake', () => {
    const t = tracks()['wildwest-sundown'];
    near(t.raceEnd * t.ds, 4006);
    near(t.sAt(t.startIndex), 36);
    near(t.sAt(t.finishIndex), 3976);
    near(t.sAt(t.finishIndex) - t.sAt(t.startIndex), 3940);
    const f = t.finishIndex;
    near(t.x[f], -3231.5); near(t.y[f], 104.0); near(t.z[f], -551.0);
    near(t.x[t.n - 1], -3877.7, 2); near(t.z[t.n - 1], -505.5, 2);
    expect(t.checkpoints.length).toBe(12);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= t.raceEnd; i++) { lo = Math.min(lo, t.y[i]); hi = Math.max(hi, t.y[i]); }
    near(lo, 104, 1); near(hi, 158.5, 1);
  }],
  ['Sundown Leap: lip s 2,080, landing s 2,484, a 230 m span with a 9.4 m apex', () => {
    const t = tracks()['wildwest-sundown'];
    expect(t.gates.length).toBe(1);
    const g = t.gates[0];
    near(t.sAt(g.launch), 2080); near(t.sAt(g.land), 2484);
    near(g.start[0], -1555.1); near(g.start[1], 159.4); near(g.start[2], -554.6);
    near(g.target[0], -1785.1); near(g.target[1], 149.8); near(g.target[2], -560.0);
    near(g.span, 230);
    expect(g.apex).toBeGreaterThanOrEqual(8.9); expect(g.apex).toBeLessThanOrEqual(9.9);
    near(((g.bearing * 180) / Math.PI + 360) % 360, 268.6, 0.5);
    // the wall gaps, both on the left
    near(t.sAt(g.gaps[0].from), 2062, 2); near(t.sAt(g.gaps[0].to), 2108, 2);
    near(t.sAt(g.gaps[1].from), 2406, 2); near(t.sAt(g.gaps[1].to), 2492, 2);
    expect(g.gaps.map((p) => p.side)).toEqual([-1, -1]);
  }],
  ['Goldspur Loop: a 1,635 m lap round the town, level within 117-120 m', () => {
    const t = tracks()['wildwest-goldspur'];
    near(t.length, 1635);
    expect(t.closed).toBe(true);
    expect(t.checkpoints.length).toBe(6);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < t.n; i++) { lo = Math.min(lo, t.y[i]); hi = Math.max(hi, t.y[i]); }
    near(lo, 117.3, 0.5); near(hi, 120.1, 0.5);
  }],
  ['Rattlesnake Gully gate: lip s 954.5, landing s 1,252.7, a 158.8 m span with a 7.5 m apex', () => {
    const t = tracks()['wildwest-goldspur'];
    const g = t.gates[0];
    near(t.sAt(g.launch), 954.5); near(t.sAt(g.land), 1252.7);
    near(g.start[0], -260.9); near(g.start[1], 120.5); near(g.start[2], 215.9);
    near(g.target[0], -102.1); near(g.target[1], 120.3); near(g.target[2], 215.6);
    near(g.span, 158.8);
    expect(g.apex).toBeGreaterThanOrEqual(7.0); expect(g.apex).toBeLessThanOrEqual(8.0);
    near(((g.bearing * 180) / Math.PI + 360) % 360, 90.1, 0.5);
    near(t.sAt(g.gaps[0].from), 936, 2); near(t.sAt(g.gaps[0].to), 969, 2);
    near(t.sAt(g.gaps[1].from), 1207, 2); near(t.sAt(g.gaps[1].to), 1261, 2);
    expect(g.gaps.map((p) => p.side)).toEqual([1, 1]);
  }],
  ['the steepest grade stays at or under 10 % (9.2 % on the sprint, 2.8 % on the loop)', () => {
    const s = steepest(tracks()['wildwest-sundown']), l = steepest(tracks()['wildwest-goldspur']);
    expect(s).toBeLessThanOrEqual(0.1);
    near(s * 100, 9.2, 0.3);
    near(l * 100, 2.8, 0.3);
  }],
  ['the tightest corners: 13.6 m on the sprint, 25.6 m on the loop', () => {
    for (const [id, want] of [['wildwest-sundown', 13.6], ['wildwest-goldspur', 25.6]] as const) {
      const t = tracks()[id];
      let k = 0;
      for (let i = 0; i <= t.raceEnd; i++) k = Math.max(k, Math.abs(t.curv[i]));
      near(1 / k, want, 0.5);
    }
  }],
  ['the drift zones and named spans', () => {
    const s = tracks()['wildwest-sundown'].def, l = tracks()['wildwest-goldspur'].def;
    expect(s.driftZones).toEqual([{ from: 1114, to: 1634, name: "Prospector's Bends" }]);
    expect(l.driftZones).toEqual([{ from: 1247, to: 1457, name: 'Hillside Bends' }]);
    expect(PROSPECTORS_BENDS).toEqual({ from: 1114, to: 1634 });
    expect(HILLSIDE_BENDS).toEqual({ from: 1247, to: 1457 });
    expect(TUNNEL).toMatchObject({ from: 1758, to: 1966 });
    expect(s.dressedSpans).toEqual([{ from: NARROWS.from, to: NARROWS.to, dress: 'narrows' }]);
    expect(s.startWing).toBeUndefined(); // D37
  }],
  ['the gallery keeps the wood rail (D4), and the Narrows a wood zone in front of the truss (D5)', () => {
    const t = tracks()['wildwest-sundown'];
    for (let s = TUNNEL.from; s <= TUNNEL.to; s += 4) expect(t.barrierAt(Math.round(s / t.ds)), `s ${s}`).toBe('wood');
    for (let s = 2212; s <= 2310; s += 4) expect(t.barrierAt(Math.round(s / t.ds)), `s ${s}`).toBe('wood');
    expect(t.barrierAt(Math.round(2100 / t.ds))).toBe('none');
  }],
  ['the danger spans are the gates\' own wall gaps, and every one stays walled', () => {
    for (const d of DANGER_SPANS) {
      const t = tracks()[d.route];
      const side = d.side === 'left' ? -1 : 1;
      const gap = t.gates.flatMap((g) => g.gaps).find((p) => Math.abs(t.sAt(p.from) - d.from) <= 2);
      expect(gap, `${d.route} ${d.from}`).toBeDefined();
      expect(gap!.side).toBe(side);
      near(t.sAt(gap!.to), d.to, 2);
      // the lip gap is held by the holographic barrier, the landing gap by walls solid to cars on the ground
      const mid = Math.round((d.from + d.to) / 2 / t.ds);
      expect(t.walls.some((w) => (w.gate !== undefined || w.land !== undefined) && Math.hypot((w.x1 + w.x2) / 2 - t.x[mid], (w.z1 + w.z2) / 2 - t.z[mid]) < 20), `${d.route} ${d.from}`).toBe(true);
    }
  }],
  ['minItems is 300 and both routes place more scenery than that with the stub kit (D33)', () => {
    expect(CITY_BY_ID.wildwest.kit.scenery.minItems).toBe(300);
    for (const t of Object.values(tracks())) {
      const items = placeScenery(t, 1, placeProps(t));
      expect(items.length, t.def.id).toBeGreaterThan(300);
    }
  }],
  ['an autopilot drives the Sundown Run with five rivals, and everyone finishes with no respawns', () => {
    const def = EVENT_BY_ID['wildwest-sundown-run'];
    const t = tracks()[def.route];
    const race = new Race(def, t);
    const car = playerCar(CARS.map((c) => c.id), 'albatross', def.classes).id;
    def.rivals.forEach((id, k) => {
      const r = RIVAL_BY_ID[id];
      race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, CAR_BY_ID[car].cls)], defaultCarSetup(r.colour), r.colour, r.style, k);
    });
    const player = race.addRacer('player', 'You', CAR_BY_ID[car], defaultCarSetup(), '#fff', null, def.rivals.length);
    // as ?autopilot=1 drives: the pilot drifts and takes the wing gates
    race.autopilot = new AIDriver(player.car, t, PILOT);
    race.autopilot.useGates = true;
    player.car.holoSolid = false;
    player.car.driftEnabled = true;
    const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
    let respawns = 0;
    for (let n = 0; n < 240 / DT && !(player.finished && race.racers.every((r) => r.finished)); n++) {
      race.step(idle);
      for (const ev of race.events) if (ev.type === 'respawn') respawns++;
    }
    expect(player.finished, 'the player finished').toBe(true);
    expect(race.racers.every((r) => r.finished), 'every rival finished').toBe(true);
    expect(respawns, 'respawns').toBe(0);
    expect(player.finishMs / 1000).toBeLessThan(130);
  }],
];
