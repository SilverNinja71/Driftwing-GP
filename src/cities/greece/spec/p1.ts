// P1's acceptance checks (CITY.md 15, P1): ground, routes, events and wiring. Each entry throws on
// a miss. More land here as P1's later work does (sun solves, autopilot races, check entries).

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, near, within, all, type Spec } from './assert';
import { GREECE_LAND } from '../land';
import { ROUTES, PLACEMENTS } from '../routes';
import { EVENTS, CHAMPIONSHIPS } from '../events';
import { dist, roadTrack, ROAD_IDS, buildGrid } from '../roadGrid';
import { kit } from '../kit';
import { Track } from '../../../world/track';
import { validateRamps, validateRings, resolveRings, rampFlightZones } from '../../../world/placements';
import { placeProps, type PropItem } from '../../../world/propsLayout';
import { GLIDE_HALF_WIDTH } from '../../../world/sceneryLayout';
import { weatherLabel } from '../../../game/career';
import { RIVALS, RIVAL_BY_ID, rivalCar, playerCar } from '../../../game/roster';
import { CARS, CAR_BY_ID } from '../../../car/carDefs';
import { defaultCarSetup } from '../../../core/save';
import { AIDriver, PILOT } from '../../../game/ai';
import { DT } from '../../../car/physics';
import { Race, type EventDef } from '../../../game/race';
import { sunDirection, evaluate, createAtmosphere, cityKeys, sweepHour, sweepWeather } from '../../../render/tod';
import { naturalHeight } from '../region';
import { SKY } from '../sky';
import { PARTHENON_SUNSET } from '../events';
import { CHECK_KINDS, siteChecks } from '../sites';

/** CITY.md 4.2: land.height at these points, to 0.15 m. */
const HEIGHTS: [string, number, number, number][] = [
  ['fishing quay', -304, 50, 9.33], ['the Rock\'s summit', 40, 40, 58.24], ['Parthenon terrace', 62, 76, 60.0],
  ['cape platform', -1960, -258, 66.0], ['orchestra', 18, 206, 19.0], ['dig floor', 300, 304, 28.0],
  ['Kameni', -2560, 300, 41.87], ['Icarus slot', -1650, -360, -11.02], ['Balcony church', -1180, -312, 111.3],
  ['Propylaia', -85, -32, 49.64], ['bell tower', -1240, -306, 111.07], ['mill 1', -805, -540, 77.91],
  ['lighthouse', -2110, -295, 50.64], ['Kato Poli church', -170, 322, 14.36], ['Lykeion', 505, 135, 38.91],
  ['palaestra', 550, 120, 39.03], ['chapel h1', -785, -362, 32.9], ['chapel h2', -445, -410, 60.0],
  ['cove chapel', -1650, -438, 80.17], ['old port', -560, -190, 4.9], ['maiden temple', -5, 8, 55.72],
];

/** CITY.md 5.5: road heights at these stations, to 0.3 m. */
const STATIONS: Record<string, [number, number][]> = {
  'greece-helios': [[470, 12.0], [700, 4.6], [900, 12.1], [1154, 34.5], [1438, 59.6], [1690, 81.9], [2222, 109.9], [2311, 111.2], [2664, 94.7], [3052, 73.9], [3250, 67.5]],
  'greece-akropolis': [[0, 22.7], [276, 13.2], [414, 25.6], [672, 49.6], [820, 56.4], [946, 56.8], [1062, 46.9], [1148, 39.0], [1282, 35.8], [1982, 29.9]],
};

const track = (id: string) => roadTrack(id);

const deg = (r: number) => (r * 180) / Math.PI;

/** Smallest gap (m) from a footprint to the corridor edge (+ `wall`), as scripts/check-world.ts. */
function roadGap(t: Track, x: number, z: number, radius: number, wall = 0) {
  const segs = t.closed ? t.n : t.n - 1;
  let best = Infinity;
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % t.n, ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
    const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    const edge = t.halfW[i] * (1 - f) + t.halfW[j] * f + t.shoulder + wall;
    best = Math.min(best, Math.hypot(x - ax - dx * f, z - az - dz * f) - edge - radius);
  }
  return best;
}

