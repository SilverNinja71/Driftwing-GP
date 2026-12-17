// Synthetic roads and races for the boost and flight tests. Route-agnostic: every road is built on
// the first registered route's city, with its own ramps, rings and gates, so the tests hold for
// whichever cities exist. Fixtures only, never routes.

import { ROUTES } from '../src/world/routes';
import { Track, type RouteDef, type WingGateDef } from '../src/world/track';
import type { RampSite, RingSite } from '../src/world/placements';
import { Race, type EventDef } from '../src/game/race';
import { CAR_BY_ID } from '../src/car/carDefs';
import { defaultCarSetup } from '../src/core/save';
import type { DriveInput } from '../src/core/input';

export const ids = Object.keys(ROUTES);

export interface RoadOpts {
  ramps?: RampSite[];
  rings?: RingSite[];
  /** wing gates as road metres: launch and landing */
  gates?: { from: number; to: number; minSpeed?: number }[];
  /** a valley (m deep) between these road metres, sloping in and out over 120 m */
  valley?: { from: number; to: number; depth: number };
  /** a sharp-topped hump: rise (m) over half (m) either side of s */
  hump?: { s: number; rise: number; half: number };
  length?: number;
}

/** A straight open road heading +z from the first route's first point, 40 m up. */
export function straightRoute(o: RoadOpts = {}): RouteDef {
  const base = ROUTES[ids[0]]();
  const p0 = base.points[0];
  const len = o.length ?? 2400;
  const heightAt = (s: number) => {
    let y = 40;
    if (o.valley) {
      const v = o.valley;
      const into = Math.min(1, Math.max(0, (s - v.from) / 120)), out = Math.min(1, Math.max(0, (v.to - s) / 120));
      y -= v.depth * Math.min(into, out);
    }
    if (o.hump) {
      const d = Math.abs(s - o.hump.s);
      if (d < o.hump.half) y += o.hump.rise * (1 - d / o.hump.half);
    }
    return y;
  };
  const points = [];
  for (let s = 0; s <= len; s += 20) points.push({ x: p0.x, z: p0.z + s, y: heightAt(s) });
  const wingGates: WingGateDef[] = (o.gates ?? []).map((g) => ({ launch: [p0.x, p0.z + g.from], land: [p0.x, p0.z + g.to], minSpeed: g.minSpeed }));
  return {
    ...base, id: 'flight-fixture', name: 'Fixture', closed: false, points, wingGates, driftZones: [],
    barrierZones: undefined, runoff: undefined, startWing: undefined,
    ramps: o.ramps ?? [], rings: o.rings ?? [], crowds: [],
  };
}

/** A round circuit of radius r (m) on the first route's city, 40 m up. */
export function loopRoute(r: number, ramps: RampSite[] = []): RouteDef {
  const base = ROUTES[ids[0]]();
  const p0 = base.points[0];
  const points = [];
  const n = Math.round((2 * Math.PI * r) / 20);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 2 * Math.PI;
    points.push({ x: p0.x + r * Math.sin(a), z: p0.z - r + r * Math.cos(a), y: 40 });
  }
  return { ...base, id: 'loop-fixture', name: 'Loop', closed: true, points, wingGates: [], driftZones: [], barrierZones: undefined, runoff: undefined, startWing: undefined, ramps, rings: [], crowds: [] };
}

export const IDLE: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
export const FLAT_OUT: DriveInput = { ...IDLE, throttle: 1 };

export const SPRINT: EventDef = {
  id: 'fixture-sprint', name: 'Fixture', type: 'sprint', route: 'flight-fixture', laps: 1,
  sweep: { from: 12, to: 12.1 },
  classes: ['A', 'B', 'C', 'D'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '',
};

/** A race on `track` with only the player, already racing (no countdown). */
export function soloRace(track: Track, carId = 'albatross') {
  const race = new Race(SPRINT, track);
  const player = race.addRacer('player', 'You', CAR_BY_ID[carId], defaultCarSetup(), '#fff', null, 0);
  race.state = 'racing';
  race.countdown = 0;
  for (const r of race.racers) r.car.frozen = false;
  return { race, player, car: player.car };
}

/** Put a racer on the road at road metres s, lateral lat, moving at speed. */
export function placeAt(race: Race, r: Race['racers'][number], s: number, speed: number, lat = 0) {
  const t = race.track;
  r.car.placeOnRoad(Math.round(s / t.ds), lat, speed);
  r.lastIndex = r.car.index;
  r.progress = t.sAt(r.lastIndex) - t.sAt(t.startIndex);
}

/** Road metres of a point (x, z) on a straight fixture road. */
export function roadS(track: Track, x: number, z: number, hint: number) {
  const g = track.ground(x, z, hint);
  const p = track.project(x, z, g.index);
  return (p.a + p.f) * track.ds;
}