/** Horizontal distance (m) from (x, z) to the nearest glide line. */
function glideLine(t: Track, x: number, z: number) {
  let best = Infinity;
  for (const g of t.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
    const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * f, z - az - dz * f));
  }
  return best;
}

/** The hour Skala at Dawn's sky shows at road metre `s` (the sweep runs on race progress). */
function dawnHour(s: number) {
  const e = EVENTS[0], t = track(e.route);
  const p = Math.min(1, Math.max(0, (s - t.sAt(t.startIndex)) / ((t.finishIndex - t.startIndex) * t.ds)));
  return sweepHour(e.sweep, p);
}

/** The sun seen from a chase camera at road metre `s` (6.5 m behind, 2.6 m up) on the dawn event:
 *  its height, its angle off the road's heading (+ = right), and the island's skyline on its bearing. */
function dawnSun(s: number) {
  const t = track('greece-helios'), e = EVENTS[0];
  const d = sunDirection(dawnHour(s), e.sweep.sunYaw);
  const i = Math.round(s / t.ds), j = i + 4;
  const hx = t.x[j] - t.x[i], hz = t.z[j] - t.z[i], hl = Math.hypot(hx, hz);
  const fx = hx / hl, fz = hz / hl;
  const ex = t.x[i] - fx * 6.5, ez = t.z[i] - fz * 6.5, ey = t.y[i] + 2.6;
  const hd = Math.hypot(d.x, d.z), ux = d.x / hd, uz = d.z / hd;
  let sky = -90;
  for (let r = 20; r <= 6000; r += 10) sky = Math.max(sky, deg(Math.atan2(Math.max(0, naturalHeight(ex + ux * r, ez + uz * r)) - ey, r)));
  const off = deg(Math.acos(Math.max(-1, Math.min(1, ux * fx + uz * fz))));
  const right = ux * t.rx[i] + uz * t.rz[i] > 0 ? 1 : -1;
  return { up: deg(Math.asin(d.y)), off: off * right, sky };
}

/** An autopilot race in Node, as ?autopilot=1 drives it (Japan's test): every car's finish, the
 *  player's time and the respawns. */
function autopilotRace(def: EventDef) {
  const t = new Track(ROUTES[def.route]());
  const race = new Race(def, t);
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
  const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  let respawns = 0;
  for (let n = 0; n < 400 / DT && !(player.finished && race.racers.every((r) => r.finished)); n++) {
    race.step(idle);
    for (const ev of race.events) if (ev.type === 'respawn') respawns++;
  }
  return { finished: race.racers.filter((r) => r.finished).length, racers: race.racers.length, playerS: player.finishMs / 1000, respawns, done: player.finished };
}

function sourceFiles(dir: string, out: string[] = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) sourceFiles(p, out);
    else if (/\.(ts|js|mjs)$/.test(f)) out.push(p);
  }
  return out;
}

export const SPECS: Spec[] = [
  {
    name: 'land heights match CITY.md 4.2 (0.15 m)',
    run: () => all(HEIGHTS, ([n, x, z, h]) => near(GREECE_LAND.height(x, z), h, 0.15, n), 'heights'),
  },
  {
    name: 'ground(): sea, black sand, beach, the caldera bands and the biome styles (CITY.md 4.3)',
    run: () => {
      const o = { r: 0, g: 0, b: 0, veg: 0, rock: 0, tone: 0 };
      const g = (x: number, z: number, h: number, ny: number) => (GREECE_LAND.ground!(x, z, h, ny, 50, 'cliff', o), { ...o });
      const sea = g(-600, 0, -12, 1);
      check(sea.b > sea.r && sea.rock === 0 && sea.veg === 0, 'the sea bed is blue');
      const sand = g(-900, -250, 1, 0.9);
      check(sand.r < 0.05 && sand.g < 0.05 && sand.veg === 0, 'black sand at the caldera foot');
      // the bands: every steep caldera face is painted rock, with the cream cap above 80 m
      const cap = g(-1180, -300, 100, 0.3), foot = g(-900, -260, 10, 0.3);
      check(cap.rock === 1 && foot.rock === 1, 'the caldera faces are painted rock');
      check(cap.r > foot.r && cap.g > foot.g, 'the pumice cap is paler than the lava foot');
      const rust = g(-900, -260, 60, 0.3);
      const sat = (c: typeof o) => (Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b)) / Math.max(c.r, c.g, c.b);
      check(sat(rust) > 0.75, `the rust band is saturated x 1.6 (${sat(rust).toFixed(2)})`);
      const v = g(-1180, -312, 111, 0.95);
      check(v.veg === 0.15 && v.rock === 0, 'Asprochori is paved village ground');
    },
  },
  {
    name: 'village and plateau biomes stand where CITY.md 4.1 puts them',
    run: () => {
      check(GREECE_LAND.biome(-1180, -312) === 'village', 'the Balcony church is in the village');
      check(GREECE_LAND.biome(-805, -540) === 'plateau', 'mill 1 is on the plateau');
    },
  },
  {
    name: 'route lengths, grades and gates as CITY.md 5.5',
    run: () => {
      const h = track('greece-helios'), a = track('greece-akropolis');
      near(h.raceEnd * h.ds, 3280, 15, 'Helios length');
      near(a.length, 2239, 10, 'Akropolis length');
      near(h.sAt(h.startIndex), 36, 2, 'Helios start s');
      for (const t of [h, a]) {
        let up = 0, down = 0;
        for (let i = 0; i <= t.raceEnd; i++) { up = Math.max(up, t.grade[i]); down = Math.min(down, t.grade[i]); }
        within(up, 0, 0.0995, `${t.def.id} steepest climb`);
        within(-down, 0, 0.0995, `${t.def.id} steepest descent`);
      }
      const gh = h.gates[0], ga = a.gates[0];
      near(gh.apex, 8.4, 0.5, 'Icarus apex');
      near(ga.apex, 9.5, 0.5, 'Lion Leap apex');
      near(Math.hypot(gh.target[0] - gh.start[0], gh.target[2] - gh.start[2]), 224, 3, 'Icarus span');
      near(Math.hypot(ga.target[0] - ga.start[0], ga.target[2] - ga.start[2]), 225, 3, 'Lion Leap span');
    },
  },
  {
    name: 'road heights at the stations (0.3 m)',
    run: () => all(Object.entries(STATIONS).flatMap(([id, l]) => l.map(([s, y]) => [id, s, y] as const)), ([id, s, y]) => {
      const t = track(id);
      near(t.y[Math.round(s / t.ds) % t.n], y, 0.3, `${id} s ${s}`);
    }, 'stations'),
  },
  {
    name: 'ramps and rings follow the contract; the first race\'s kicker at race m 150-600',
    run: () => {
      for (const id of Object.keys(ROUTES)) {
        const t = new Track(ROUTES[id]());
        const bad = [...validateRamps(t), ...validateRings(t)];
        check(bad.length === 0, `${id}: ${bad.join('; ')}`);
      }
      const first = EVENTS[0];
      const t = track(first.route);
      const kick = (t.def.ramps ?? []).find((r) => r.kind === 'kicker');
      check(!!kick, 'the first race has a kicker');
      within(kick!.s - t.sAt(t.startIndex), 150, 600, 'first kicker race m');
    },
  },
  {
    name: 'roadGrid is within 2 m of brute force',
    run: () => {
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const pts = Array.from({ length: 500 }, () => [-2100 + rnd() * 2800, -700 + rnd() * 1100] as const);
      all(pts, ([x, z]) => {
        for (const id of ROAD_IDS) {
          const t = track(id);
          let best = Infinity;
          const segs = t.closed ? t.n : t.n - 1;
          for (let i = 0; i < segs; i++) {
            const j = (i + 1) % t.n, ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
            const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
            best = Math.min(best, Math.hypot(x - ax - dx * f, z - az - dz * f));
          }
          near(dist(id, x, z), best, 2, `${id} at (${x.toFixed(0)}, ${z.toFixed(0)})`);
        }
      }, 'roadGrid');
    },
    timeout: 30000,
  },
  {
    name: 'the cup: five events through the day, all "Clear", every rival racing',
    run: () => {
      check(CHAMPIONSHIPS.length === 1 && CHAMPIONSHIPS[0].name === 'Helionisos Cup', 'one cup, the Helionisos Cup');
      check(CHAMPIONSHIPS[0].events.join() === EVENTS.map((e) => e.id).join(), 'the cup runs every event in order');
      for (let k = 1; k < EVENTS.length; k++) check(EVENTS[k].sweep.from > EVENTS[k - 1].sweep.from, `${EVENTS[k].id} starts later in the day`);
      for (const e of EVENTS) check(weatherLabel(e) === 'Clear', `${e.id} is labelled ${weatherLabel(e)}`);
      const racing = new Set(EVENTS.flatMap((e) => e.rivals));
      for (const r of RIVALS) check(racing.has(r.id), `${r.id} races in the cup`);
    },
  },
  {
    name: 'placeProps keeps every fixed prop on both routes',
    run: () => {
      for (const id of ROAD_IDS) {
        const t = track(id);
        const want = kit.props.fixed!(t).length;
        const got = placeProps(t).length;
        check(got >= want, `${id}: ${want - got} of ${want} fixed props dropped`);
      }
    },
    timeout: 30000,
  },
  {
    name: 'every number of CITY.md 5.5 on the engine Track',
    run: () => {
      const h = track('greece-helios'), a = track('greece-akropolis');
      // start and finish
      near(h.x[h.startIndex], 34.0, 0.3, 'Helios start x'); near(h.y[h.startIndex], 22.4, 0.3, 'Helios start y'); near(h.z[h.startIndex], 267.9, 0.3, 'Helios start z');
      near(h.sAt(h.finishIndex), 3250, 2, 'Helios finish s');
      near(h.x[h.finishIndex], -1962.1, 0.5, 'Helios finish x'); near(h.y[h.finishIndex], 67.5, 0.3, 'Helios finish y'); near(h.z[h.finishIndex], -336.3, 0.5, 'Helios finish z');
      near(a.x[a.startIndex], 40, 0.3, 'Akropolis start x'); near(a.y[a.startIndex], 22.7, 0.3, 'Akropolis start y'); near(a.z[a.startIndex], 268, 0.3, 'Akropolis start z');
      // grades: the steepest where 5.5 says, and nothing over 10 %
      const steep = (t: Track) => {
        let up = 0, us = 0, dn = 0, ds = 0, over = 0;
        for (let i = 0; i <= t.raceEnd; i++) {
          if (t.grade[i] > up) { up = t.grade[i]; us = t.sAt(i); }
          if (t.grade[i] < dn) { dn = t.grade[i]; ds = t.sAt(i); }
          if (Math.abs(t.grade[i]) > 0.1) over += t.ds;
        }
        return { up, us, dn, ds, over };
      };
      const sh = steep(h), sa = steep(a);
      near(sh.up * 100, 9.6, 0.15, 'Helios steepest climb %'); near(sh.us, 1136, 8, 'Helios steepest climb s');
      near(-sh.dn * 100, 9.7, 0.15, 'Helios steepest descent %'); near(sh.ds, 2796, 8, 'Helios steepest descent s');
      near(sa.up * 100, 9.88, 0.07, 'Akropolis steepest climb %'); near(sa.us, 640, 8, 'Akropolis steepest climb s');
      near(-sa.dn * 100, 9.49, 0.15, 'Akropolis steepest descent %'); near(sa.ds, 972, 8, 'Akropolis steepest descent s');
      check(sh.over === 0 && sa.over === 0, 'no road over 10 %');
      // the bridge
      let b0 = -1, b1 = -1, hb = 0;
      for (let i = 0; i < a.n; i++) if (a.bridge[i]) { if (b0 < 0) b0 = i; b1 = i; }
      for (let i = 0; i < h.n; i++) if (h.bridge[i]) hb++;
      check(hb === 0, 'Helios Run has no bridge');
      near(a.sAt(b0), 974.3, 3, 'bridge from'); near(a.sAt(b1), 1152.3, 3, 'bridge to'); near(a.sAt(b1) - a.sAt(b0), 178, 6, 'bridge span');
      // the glides
      const G: [Track, number[], number[], number, number, number, number, number][] = [
        [h, [-1540.5, 96.2, -333.1], [-1764.2, 74.1, -339.3], 224, 8.4, 22.1, 2664, 3052],
        [a, [189.0, 58.4, -15.9], [413.9, 36.0, -10.8], 225, 9.5, 22.4, 946, 1282],
      ];
      for (const [t, st, tg, span, apex, drop, lip, land] of G) {
        const g = t.gates[0], id = t.def.id;
        for (let k = 0; k < 3; k++) { near(g.start[k], st[k], 0.3, `${id} glide start ${k}`); near(g.target[k], tg[k], 0.3, `${id} glide target ${k}`); }
        near(Math.hypot(g.target[0] - g.start[0], g.target[2] - g.start[2]), span, 3, `${id} span`);
        near(g.apex, apex, 0.5, `${id} apex`);
        near(g.start[1] - g.target[1], drop, 1, `${id} drop`);
        near(t.sAt(g.launch), lip, 4, `${id} lip s`);
        near(t.sAt(g.land), land, 6, `${id} landing s`);
      }
      // deepest cut and highest fill (off the bridge, before the run-off)
      const cutFill = (t: Track) => {
        let cut = 0, cs = 0, fill = 0, fs = 0;
        for (let i = 0; i <= t.raceEnd; i++) {
          const d = t.y[i] - naturalHeight(t.x[i], t.z[i]);
          if (-d > cut) { cut = -d; cs = t.sAt(i); }
          if (!t.bridge[i] && d > fill) { fill = d; fs = t.sAt(i); }
        }
        return { cut, cs, fill, fs };
      };
      const ch = cutFill(h), ca = cutFill(a);
      near(ch.cut, 3.5, 0.2, 'Helios deepest cut'); near(ch.cs, 1108, 10, 'Helios deepest cut s');
      near(ch.fill, 5.0, 0.2, 'Helios highest fill'); near(ch.fs, 716, 10, 'Helios highest fill s');
      near(ca.cut, 6.0, 0.2, 'Akropolis deepest cut'); near(ca.cs, 386, 10, 'Akropolis deepest cut s');
      near(ca.fill, 7.0, 0.2, 'Akropolis highest fill'); near(ca.fs, 1154, 10, 'Akropolis highest fill s');
    },
  },
  {
    name: 'rings sit where CITY.md 5.3 resolves them (1 m); kickers clear of drift zones and the finish',
    run: () => {
      const WANT: Record<string, [number, number, number][]> = {
        'greece-helios': [[-304.1, 20.2, 59.2], [-1652.3, 93.5, -336.2]],
        'greece-akropolis': [[261.1, 37.3, 270.1], [312.7, 55.4, -13.1]],
      };
      for (const id of ROAD_IDS) {
        const t = track(id), got = resolveRings(t);
        check(got.length === WANT[id].length, `${id}: ${got.length} rings`);
        WANT[id].forEach(([x, y, z], k) => {
          const r = got[k];
          check(!!r, `${id} ring ${k} resolves`);
          const d = Math.hypot(r!.x - x, r!.y - y, r!.z - z);
          check(d <= 1, `${id} ring ${k} is ${d.toFixed(2)} m from (${x}, ${y}, ${z})`);
        });
        const finish = t.closed ? t.length : t.sAt(t.finishIndex);
        for (const r of PLACEMENTS[id].ramps) {
          if (r.kind !== 'kicker') continue;
          for (const z of t.def.driftZones ?? []) check(r.s < z.from || r.s - (r.len ?? 14) > z.to, `${id} kicker at s ${r.s} sits in the drift zone ${z.name}`);
          check(finish - r.s >= 250, `${id} kicker at s ${r.s} is ${(finish - r.s).toFixed(0)} m before the finish`);
        }
        check(rampFlightZones(t.def).length === PLACEMENTS[id].ramps.length, `${id}: a flight zone per ramp`);
      }
    },
  },
  {
    name: 'every check entry clears both corridors (CITY.md 7.6)',
    run: () => {
      for (const id of ROAD_IDS) {
        const t = track(id);
        const items = placeProps(t).filter((p) => (CHECK_KINDS as readonly string[]).includes(p.kind) || p.kind === 'lion');
        const want = siteChecks(t).length;
        check(items.length === want, `${id}: ${items.length} of ${want} check entries and lions placed`);
        all(items, (p: PropItem) => {
          if (p.arch) {
            const { half, post } = p.arch;
            const ux = Math.cos(p.rot), uz = -Math.sin(p.rot);
            for (const side of [-1, 1]) {
              const x = p.x + ux * half * side, z = p.z + uz * half * side;
              const wall = roadGap(t, x, z, post, 0.4);
              const near0 = roadGap(t, x, z, 0) < 30;
              check(wall >= 3.0, `${id} ${p.kind} post ${side}: ${wall.toFixed(2)} m beyond the wall line`);
              if (near0) check(t.barrierAt(t.nearestGlobal(x, z)) === 'stone', `${id} ${p.kind} post ${side}: a stone barrier in front`);
            }
            return;
          }
          const gap = roadGap(t, p.x, p.z, p.radius);
          check(gap >= 5.0, `${id} ${p.kind} at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}): ${gap.toFixed(2)} m beyond the corridor`);
          const fly = glideLine(t, p.x, p.z) - p.radius;
          check(fly - GLIDE_HALF_WIDTH >= 4, `${id} ${p.kind}: ${(fly - GLIDE_HALF_WIDTH).toFixed(1)} m from a glide band`);
          if (p.height > 10) check(fly >= 28.6, `${id} ${p.kind} (tall): ${fly.toFixed(1)} m + r from a glide line (needs 28.6)`);
        }, `${id} check entries`);
      }
    },
    timeout: 30000,
  },
  {
    name: 'roadGrid builds each route in under 200 ms',
    run: () => {
      for (const id of ROAD_IDS) {
        track(id);
        const t0 = performance.now();
        buildGrid(id);
        const ms = performance.now() - t0;
        check(ms < 200, `${id}: grid built in ${ms.toFixed(0)} ms`);
      }
    },
  },
  {
    name: 'the events and the cup as CITY.md 11.1',
    run: () => {
      const want: [string, string, string, number, number, number, number][] = [
        ['greece-skala-dawn', 'sprint', 'greece-helios', 1, 5.9, 7.1, 0.25],
        ['greece-akropolis-ring', 'circuit', 'greece-akropolis', 2, 10.0, 10.9, 0],
        ['greece-noon-drift', 'drift', 'greece-akropolis', 2, 12.0, 12.4, 0],
        ['greece-parthenon-sunset', 'sunset', 'greece-akropolis', 2, 17.7, PARTHENON_SUNSET.hour, PARTHENON_SUNSET.yaw],
        ['greece-helios-run', 'sprint', 'greece-helios', 1, 18.68, 19.08, -0.156],
      ];
      check(EVENTS.length === 5, `${EVENTS.length} events`);
      want.forEach(([id, type, route, laps, from, to, yaw], k) => {
        const e = EVENTS[k];
        check(e.id === id && e.type === type && e.route === route && e.laps === laps, `event ${k} is ${e.id} (${e.type}, ${e.route}, ${e.laps} laps)`);
        check(e.sweep.from === from && e.sweep.to === to && e.sweep.sunYaw === yaw, `${id}'s sweep`);
        check(e.classes.length === 4, `${id} allows every class`);
      });
      check(CHAMPIONSHIPS[0].id === 'greece-cup' && CHAMPIONSHIPS[0].bonus === 15000, 'the cup id and bonus');
      const drift: Record<string, string> = {
        'greece-helios': '290-370 Agora corner, 1100-1500 The Skala, 2680-3040 Round the cove',
        'greece-akropolis': '220-330 Agora corner, 560-700 Propylaia bends, 960-1110 Lion Arches, 1420-1760 Lykeion sweep',
      };
      for (const id of ROAD_IDS) {
        const got = (track(id).def.driftZones ?? []).map((z) => `${z.from}-${z.to} ${z.name}`).join(', ');
        check(got === drift[id], `${id} drift zones: ${got}`);
      }
    },
  },
  {
    name: 'the dawn: the sun clears the sea at hairpin 1 and leads up Skala leg B; the grid lamps lit',
    run: () => {
      const h1 = dawnSun(1190);
      within(h1.up, 1, 3, 'sun height at hairpin 1\'s exit (deg)');
      check(h1.up > h1.sky, `at hairpin 1's exit the sun (${h1.up.toFixed(2)} deg) is above the skyline (${h1.sky.toFixed(2)} deg)`);
      const b = dawnSun(1300);
      within(b.up, 1.5, 3.5, 'sun height on Skala leg B (deg)');
      within(b.off, 10, 30, 'sun right of the road on Skala leg B (deg)');
      const e = EVENTS[0], t = track(e.route), atm = createAtmosphere();
      evaluate(atm, sweepHour(e.sweep, 0), sweepWeather(e.sweep, 0), e.sweep.sunYaw, e.sweep.baseCloud, cityKeys(SKY));
      check(atm.lights >= 0.45, `the grid's lights ${atm.lights.toFixed(2)} (want >= 0.45)`);
      check(t.startIndex > 0, 'Helios Run starts down the road');
    },
  },
  {
    name: 'the sun sets behind the Parthenon from the Dig Ramp; Helios Run\'s sun at 19.007 h',
    run: () => {
      const from = [296.1, 32.2, 270.3], at = [62, 75.3, 76];
      const d = [at[0] - from[0], at[1] - from[1], at[2] - from[2]];
      const sun = sunDirection(PARTHENON_SUNSET.hour, PARTHENON_SUNSET.yaw);
      const cos = (sun.x * d[0] + sun.y * d[1] + sun.z * d[2]) / Math.hypot(d[0], d[1], d[2]);
      within(deg(Math.acos(Math.min(1, cos))), 0, 0.3, 'Parthenon sunset off by (deg)');
      const e = EVENTS.find((x) => x.id === 'greece-parthenon-sunset')!;
      check(e.sweep.to === PARTHENON_SUNSET.hour && e.deadline === PARTHENON_SUNSET.hour && e.sweep.sunYaw === PARTHENON_SUNSET.yaw, 'event 4 uses PARTHENON_SUNSET');
      const hr = EVENTS.find((x) => x.id === 'greece-helios-run')!;
      const s2 = sunDirection(19.007, hr.sweep.sunYaw);
      near(deg(Math.atan2(s2.x, s2.z)), -79.8, 0.5, 'Helios Run sun bearing');
      near(deg(Math.asin(s2.y)), 1.2, 0.3, 'Helios Run sun height');
    },
  },
  {
    name: 'an autopilot race: Skala at Dawn, five rivals, every car home, no respawns, under 130 s',
    run: () => {
      const r = autopilotRace(EVENTS[0]);
      check(r.done, 'the player finished');
      check(r.finished === r.racers && r.racers === 6, `${r.finished} of ${r.racers} cars finished`);
      check(r.respawns === 0, `${r.respawns} respawns`);
      within(r.playerS, 0, 130, 'player time (s)');
    },
    timeout: 60000,
  },
  {
    name: 'an autopilot race: Akropolis Ring, five rivals, every car home, no respawns, under 170 s',
    run: () => {
      const r = autopilotRace(EVENTS[1]);
      check(r.done, 'the player finished');
      check(r.finished === r.racers && r.racers === 6, `${r.finished} of ${r.racers} cars finished`);
      check(r.respawns === 0, `${r.respawns} respawns`);
      within(r.playerS, 0, 170, 'player time (s)');
    },
    timeout: 60000,
  },
  {
    name: 'no lettering: nothing under src/cities/greece draws text',
    run: () => {
      const bad = new RegExp(['fill', 'Text|stroke', 'Text'].join(''));
      const hits = sourceFiles(fileURLToPath(new URL('..', import.meta.url))).filter((f) => bad.test(readFileSync(f, 'utf8')));
      check(hits.length === 0, `text drawing in ${hits.join(', ')}`);
    },
  },
];
