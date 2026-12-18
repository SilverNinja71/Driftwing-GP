// Sumaúma Falls (the Amazon): one describe block per build package (CITY.md 2.1). Each package
// edits only its own block, so merges touch separate hunks.

import { describe, it } from 'vitest';

// ---------------------------------------------------------------- P1

// P1's imports sit with its block (imports are hoisted), each a namespace with a p1 prefix, so
// the other packages' blocks can import what they like without a clash.
import * as p1Track from '../../src/world/track';
import * as p1Place from '../../src/world/placements';
import * as p1Tod from '../../src/render/tod';
import * as p1Props from '../../src/world/propsLayout';
import * as p1Cities from '../../src/cities';
import * as p1Terrain from '../../src/cities/amazon/terrain';
import * as p1Land from '../../src/cities/amazon/land';
import * as p1Places from '../../src/cities/amazon/places';
import * as p1Routes from '../../src/cities/amazon/routes';
import * as p1Events from '../../src/cities/amazon/events';
import * as p1Radio from '../../src/cities/amazon/radio';
import * as p1Sky from '../../src/cities/amazon/sky';
import * as p1Checks from '../../src/cities/amazon/checks';
import * as p1RoadDist from '../../src/cities/amazon/roadDist';
import { amazon as p1Amazon } from '../../src/cities/amazon';

describe('P1 ground, routes and events', () => {
  const timed = (id: string) => {
    const t0 = performance.now();
    const t = new p1Track.Track(p1Routes.ROUTES[id]());
    return { t, ms: performance.now() - t0 };
  };
  const S = timed('amazon-canopy'), C = timed('amazon-varzea');
  const sprint = S.t, circuit = C.t;
  const tracks = [sprint, circuit];
  const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;
  /** smallest gap (m) from a disc to the corridor edge of either route */
  const corridorGap = (x: number, z: number, r: number) => {
    let best = Infinity;
    for (const t of tracks) {
      const n = t.closed ? t.n : t.n - 1;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % t.n;
        const ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az;
        const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u) - (t.halfW[i] + t.shoulder) - r);
      }
    }
    return best;
  };

  it('holds the heights and zones of CITY.md 4.2 (±0.15 m)', ({ expect }) => {
    const P: [number, number, number, string][] = [
      [430, -415, 52.66, 'clearing'], [290, -345, 50.49, 'clearing'], [-565, -42, 5.13, 'varzea'], [476.8, -199.8, 49.46, 'terra'],
      [471.2, -168.2, 45.33, 'face'], [150, -472, 38.04, 'gorge'], [70, 478, 3.0, 'varzea'], [108, 540, 4.28, 'varzea'],
      [1295, 384, 0.58, 'beach'], [1295, 345, 3.46, 'varzea'], [230, -398, 51.07, 'clearing'], [-235, 518, -0.7, 'river'],
      [-360, 108, 0.4, 'beach'], [123.4, -505, 52.53, 'terra'], [171.1, -473.6, 52.32, 'terra'],
    ];
    for (const [x, z, h, zone] of P) {
      expect(p1Terrain.amazonHeight(x, z), `(${x}, ${z})`).toBeCloseTo(h, 0);
      expect(near(p1Terrain.amazonHeight(x, z), h, 0.15), `(${x}, ${z})`).toBe(true);
      // the table's zones; its '(clearing)' rows are clearings to the kit, as is the Mother Tree's glade
      expect(p1Terrain.zoneAt(x, z), `(${x}, ${z})`).toBe(zone === 'clearing' ? 'terra' : zone);
      if (zone === 'clearing') expect(p1Land.biomeAt(x, z)).toBe('clearing');
    }
    // the Sun Terrace is terra firme inside its clearing; the tepuis left the land
    expect(p1Terrain.amazonHeight(520, -2900)).toBeLessThan(200);
    // the plateau river holds water at 47.5, never over the gorge's pit
    expect(p1Terrain.plateauWaterAt(140, -800)).toBe(p1Places.AMZ.plateauWater);
    expect(p1Terrain.plateauWaterAt(150, -430)).toBeNull();
    expect(p1Amazon.land.waters[0].level).toBe(47.5);
  });

  it('paints the ground in range for every biome', ({ expect }) => {
    const o = { r: 0, g: 0, b: 0, veg: 0, rock: 0, tone: 0 };
    for (const [x, z] of [[430, -415], [-565, -42], [471.2, -168.2], [150, -472], [1295, 384], [-235, 518], [290, -345], [-300, 540], [600, 900], [140, -800]]) {
      for (const rd of [0, 2, 20, 99]) {
        const h = p1Terrain.amazonHeight(x, z);
        p1Land.ground(x, z, h, 0.8, rd, 'canopy', o);
        for (const v of [o.r, o.g, o.b, o.veg, o.rock]) expect(v >= 0 && v <= 1, `(${x}, ${z})`).toBe(true);
        expect(o.tone >= 0 && o.tone <= 2, `(${x}, ${z})`).toBe(true);
      }
    }
  });

  it('builds each route fast (logged; fails only on a gross slowdown)', ({ expect }) => {
    // the best of three, so a busy machine's first, cold build doesn't decide it
    const best = (id: string, first: number) => Math.min(first, timed(id).ms, timed(id).ms);
    // about 30-60 ms on a quiet machine; logged, and only a gross slowdown fails under load
    const bs = best('amazon-canopy', S.ms), bc = best('amazon-varzea', C.ms);
    console.log(`amazon Track builds: best of 3 ${bs.toFixed(0)} / ${bc.toFixed(0)} ms`);
    expect(bs).toBeLessThan(1200);
    expect(bc).toBeLessThan(1200);
  });

  it('pins the sprint\'s numbers (CITY.md 5.4)', ({ expect }) => {
    const t = sprint;
    expect(near(t.length, 3870, 2)).toBe(true);
    expect(t.sAt(t.startIndex)).toBe(36);
    expect(t.sAt(t.finishIndex)).toBe(3840);
    let minR = Infinity, minAt = 0, maxG = 0, maxAt = 0;
    for (let i = 0; i <= t.raceEnd; i++) {
      const r = 1 / Math.max(Math.abs(t.curv[i]), 1e-6);
      if (r < minR) { minR = r; minAt = t.sAt(i); }
      if (Math.abs(t.grade[i]) > maxG) { maxG = Math.abs(t.grade[i]); maxAt = t.sAt(i); }
    }
    expect(near(minR, 22.7, 0.3) && near(minAt, 2186, 4)).toBe(true);
    expect(near(maxG, 0.099, 0.002) && near(maxAt, 1590, 4)).toBe(true);
    expect(maxG).toBeLessThanOrEqual(0.1);
  });

  it('pins the circuit\'s numbers (CITY.md 5.4)', ({ expect }) => {
    const t = circuit;
    expect(near(t.length, 1829, 2)).toBe(true);
    let minR = Infinity, maxG = 0;
    for (let i = 0; i < t.n; i++) {
      minR = Math.min(minR, 1 / Math.max(Math.abs(t.curv[i]), 1e-6));
      maxG = Math.max(maxG, Math.abs(t.grade[i]));
    }
    expect(near(minR, 35.6, 0.3)).toBe(true);
    expect(near(maxG, 0.077, 0.002)).toBe(true);
  });

  it('keeps the sprint 71 m from itself where it doubles back', ({ expect }) => {
    const t = sprint;
    let best = Infinity;
    for (let i = 0; i <= t.raceEnd; i += 1) {
      for (let j = i + 75; j <= t.raceEnd; j += 1) { // 150 m of road apart
        const d = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]);
        if (d < best) best = d;
      }
    }
    expect(near(best, 71.0, 1.5), `${best.toFixed(1)} m`).toBe(true);
  });

  /** Bridge stretches (road m) and the deck's height at each end. */
  const bridges = (t: p1Track.Track) => {
    const out: [number, number, number, number][] = [];
    const end = t.closed ? t.n : t.raceEnd + 1;
    let a = -1;
    for (let i = 0; i <= end; i++) {
      const b = i < end && t.bridge[i] === 1;
      if (b && a < 0) a = i;
      if (!b && a >= 0) { out.push([t.sAt(a), t.sAt(i - 1), t.y[a], t.y[i - 1]]); a = -1; }
    }
    return out;
  };

  it('puts the bridges where CITY.md 5.4 says (±2 m)', ({ expect }) => {
    const want: [number, number, number, number][] = [[780, 822, 5.0, 5.0], [1178, 1560, 9.5, 45.5], [2076, 2112, 53.4, 53.4], [2732, 2944, 39.5, 19.0]];
    const got = bridges(sprint);
    expect(got.length).toBe(want.length);
    got.forEach((g, k) => {
      for (let m = 0; m < 2; m++) expect(near(g[m], want[k][m], 2), `sprint span ${k}`).toBe(true);
      for (let m = 2; m < 4; m++) expect(near(g[m], want[k][m], 0.15), `sprint deck ${k}`).toBe(true);
    });
    const c = bridges(circuit);
    expect(c.length).toBe(1);
    expect(near(c[0][0], 1207, 2) && near(c[0][1], 1579, 2) && near(c[0][2], 1.8, 0.05)).toBe(true);
  });

  it('opens the edges CITY.md 5.4 says (±4 m), with open edges and Brink off', ({ expect }) => {
    const open = (t: p1Track.Track) => {
      let m = 0;
      for (let i = 0; i < (t.closed ? t.n : t.raceEnd + 1); i++) if (t.barrierAt(i) === 'none') m += t.ds;
      return m;
    };
    expect(near(open(sprint), 956, 4)).toBe(true);
    expect(near(open(circuit), 172, 4)).toBe(true);
    expect(p1Places.OPEN_EDGES).toBe(false);
    expect(p1Places.BRINK_OPEN).toBe(false);
  });

  it('builds no open or one-sided zone while OPEN_EDGES and BRINK_OPEN are false', ({ expect }) => {
    for (const t of tracks) {
      for (const z of t.def.barrierZones ?? []) {
        expect(z.open, `${t.def.id} ${z.from}`).toBeUndefined();
        expect(z.side, `${t.def.id} ${z.from}`).toBeUndefined();
      }
    }
    // the zones as before Stage 0: kinds and stretches unchanged
    expect(sprint.def.barrierZones!.map((z) => [z.from, z.to, z.kind])).toEqual([
      [765, 840, 'none'], [1150, 1585, 'none'], [2064, 2124, 'wood'], [2236, 2612, 'stone'], [2612, 3058, 'none'],
    ]);
    expect(circuit.def.barrierZones!.map((z) => [z.from, z.to, z.kind])).toEqual([[1195, 1318, 'none'], [1543, 1592, 'none']]);
    // with the flag set, a stretch becomes one open zone per side
    expect(p1Routes.edgeZone(765, 840, 'none', true)).toEqual([
      { from: 765, to: 840, kind: 'none', side: -1, open: true }, { from: 765, to: 840, kind: 'none', side: 1, open: true },
    ]);
    expect(p1Routes.edgeZone(765, 840, 'none', false)).toEqual([{ from: 765, to: 840, kind: 'none' }]);
  });

  it('falls 3 m below the road on both routes, and nobody cheers at the Causeway Step\'s open lip', ({ expect }) => {
    for (const t of tracks) expect(t.def.fall).toEqual({ depth: 3 });
    const step = sprint.def.ramps!.find((r) => r.s === 2680)!;
    expect(step.crowd).toBe(false);
    for (const r of [...sprint.def.ramps!, ...circuit.def.ramps!]) if (r !== step) expect(r.crowd).toBeUndefined();
  });

  it('flies the two wing gates as pinned, and GATE_LINES match Track\'s glides (±0.05 m)', ({ expect }) => {
    const want = [
      { t: sprint, lip: 1962, land: 2234, span: 198, round: 272, apex: 7.8, lat: 4.9 },
      { t: circuit, lip: 1301, land: 1569, span: 228, round: 268, apex: 5.0, lat: 4.87 },
    ];
    for (const w of want) {
      const g = w.t.gates[0];
      expect(near(w.t.sAt(g.launch), w.lip, 2) && near(w.t.sAt(g.land), w.land, 2)).toBe(true);
      expect(near(g.span, w.span, 1)).toBe(true);
      let road = 0;
      for (let i = g.launch; i !== g.land; i = w.t.idx(i + 1)) road += w.t.ds;
      expect(near(road, w.round, 2)).toBe(true);
      expect(near(g.apex, w.apex, 0.05)).toBe(true);
      const line = p1Places.GATE_LINES.find((l) => l.route === w.t.def.id)!;
      for (let k = 0; k < 3; k++) {
        expect(near(line.start[k], g.start[k], 0.05)).toBe(true);
        expect(near(line.target[k], g.target[k], 0.05)).toBe(true);
      }
      expect(near(line.lat, (g.side * (g.latIn + g.latOut)) / 2, 0.05)).toBe(true);
      expect(near(line.lat, w.lat, 0.05)).toBe(true);
      expect(near(line.apex, g.apex, 0.05)).toBe(true);
      // the glide's mid-point keeps to glideShape
      const mid = (line.start[1] + line.target[1]) / 2 + line.apex * p1Track.glideShape(0.5);
      expect(mid).toBeGreaterThan(Math.max(line.start[1], line.target[1]));
    }
  });

  it('passes the contract\'s ramp and ring rules, with flight zones and rings as pinned', ({ expect }) => {
    for (const t of tracks) {
      expect(p1Place.validateRamps(t), t.def.id).toEqual([]);
      expect(p1Place.validateRings(t), t.def.id).toEqual([]);
    }
    const zones = (t: p1Track.Track) => p1Place.rampFlightZones(t.def).map((z) => [z.from, z.to]);
    expect(zones(sprint)).toEqual(p1Places.FLIGHT_SPANS['amazon-canopy']);
    expect(zones(circuit)).toEqual(p1Places.FLIGHT_SPANS['amazon-varzea']);
    const rings: [p1Track.Track, [number, number, number, number][]][] = [
      [sprint, [[-235.1, 13.4, 115.1, -1.571], [-469.7, 14.7, 67.9, -2.442], [149.3, 60.5, -427.4, 1.596], [591.5, 49.9, -165.6, 1.414]]],
      [circuit, [[-368.7, 13.5, 230.7, -0.489], [-235.1, 7.5, 549.9, 1.592]]],
    ];
    for (const [t, want] of rings) {
      const got = p1Place.resolveRings(t);
      expect(got.length).toBe(want.length);
      got.forEach((q, k) => {
        expect(q, `${t.def.id} ring ${k}`).not.toBeNull();
        expect(near(q!.x, want[k][0], 0.2) && near(q!.y, want[k][1], 0.2) && near(q!.z, want[k][2], 0.2), `${t.def.id} ring ${k}`).toBe(true);
        expect(near(q!.yaw, want[k][3], 0.002), `${t.def.id} ring ${k} yaw`).toBe(true);
      });
    }
    // the first race's kicker: the Hollow Jump's lip 590 race m in (the brief's 150-600)
    const first = Math.min(...(sprint.def.ramps ?? []).filter((r) => r.kind === 'kicker').map((r) => r.s)) - sprint.sAt(sprint.startIndex);
    expect(first).toBe(590);
    expect(first >= 150 && first <= 600).toBe(true);
  });

  it('keeps checkpoints, kickers and drift zones apart (CITY.md 5.4)', ({ expect }) => {
    const cps = sprint.checkpoints.map((k) => sprint.sAt(k)).filter((s) => s !== sprint.sAt(sprint.finishIndex));
    expect(cps).toEqual([406, 776, 1146, 1516, 1886, 2256, 2626, 2996, 3366]);
    for (const t of tracks) {
      const ramps = t.def.ramps ?? [];
      const zones = p1Place.rampFlightZones(t.def);
      for (const k of t.checkpoints) {
        const s = t.sAt(k);
        for (const z of zones) expect(s > z.from && s < z.to, `${t.def.id} checkpoint ${s}`).toBe(false);
        for (const r of ramps) expect(s > r.s - (r.len ?? 16) - 2 && s < r.s + 2, `${t.def.id} checkpoint ${s} on a kicker`).toBe(false);
      }
      for (const d of t.def.driftZones ?? []) {
        for (const r of ramps) {
          const lo = r.s - (r.len ?? 16);
          expect(r.s > d.from && lo < d.to, `${t.def.id} kicker ${r.s} in ${d.name}`).toBe(false);
        }
      }
    }
  });

  it('keeps every check entry on legal ground, clear of both roads, and placed', ({ expect }) => {
    // The placer keeps its own 0.5 m margin over check-world's 4 m and leaves out fixed props inside
    // it: these stand 4.0-4.5 m out (legal, but not placed). The Brink anchors now stand 4.7 m out
    // (P8 moved them; P8's block holds them to 4.5 m).
    const unplaced = new Set(['platform-trunk', 'jaguar', 'leap-pole', 'lily-pole', 'brink-anchor']);
    for (const t of tracks) {
      const fixed = p1Checks.checkProps(t);
      const placed = p1Props.placeProps(t).filter((p) => p1Checks.CHECK_KINDS.has(p.kind));
      for (const f of fixed) {
        const got = placed.some((p) => p.kind === f.kind && p.x === f.x && p.z === f.z);
        if (!unplaced.has(f.kind)) expect(got, `${t.def.id}: ${f.kind} at (${f.x.toFixed(1)}, ${f.z.toFixed(1)}) placed`).toBe(true);
        if (f.arch || f.water) continue;
        const r = f.radius ?? p1Checks.CHECK_SIZES[f.kind].radius;
        const gap = corridorGap(f.x, f.z, r);
        if (f.kind === 'brink-anchor') expect(gap).toBeGreaterThan(2.5);
        else if (!f.underGlide) expect(gap, `${f.kind} at (${f.x.toFixed(1)}, ${f.z.toFixed(1)})`).toBeGreaterThanOrEqual(4);
        expect(p1Terrain.amazonHeight(f.x, f.z), `${f.kind} at (${f.x.toFixed(1)}, ${f.z.toFixed(1)}) on water`).toBeGreaterThan(0);
      }
    }
    // about 40 root fins plus the Hollow's five butt flanges
    const fins = p1Places.ROOT_FINS.filter((f) => !f.flange);
    expect(fins.length >= 35 && fins.length <= 45).toBe(true);
    expect(p1Places.ROOT_FINS.filter((f) => f.flange).length).toBe(5);
    for (const f of fins) expect(f.h >= 2 && f.h <= 6 && f.len >= 8 && f.len <= 16).toBe(true);
  });

  it('keeps overhead things out of the flight zones and tall things off the glides (§11.4)', ({ expect }) => {
    const lineGap = (l: p1Places.GateLine, x: number, z: number) => {
      const ax = l.start[0], az = l.start[2], dx = l.target[0] - ax, dz = l.target[2] - az;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - ax - dx * u, z - az - dz * u);
    };
    for (const t of tracks) {
      const zones = p1Place.rampFlightZones(t.def);
      const inZone = (s: number) => zones.some((z) => s >= z.from && s <= z.to);
      for (const f of p1Checks.checkProps(t)) {
        const height = f.height ?? p1Checks.CHECK_SIZES[f.kind].height;
        const r = f.radius ?? p1Checks.CHECK_SIZES[f.kind].radius;
        if (f.arch) {
          // the beam over a flight zone is at least road + 16 m
          const i = t.nearestGlobal(f.x, f.z);
          if (inZone(t.sAt(i))) expect((f.y ?? 0) + f.arch.clear - t.y[i], `${f.kind} over s ${t.sAt(i)}`).toBeGreaterThanOrEqual(16 - 1e-6);
          continue;
        }
        if (height <= 10) continue;
        for (const l of p1Places.GATE_LINES) expect(lineGap(l, f.x, f.z) - r, `${f.kind} from ${l.name}`).toBeGreaterThanOrEqual(28.6);
        // 20 m beyond the corridor of every flight zone's road
        for (const z of zones) {
          for (let s = z.from; s <= z.to; s += t.ds) {
            const i = t.idx(Math.round(s / t.ds));
            const gap = Math.hypot(f.x - t.x[i], f.z - t.z[i]) - (t.halfW[i] + t.shoulder) - r;
            expect(gap, `${f.kind} near ${t.def.id} s ${s}`).toBeGreaterThanOrEqual(20);
          }
        }
      }
    }
  });

  it('leaves room for the causeway\'s crowd group behind the ruin wall', ({ expect }) => {
    const i = sprint.idx(Math.round(2575 / sprint.ds));
    const p = sprint.pointAt(i, sprint.halfW[i] + sprint.shoulder + 6);
    expect(corridorGap(p.x, p.z, 1.5)).toBeGreaterThanOrEqual(4);
    expect(p1Terrain.amazonHeight(p.x, p.z)).toBeGreaterThan(1);
  });

  it('builds the road-distance grid fast and true (within 2 m of brute force)', ({ expect }) => {
    // the best of three builds, so a busy machine's first, cold build doesn't decide it
    let ms = Infinity;
    for (let k = 0; k < 3; k++) {
      const t0 = performance.now();
      p1RoadDist.buildRoadDist();
      ms = Math.min(ms, performance.now() - t0);
    }
    // the design asks for < 150 ms (about 60 ms on a quiet machine). A loaded machine took 424 ms, so
    // the speed is logged, and only a gross slowdown (20x the quiet time) fails
    console.log(`amazon road-distance grid: best of 3 ${ms.toFixed(0)} ms`);
    expect(ms).toBeLessThan(1200);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const brute = (x: number, z: number) => {
      let best = Infinity;
      for (const t of tracks) {
        const n = t.closed ? t.n : t.n - 1;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % t.n;
          const ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az;
          const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
          best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u));
        }
      }
      return best;
    };
    let n = 0, worst = 0;
    while (n < 1000) {
      const t = tracks[rnd() < 0.67 ? 0 : 1];
      const i = Math.floor(rnd() * t.n), a = rnd() * Math.PI * 2, r = rnd() * 300;
      const x = t.x[i] + Math.cos(a) * r, z = t.z[i] + Math.sin(a) * r;
      const b = brute(x, z);
      if (b > 300) continue;
      worst = Math.max(worst, Math.abs(p1RoadDist.roadDist(x, z) - Math.min(255, b)));
      n++;
    }
    expect(worst).toBeLessThanOrEqual(2);
    expect(p1RoadDist.roadDist(5000, 5000)).toBe(255);
  });

  it('runs the Sumaúma Cup exactly as CITY.md 12.1', ({ expect }) => {
    const E = p1Events.EVENTS;
    const row = (id: string) => E.find((e) => e.id === id)!;
    expect(E.map((e) => [e.id, e.name, e.type, e.route, e.laps])).toEqual([
      ['amazon-golden-canopy', 'Golden Canopy', 'sprint', 'amazon-canopy', 1],
      ['amazon-buttress-ballet', 'Buttress Ballet', 'drift', 'amazon-canopy', 1],
      ['amazon-cloudburst', 'Cloudburst', 'sprint', 'amazon-canopy', 1],
      ['amazon-sun-in-the-crown', 'Sun in the Crown', 'sunset', 'amazon-varzea', 2],
      ['amazon-firefly-night', 'Firefly Night', 'circuit', 'amazon-varzea', 5],
    ]);
    expect(E.map((e) => [e.sweep.sunYaw, e.sweep.baseCloud])).toEqual([
      [-1.0, 0.35], [0, 0.3], [0.4, 0.6], [p1Events.CROWN.yaw, 0.2], [0, 0.25],
    ]);
    expect([row('amazon-golden-canopy').sweep.from, row('amazon-golden-canopy').sweep.to]).toEqual([17, 20]);
    expect([row('amazon-buttress-ballet').sweep.from, row('amazon-buttress-ballet').sweep.to]).toEqual([8, 9.2]);
    expect([row('amazon-cloudburst').sweep.from, row('amazon-cloudburst').sweep.to]).toEqual([14.6, 16.2]);
    expect([row('amazon-firefly-night').sweep.from, row('amazon-firefly-night').sweep.to]).toEqual([18.6, 21.4]);
    expect(row('amazon-golden-canopy').sweep.weather).toBe(p1Sky.HUMID_HAZE);
    expect(row('amazon-buttress-ballet').sweep.weather).toBe(p1Sky.MORNING_STEAM);
    expect(row('amazon-cloudburst').sweep.weather).toBe(p1Sky.CLOUDBURST);
    expect(row('amazon-firefly-night').sweep.weather).toBe(p1Sky.FIREFLY_NIGHT);
    expect(row('amazon-sun-in-the-crown').sweep.weather).toEqual(p1Sky.clear(0.2));
    expect(E.map((e) => e.rivals)).toEqual([
      ['mags', 'nyx', 'dario', 'celeste', 'rook'], [], ['nyx', 'dario', 'celeste', 'rook', 'pia'], [], ['nyx', 'mags', 'celeste', 'dario', 'pia'],
    ]);
    expect(E.map((e) => e.targets)).toEqual([
      [0, 0, 0, 110000], [2000, 4000, 6000, 10000], [0, 0, 0, 120500], [140000, 130000, 119500, 112000], [0, 0, 0, 274000], // re-timed by P8
    ]);
    for (const e of E) {
      expect(e.classes).toEqual(['A', 'B', 'C', 'D']);
      expect(e.pace).toBeUndefined();
    }
    const cup = p1Events.CHAMPIONSHIPS;
    expect(cup.length).toBe(1);
    expect(cup[0]).toMatchObject({ id: 'amazon-cup', name: 'Sumaúma Cup', classes: ['A', 'B', 'C', 'D'], unlock: 0 });
    expect(cup[0].events).toEqual(E.map((e) => e.id));
    expect(p1Amazon.firstEvent).toBe('amazon-golden-canopy');
    // the game's own first race stays the first city's
    expect(p1Cities.FIRST_EVENT).toBe(p1Cities.CITIES[0].firstEvent);
    expect(p1Cities.CITIES[p1Cities.CITIES.length - 1].id === 'amazon' || p1Cities.CITIES.some((c) => c.id === 'amazon')).toBe(true);
  });

  it('gives each route\'s time trial its first non-sunset event (CITY.md 12.2)', ({ expect }) => {
    const first = (route: string) => p1Events.EVENTS.find((e) => e.route === route && e.type !== 'sunset')!.id;
    expect(first('amazon-canopy')).toBe('amazon-golden-canopy');
    expect(first('amazon-varzea')).toBe('amazon-firefly-night');
  });

  it('files the radio lines by the rules (CITY.md 12.3)', ({ expect }) => {
    const scopes = new Set(['amazon', ...Object.keys(p1Routes.ROUTES), ...p1Events.EVENTS.map((e) => e.id)]);
    const all = p1Radio.RADIO;
    // nine groups the base fired, and four the gameplay contract's radio (B11) added
    expect(Object.keys(p1Radio.RADIO).length).toBe(13);
    const ids: string[] = [];
    for (const [key, lines] of Object.entries(all)) {
      const scope = key.slice(key.lastIndexOf('_') + 1);
      expect(scopes.has(scope), key).toBe(true);
      for (const l of lines) {
        expect(['tess', 'nyx', 'dario']).toContain(l.who);
        expect(l.id.startsWith(`${l.who}_`), l.id).toBe(true);
        ids.push(l.id);
      }
    }
    expect(new Set(ids).size).toBe(ids.length);
    expect(p1Radio.RADIO['win_amazon-sun-in-the-crown']).toBeDefined();
    expect(p1Amazon.radio).toBe(p1Radio.RADIO);
  });

  it('solves Sun in the Crown\'s sun onto the Mother Tree\'s crown (CITY.md 12.5)', ({ expect }) => {
    const { top } = p1Places.MOTHER;
    const dx = top.x - 92, dy = top.y - 5.2, dz = top.z - 470;
    const s = p1Tod.sunToward(dx, dy, dz);
    expect(Math.abs(s.hour - p1Events.CROWN.hour)).toBeLessThan(1e-3);
    expect(Math.abs(s.yaw - p1Events.CROWN.yaw)).toBeLessThan(1e-3);
    const e = p1Events.EVENTS.find((x) => x.id === 'amazon-sun-in-the-crown')!;
    const d = p1Tod.sunDirection(e.sweep.to, e.sweep.sunYaw);
    const l = Math.hypot(dx, dy, dz);
    const ang = Math.acos(Math.min(1, (d.x * dx + d.y * dy + d.z * dz) / l)) * 180 / Math.PI;
    expect(ang).toBeLessThan(0.3);
    expect(e.deadline).toBe(e.sweep.to);
    expect(e.sweep.to - e.sweep.from).toBeCloseTo(0.75, 9);
    expect(e.targets[0]).toBe(140000);
    for (const k of e.sweep.weather ?? []) expect(k.fog).toBe(0);
  });

  it('tints the shared sky keys as ATMOSPHERE.md 6.2', ({ expect }) => {
    const base = p1Tod.cityKeys([]);
    const keys = p1Tod.cityKeys(p1Sky.SKY.keys);
    expect(p1Sky.SKY.fogScale).toBe(1.35);
    // every key hour the table names, with its own fields, and the rest the shared values
    expect(keys.map((k) => k.h)).toEqual([0, 4.6, 5.6, 6.4, 8.5, 12.5, 16.2, 17.9, 18.9, 19.6, 20.6, 24]);
    for (const tint of p1Sky.SKY.keys) {
      const k = keys.find((x) => Math.abs(x.h - tint.h) < 1e-6)! as unknown as Record<string, number | string>;
      const b = base.find((x) => Math.abs(x.h - tint.h) < 1e-6)! as unknown as Record<string, number | string>;
      for (const [f, v] of Object.entries(k)) {
        const want = f in tint ? tint[f] : b[f];
        if (typeof v === 'number') expect(Math.abs(v - (want as number)), `${tint.h} ${f}`).toBeLessThan(1e-6);
        else expect(v, `${tint.h} ${f}`).toBe(want);
      }
    }
    const golden = keys.find((k) => k.h === 17.9)!;
    expect([golden.horizon, golden.sun, golden.sunI, golden.glow, golden.sat, golden.lift]).toEqual(['#ffa850', '#ffb866', 3.5, 1.45, 1.2, 0.004]);
  });
});


// ---------------------------------------------------------------- P2

describe('P2 look core and giants', () => {
  // (imports are dynamic so this block never touches the shared import line)
  const load = async () => {
    const [{ expect, vi }, THREE, core, giants, atlas, places, quality] = await Promise.all([
      import('vitest'), import('three'), import('../../src/cities/amazon/art/core'), import('../../src/cities/amazon/art/giants'),
      import('../../src/cities/amazon/art/atlas'), import('../../src/cities/amazon/places'), import('../../src/render/quality'),
    ]);
    return { expect, vi, THREE, core, giants, atlas, places, quality };
  };

  it('importing the art module paints nothing and makes no canvas or texture', async () => {
    const { expect, vi } = await load();
    vi.resetModules();
    const g = globalThis as { document?: unknown };
    const createElement = vi.fn(() => { throw new Error('a canvas at import'); });
    g.document = { createElement };
    try {
      const reg = await import('../../src/cities/art');
      const amz = await import('../../src/cities/amazon/art/atlas');
      expect(typeof reg.cityArt('amazon').extras).toBe('function');
      expect(createElement).not.toHaveBeenCalled();
      expect(amz.atlasesPainted()).toBe(false);
    } finally {
      delete g.document;
      vi.resetModules();
    }
  });

  it('the atlas painters never write text', async () => {
    const { expect, atlas } = await load();
    const calls = new Map<string, number>();
    const ctx = new Proxy({}, {
      get: (_t, k) => (...args: unknown[]) => { void args; calls.set(String(k), (calls.get(String(k)) ?? 0) + 1); },
      set: () => true,
    }) as unknown as import('../../src/cities/amazon/art/atlas').Paint2D;
    atlas.paintAtlas(ctx);
    atlas.paintLeafs(ctx);
    atlas.paintEmit(ctx);
    expect(calls.get('fill')).toBeGreaterThan(100);
    expect(calls.has('fillText')).toBe(false);
    expect(calls.has('strokeText')).toBe(false);
  });

  it('the giants keep their triangles, heights and reaches', async () => {
    const { expect, core, giants, places } = await load();
    const near = (v: number, want: number) => expect(Math.abs(v - want) / want, `${v} vs ${want}`).toBeLessThanOrEqual(0.1);
    const parts = Object.fromEntries(giants.giants().map((p) => [p.id, p]));
    const build = (id: string, lod: 0 | 1 | 2) => {
      const k = new core.MergeKit('medium');
      parts[id].build(lod, k, null as never);
      return k;
    };
    const radial = (k: InstanceType<typeof core.MergeKit>, mat: 'solid' | 'leaf', x: number, z: number, y0 = -Infinity, y1 = Infinity) => {
      let r = 0;
      for (const c of k.chunks[mat]) for (let i = 0; i < c.pos.length; i += 3) {
        if (c.pos[i + 1] < y0 || c.pos[i + 1] > y1) continue;
        r = Math.max(r, Math.hypot(c.pos[i] - x, c.pos[i + 2] - z));
      }
      return r;
    };
    const { MOTHER, TURNSTILE, SENTINEL } = places;
    [7671, 1775, 312].forEach((n, lod) => near(build('mother-tree', lod as 0).tris(), n));
    [3964, 896, 180].forEach((n, lod) => near(build('turnstile-tree', lod as 0).tris(), n));
    [3964, 896, 180].forEach((n, lod) => near(build('sentinel', lod as 0).tris(), n));
    for (const lod of [0, 1] as const) {
      const m = build('mother-tree', lod);
      expect(Math.abs(m.bbox('leaf').max.y - MOTHER.top.y)).toBeLessThanOrEqual(2);
      expect(radial(m, 'leaf', MOTHER.x, MOTHER.z)).toBeLessThanOrEqual(MOTHER.crown.maxR);
    }
    for (const lod of [0, 1, 2] as const) {
      const s = build('sentinel', lod);
      expect(Math.abs(s.bbox().max.y - SENTINEL.y - SENTINEL.height)).toBeLessThanOrEqual(3);
      expect(radial(s, 'leaf', SENTINEL.x, SENTINEL.z)).toBeLessThanOrEqual(SENTINEL.crown);
      expect(radial(s, 'solid', SENTINEL.x, SENTINEL.z, SENTINEL.y, SENTINEL.y + 8)).toBeLessThanOrEqual(SENTINEL.buttress);
      const t = build('turnstile-tree', lod);
      expect(Math.abs(t.bbox().max.y - TURNSTILE.y - TURNSTILE.height)).toBeLessThanOrEqual(3);
    }
    // Low: the Mother Tree's LOD1 crown on its LOD0 trunk, and no cards
    const low = new core.MergeKit('low');
    parts['mother-tree'].build(0, low, null as never);
    expect(low.tris('solid')).toBeGreaterThan(build('mother-tree', 1).tris('solid'));
    expect(low.tris('leaf')).toBe(build('mother-tree', 1).tris('leaf'));
  });

  it('the LOD manager switches at 0.45 D and 1.5 D with hysteresis, every quarter second, with at most two casters', async () => {
    const { expect, THREE, core, giants, quality } = await load();
    const preset = { ...quality.PRESETS.medium, shadowExtent: 200 };
    const D = preset.sceneryDistance;
    const box = (id: string, district: import('../../src/cities/amazon/art/core').DistrictId, x: number, z: number): import('../../src/cities/amazon/art/core').Part => ({
      id, district, cls: 'large', build(lod, k) { k.box({ tint: '#888888' }, 4 - lod, 4, 4, x, 2, z); },
    });
    const small: import('../../src/cities/amazon/art/core').Part = { id: 'pebble', district: 'creek', cls: 'small', build(_l, k) { k.box({}, 1, 1, 1, -100, 0, 0); } };
    const parts = [...giants.giants(), box('a', 'creek', -300, 100), box('b', 'stair', -300, -200), box('c', 'lagoon', -200, 500), small,
      { ...box('only-loop', 'start', 100, 500), routes: ['amazon-varzea'] }];
    const track = { def: { id: 'amazon-canopy' } } as never;
    const x = core.districtsExtra(parts, track, { shadows: true, preset, renderer: null });
    const cam = new THREE.PerspectiveCamera();
    const vis = (name: string) => x.object.getObjectByName(name)?.visible;
    const lodOf = (id: string) => [0, 1, 2].find((l) => vis(`${id}-lod${l}`));
    let t = 10;
    const at = (px: number, pz: number, dt = 0.25) => { cam.position.set(px, 5, pz); cam.updateMatrixWorld(); t += dt; x.update!(t, null as never, cam); };
    // the plateau (x -20..560): its east edge at 560
    at(560 + 0.44 * D, -400);
    expect(lodOf('plateau')).toBe(0);
    at(560 + 0.47 * D, -400); // past 0.45 D, inside the 10 % band
    expect(lodOf('plateau')).toBe(0);
    at(560 + 0.5 * D, -400, 0.1); // too soon: no check
    expect(lodOf('plateau')).toBe(0);
    at(560 + 0.5 * D, -400, 0.15);
    expect(lodOf('plateau')).toBe(1);
    at(560 + 0.42 * D, -400);
    expect(lodOf('plateau')).toBe(1);
    at(560 + 0.4 * D, -400);
    expect(lodOf('plateau')).toBe(0);
    at(560 + 1.6 * D, -400);
    expect(lodOf('plateau')).toBe(1);
    at(560 + 1.7 * D, -400);
    expect(lodOf('plateau')).toBe(2);
    at(560 + 1.4 * D, -400);
    expect(lodOf('plateau')).toBe(2);
    at(560 + 1.3 * D, -400);
    expect(lodOf('plateau')).toBe(1);
    // keepLod1: the plateau's LOD2 is its giants' LOD1
    const verts = (n: string) => ((x.object.getObjectByName(n) as import('three').Mesh).geometry.getAttribute('position').count);
    expect(verts('plateau-lod2-solid')).toBe(verts('plateau-lod1-solid'));
    expect(verts('plateau-lod2-leaf')).toBe(verts('plateau-lod1-leaf'));
    // small parts only at LOD0; route-limited parts only on their routes
    expect(verts('creek-lod0-solid')).toBeGreaterThan(verts('creek-lod1-solid'));
    expect(x.object.getObjectByName('start-lod0')).toBeUndefined();
    // shadows: three districts within reach of (-160, -150), two cast
    at(-160, -150);
    const casting = ['creek', 'stair', 'plateau', 'lagoon'].filter((d) => vis(`${d}-shadow`));
    expect(casting.length).toBe(2);
    expect(casting).toContain('creek');
    expect(casting).toContain('stair');
    x.setShadows!(false);
    at(-160, -150);
    expect(['creek', 'stair', 'plateau'].filter((d) => vis(`${d}-shadow`)).length).toBe(0);
    // the shadow copies are on the shadow layer only
    const sh = x.object.getObjectByName('creek-shadow')!.children[0];
    expect(sh.layers.mask).toBe(1 << 7);
    x.dispose();
  });

  it('dispose releases every geometry, material and texture it made', async () => {
    const { expect, vi, THREE, core, giants, quality, atlas } = await load();
    const x = core.districtsExtra(giants.giants(), { def: { id: 'amazon-canopy' } } as never, { shadows: true, preset: quality.PRESETS.medium, renderer: null });
    const geos = new Set<import('three').BufferGeometry>(), mats = new Set<import('three').Material>();
    x.object.traverse((o) => {
      const m = o as import('three').Mesh;
      if (!m.isMesh) return;
      geos.add(m.geometry);
      mats.add(m.material as import('three').Material);
    });
    expect(geos.size).toBeGreaterThan(6);
    const spies = [...geos, ...mats, ...Object.values(atlas.amzAtlases())].map((d) => vi.spyOn(d, 'dispose'));
    x.dispose();
    for (const s of spies) expect(s).toHaveBeenCalled();
    void THREE;
  });
});


// ---------------------------------------------------------------- P3

describe('P3 ruins, falls and flight dress', async () => {
  // P3's imports live inside its block, so the packages' merges touch separate hunks
  const { expect, it: test } = await import('vitest');
  const THREE = await import('three');
  const { Track, glideShape } = await import('../../src/world/track');
  type WingGate = import('../../src/world/track').WingGate;
  type Vehicle = import('../../src/car/physics').Vehicle;
  const { ROUTES } = await import('../../src/world/routes');
  const { CameraRig, gateLookWeight } = await import('../../src/game/camera');
  type CameraRig = import('../../src/game/camera').CameraRig;
  const it = test;
  const { MergeKit, distToBounds } = await import('../../src/cities/amazon/art/core');
  const ruinsM = await import('../../src/cities/amazon/art/ruins');
  const { fallsFrame } = await import('../../src/cities/amazon/art/falls');
  const { flightDress, buildRingSkin } = await import('../../src/cities/amazon/art/flight');
  const { GATE_LINES, FLIGHT_SPANS, JAGUARS, ROOT_FINS } = await import('../../src/cities/amazon/places');
  const { checkProps } = await import('../../src/cities/amazon/checks');
  const { resolveRings } = await import('../../src/world/placements');
  type Kit = import('../../src/cities/amazon/art/core').MergeKit;
  type Part = import('../../src/cities/amazon/art/core').Part;
  const p3Tracks: Record<string, InstanceType<typeof Track>> = {
    'amazon-canopy': new Track(ROUTES['amazon-canopy']()),
    'amazon-varzea': new Track(ROUTES['amazon-varzea']()),
  };
  const p3Parts = (): Part[] => [...ruinsM.ruins(), ...fallsFrame(), ...flightDress()];
  const kitOf = (p: Part, lod: 0 | 1 | 2, route: string) => { const k = new MergeKit('medium'); p.build(lod, k, p3Tracks[route]); return k; };
  const partById = (id: string) => p3Parts().find((p) => p.id === id)!;
  /** every vertex of a kit, as [x, y, z] */
  const verts = (k: Kit, mat?: 'solid' | 'leaf') => {
    const out: [number, number, number][] = [];
    for (const m of ['solid', 'leaf'] as const) if (!mat || mat === m) for (const c of k.chunks[m]) for (let i = 0; i < c.pos.length; i += 3) out.push([c.pos[i], c.pos[i + 1], c.pos[i + 2]]);
    return out;
  };
  const within = (n: number, want: number, tol = 0.1) => expect(Math.abs(n - want) / want, `${n} against ${want}`).toBeLessThanOrEqual(tol);
  /** plan distance from (x, z) to a gate's line, start to target */
  const lineDist = (g: { start: number[]; target: number[] }, x: number, z: number) => {
    const dx = g.target[0] - g.start[0], dz = g.target[2] - g.start[2], L2 = dx * dx + dz * dz;
    const u = Math.max(0, Math.min(1, ((x - g.start[0]) * dx + (z - g.start[2]) * dz) / L2));
    return Math.hypot(x - g.start[0] - dx * u, z - g.start[2] - dz * u);
  };

  describe('the parts', () => {
    it('triangles within 10 % of LANDMARKS\' measured counts', () => {
      // the Sun Terrace with its fig (1,676 + 2,096 and 628 + 564; leaf cards are single-sided here, so
      // the prototype's double cards count half)
      within(kitOf(partById('sun-terrace'), 0, 'amazon-canopy').tris(), 1676 - 96 + 2096 - 40);
      within(kitOf(partById('sun-terrace'), 1, 'amazon-canopy').tris(), 628 + 564);
      for (const id of ['jaguar-0', 'jaguar-1']) {
        within(kitOf(partById(id), 0, 'amazon-canopy').tris(), 596);
        within(kitOf(partById(id), 1, 'amazon-canopy').tris(), 262);
        within(kitOf(partById(id), 2, 'amazon-canopy').tris(), 104);
      }
      // 32 fire bowls, 160 / 96 each (the corbel's 12 at LOD 0)
      const bowls = partById('fire-bowls');
      within(kitOf(bowls, 0, 'amazon-canopy').tris() / 32, 160);
      within(kitOf(bowls, 1, 'amazon-canopy').tris() / 32, 96);
      // Buttress Alley's giants (M3): every root fin about 113 (35 on LOD 1), and each trunk with its back
      // buttresses, limbs and crown about 476 (155, 40); in all at most 13 k on LOD 0 and 4.5 k on LOD 1
      const fins = ROOT_FINS.filter((f) => !f.flange).length;
      const trunks = ruinsM.alleyGiants().filter((g) => g.trunk).length;
      expect(trunks >= 12 && trunks <= 22, `${trunks} trunks`).toBe(true);
      const giantTris = (L: 0 | 1 | 2) => kitOf(partById('root-fins'), L, 'amazon-canopy').tris();
      within(giantTris(0), fins * 113 + trunks * 476);
      within(giantTris(1), fins * 35 + trunks * 155);
      within(giantTris(2), trunks * 40);
      expect(giantTris(0)).toBeLessThanOrEqual(13000);
      expect(giantTris(1)).toBeLessThanOrEqual(4500);
      // the falls' frame: five lip boulders (the +21 one dropped) 400, the log 60, ledges 200, fern cards
      // 120 (single-sided), pool boulders 640
      within(kitOf(partById('falls-frame'), 0, 'amazon-canopy').tris(), 400 + 60 + 200 + 120 + 640);
      // a ring skin, about 220
      const ring = new MergeKit('medium');
      buildRingSkin(ring, 0, 4.5);
      within(ring.tris(), 220);
    });

    it('builds on every route at every LOD, inside its district', () => {
      for (const [id, t] of Object.entries(p3Tracks)) {
        let total = 0;
        for (const p of p3Parts()) {
          if (p.routes && !p.routes.includes(id)) continue;
          for (const L of [0, 1, 2] as const) {
            const k = kitOf(p, L, id);
            for (const v of verts(k)) expect(Number.isFinite(v[0] + v[1] + v[2]), p.id).toBe(true);
            if (L === 0) total += k.tris();
            if (L === 0 && k.tris()) {
              // inside its district's bounds, or nearly (the LOD manager measures to them)
              const b = k.bbox();
              expect(distToBounds(p.district, (b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2), p.id).toBeLessThan(30);
            }
          }
        }
        // about 12 k planned; the parts' own counts add to more (DECISIONS.md, P3), and M3's alley
        // giants add about 9.7 k (DECISIONS.md, M3 roots and giants)
        expect(total, id).toBeLessThan(28000);
        expect(t.def.id).toBe(id);
      }
    });
  });

  describe('the gates\' dress', () => {
    it('blocks and poles 12.6 m from the glide line in plan, poles under 10 m, the crowd south', () => {
      const t = p3Tracks['amazon-canopy'];
      const line = GATE_LINES.find((g) => g.route === 'amazon-canopy')!;
      for (const [x, , z] of verts(kitOf(partById('leap-dress'), 0, 'amazon-canopy'))) {
        expect(lineDist(line, x, z)).toBeGreaterThanOrEqual(12.6);
      }
      const checks = checkProps(t);
      for (const b of checks.filter((c) => c.kind === 'leap-block')) expect(lineDist(line, b.x, b.z) - (b.radius ?? 0)).toBeGreaterThanOrEqual(12.6);
      for (const p of checks.filter((c) => c.kind === 'leap-pole')) expect(lineDist(line, p.x, p.z)).toBeGreaterThanOrEqual(12.6);
      // the poles stand under 10 m over their ground
      const k = kitOf(partById('leap-dress'), 0, 'amazon-canopy');
      for (const p of checks.filter((c) => c.kind === 'leap-pole')) {
        const top = Math.max(...verts(k).filter(([x, , z]) => Math.hypot(x - p.x, z - p.z) < 0.5).map((v) => v[1]));
        expect(top - t.terrainHeight(p.x, p.z)).toBeLessThan(10);
      }
      // the lip crowd's discs on the south side (+z: the Leap heads east), away from the falls
      for (const c of checks.filter((q) => q.kind === 'leap-crowd')) expect(c.z).toBeGreaterThan(line.start[2] + 12.6);
      // Lily Lagoon: its lantern poles and jetty
      const lily = GATE_LINES.find((g) => g.route === 'amazon-varzea')!;
      for (const p of checkProps(p3Tracks['amazon-varzea']).filter((c) => c.kind === 'lily-pole')) expect(lineDist(lily, p.x, p.z)).toBeGreaterThanOrEqual(12.6);
    });
  });

  describe('the ruins', () => {
    it('fire bowls: 32, rims 0.2 m under the deck and 9.6 m from the centre', () => {
      const t = p3Tracks['amazon-canopy'];
      const spots = ruinsM.bowlSpots(t);
      expect(spots.length).toBe(32);
      for (const b of spots) {
        const r = ruinsM.bowlRim(t, b.i, b.side);
        expect(r.y).toBeLessThanOrEqual(t.y[b.i] - 0.2 + 1e-9);
        expect(Math.hypot(r.x - t.x[b.i], r.z - t.z[b.i])).toBeCloseTo(9.6, 2);
      }
      // nothing of a bowl stands higher than its rim (the flame is a disc inside it)
      const k = new MergeKit('medium');
      ruinsM.buildFireBowl(0, k, 1);
      expect(k.bbox().max.y).toBeLessThanOrEqual(ruinsM.BOWL.top + 1e-6);
    });

    it('the jaguars stand inside r 2.5', () => {
      JAGUARS.forEach((j, n) => {
        for (const L of [0, 1, 2] as const) for (const [x, , z] of verts(kitOf(partById(`jaguar-${n}`), L, 'amazon-canopy'))) {
          expect(Math.hypot(x - j.x, z - j.z)).toBeLessThanOrEqual(2.5);
        }
      });
    });

    it('the root fins keep 4 m beyond the corridor of both routes', () => {
      // every LOD, the giants' trunks and crowns too (M3)
      for (const L of [0, 1, 2] as const) for (const t of Object.values(p3Tracks)) for (const [x, , z] of verts(kitOf(partById('root-fins'), L, 'amazon-canopy'))) {
        const i = t.nearestGlobal(x, z);
        const pr = t.project(x, z, i);
        expect(Math.abs(pr.lat) - (t.halfW[pr.a] + t.shoulder)).toBeGreaterThanOrEqual(4);
      }
    });
  });

  it('nothing of P3\'s over a road inside the flight zones (the ring skins are the rings)', () => {
    for (const [id, t] of Object.entries(p3Tracks)) {
      const spans = FLIGHT_SPANS[id];
      for (const p of p3Parts()) {
        if (p.id.startsWith('ring-skins') || (p.routes && !p.routes.includes(id))) continue;
        for (const [x, y, z] of verts(kitOf(p, 0, id))) {
          const i = t.nearestGlobal(x, z);
          const pr = t.project(x, z, i);
          const s = t.sAt(pr.a);
          if (!spans.some(([a, b]) => s >= a && s <= b)) continue;
          if (Math.abs(pr.lat) > t.halfW[pr.a] + t.shoulder) continue;
          expect(y, `${p.id} at s ${s.toFixed(0)}`).toBeLessThan(t.y[pr.a] - 0.1);
        }
      }
    }
  });

  it('every ring gets its skin', () => {
    for (const [id, t] of Object.entries(p3Tracks)) {
      const rings = resolveRings(t).filter((q) => q);
      let skins = 0;
      for (const p of p3Parts()) if (p.id.startsWith('ring-skins')) skins += kitOf(p, 0, id).tris();
      expect(skins, id).toBe(rings.length * 208);
    }
  });

  // E8: the gate `look` turns the chase camera toward the falls during the Leap, and changes nothing elsewhere
  describe('E8 gate look', () => {
    const canopy = new Track(ROUTES['amazon-canopy']());
    const leap = canopy.gates[0];
    const plain: WingGate = { ...leap };
    delete (plain as { look?: unknown }).look;
    const fakeCar = (g: WingGate | null, x: number, y: number, z: number, idx: number) => {
      const h = Math.atan2(leap.target[0] - leap.start[0], leap.target[2] - leap.start[2]);
      return {
        speed: 40, vx: Math.sin(h) * 40, vz: Math.cos(h) * 40, heading: h, yawRate: 0, boost: 0,
        airborne: true, glideGate: g, index: idx, def: { length: 4.3 },
      } as unknown as Vehicle;
    };
    const fly = (g: WingGate | null, onFrame: (u: number, rig: CameraRig) => void) => {
      const rig = new CameraRig(16 / 9);
      const root = new THREE.Object3D();
      const dt = 1 / 60, steps = Math.round(leap.span / 40 / dt);
      root.position.set(leap.start[0], leap.start[1], leap.start[2]);
      rig.snap(fakeCar(g, 0, 0, 0, leap.launch), root);
      for (let k = 0; k <= steps; k++) {
        const u = k / steps;
        root.position.set(
          leap.start[0] + (leap.target[0] - leap.start[0]) * u,
          leap.start[1] + (leap.target[1] - leap.start[1]) * u + leap.apex * glideShape(u),
          leap.start[2] + (leap.target[2] - leap.start[2]) * u,
        );
        root.updateMatrixWorld();
        rig.follow(dt, fakeCar(g, 0, 0, 0, leap.launch), root, canopy);
        onFrame(u, rig);
      }
    };
    const yawOf = (rig: CameraRig) => (rig as unknown as { yaw: number }).yaw;

    it('the Leap carries the look; no other gate in any city does', () => {
      expect(leap.look).toEqual({ yaw: -0.7, from: 0, to: 0.62 });
      for (const id of Object.keys(ROUTES)) {
        if (id === 'amazon-canopy') continue;
        for (const g of new Track(ROUTES[id]()).gates) expect(g.look, id).toBeUndefined();
      }
    });

    it('the weight is 0 at the lip, full over about 0.19-0.43, 0 again from 0.62', () => {
      const w = (u: number) => {
        const x = leap.start[0] + (leap.target[0] - leap.start[0]) * u, z = leap.start[2] + (leap.target[2] - leap.start[2]) * u;
        return gateLookWeight(leap, 0, 0.62, x, z);
      };
      expect(w(0)).toBeLessThan(1e-12);
      expect(w(0.05)).toBeLessThan(0.25);
      for (let u = 0.19; u <= 0.43; u += 0.01) expect(w(u)).toBeGreaterThan(0.995);
      for (const u of [0.6201, 0.7, 1]) expect(w(u)).toBe(0);
    });

    it('the chase camera turns 0.7 rad left over the glide and back', () => {
      const base: number[] = [], with_: number[] = [], us: number[] = [];
      fly(plain, (u, rig) => { base.push(yawOf(rig)); us.push(u); });
      fly(leap, (u, rig) => { with_.push(yawOf(rig)); });
      // offset in this file's convention, + to the car's right (the rig's yaw grows to the left)
      const off = with_.map((y, i) => -(y - base[i]));
      let peak = 0;
      us.forEach((u, i) => {
        if (u <= 0) expect(Math.abs(off[i])).toBeLessThan(1e-9);
        if (u >= 0.3 && u <= 0.43) expect(off[i]).toBeCloseTo(-0.7, 1);
        if (u >= 0.75) expect(Math.abs(off[i])).toBeLessThan(0.01);
        peak = Math.min(peak, off[i]);
      });
      expect(peak).toBeGreaterThan(-0.7001);
      expect(peak).toBeLessThan(-0.69);
    });

    it('without a look, follow() gives exactly the same camera, frame by frame', () => {
      const a: number[] = [], b: number[] = [];
      const out = (arr: number[]) => (_u: number, rig: CameraRig) => {
        const c = rig.camera;
        arr.push(c.position.x, c.position.y, c.position.z, c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w, c.fov);
      };
      // a look that never applies takes the same path as no look at all
      fly(plain, out(a));
      fly({ ...leap, look: { yaw: -0.45, from: 2, to: 3 } }, out(b));
      expect(b).toEqual(a);
    });

    it('follow() and the weight allocate nothing', () => {
      const src = CameraRig.prototype.follow.toString() + gateLookWeight.toString();
      expect(src).not.toMatch(/\bnew\s|\{\s*\.\.\.|\[\s*\.\.\./);
    });
  });
});


// ---------------------------------------------------------------- P4

describe('P4 spans, deck and arches', () => {
  // The block loads what it needs itself (the file's imports are shared by every package).
  type THREEm = typeof import('three');
  type Geo = import('three').BufferGeometry;
  type TrackT = import('../../src/world/track').Track;
  const load = async () => {
    const THREE: THREEm = await import('three');
    const { vi } = await import('vitest');
    const { Track } = await import('../../src/world/track');
    const { ROUTES } = await import('../../src/world/routes');
    const { buildRoad } = await import('../../src/world/roadMesh');
    const spans = await import('../../src/cities/amazon/art/spans');
    const deck = await import('../../src/cities/amazon/art/deck');
    const casings = await import('../../src/cities/amazon/art/casings');
    const arches = await import('../../src/cities/amazon/art/arches');
    const places = await import('../../src/cities/amazon/places');
    return { THREE, vi, Track, ROUTES, buildRoad, spans, deck, casings, arches, places };
  };
  /** A Kit that keeps every piece, placed, in world coordinates. */
  const fakeKit = (THREE: THREEm) => {
    const geos: { mat: string; g: Geo }[] = [];
    let n = 0;
    const kit = {
      preset: 'medium',
      add(mat: string, g: Geo, o: { m?: import('three').Matrix4 } = {}) {
        if (o.m) g.applyMatrix4(o.m);
        n += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
        geos.push({ mat, g });
      },
      glow() {}, at() {}, tris: () => n,
      box() {}, cylinder() {}, lathe() {}, tube() {}, blob() {}, fin() {}, cards() {}, prism() {}, sag: () => [] as import('three').Vector3[],
    };
    void THREE;
    return { kit: kit as unknown as import('../../src/cities/amazon/art/core').Kit, geos, tris: () => n };
  };
  /** Every vertex of a kit's pieces. */
  const verts = (geos: { g: Geo }[], fn: (x: number, y: number, z: number) => void) => {
    for (const { g } of geos) { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) fn(p.getX(i), p.getY(i), p.getZ(i)); }
  };
  /** A point's lateral offset from its nearest road sample, and that sample. */
  const lateral = (t: TrackT, x: number, z: number) => {
    const i = t.nearestGlobal(x, z);
    return { i, lat: (x - t.x[i]) * t.rx[i] + (z - t.z[i]) * t.rz[i], along: (x - t.x[i]) * t.tx[i] + (z - t.z[i]) * t.tz[i] };
  };
  // buildRoad paints canvases: a canvas that takes every call and draws nothing will do
  const paint: unknown = new Proxy({}, {
    get: (_o, key) => key === 'measureText' ? () => ({ width: 0 })
      : key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
      : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
      : () => {},
    set: () => true,
  });
  let M: Awaited<ReturnType<typeof load>>;
  const T: Record<string, TrackT> = {};
  const roadOf = new Map<string, import('../../src/world/roadMesh').RoadBuild>();
  /** A route's road build; `undressed` builds it as if the route had no dressed spans. */
  const road = (id: string, undressed = false) => {
    const key = undressed ? `${id}:undressed` : id;
    if (!roadOf.has(key)) {
      M.vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });
      try {
        const t = undressed ? new M.Track({ ...M.ROUTES[id](), dressedSpans: undefined }) : T[id] ?? new M.Track(M.ROUTES[id]());
        roadOf.set(key, M.buildRoad(t));
      } finally { M.vi.unstubAllGlobals(); }
    }
    return roadOf.get(key)!;
  };
  /** The engine's pillar boxes in a road build: [x, top, foot, z]. */
  const pillarsOf = (id: string, undressed = false) => {
    const out: [number, number, number, number][] = [];
    road(id, undressed).group.traverse((o) => {
      const im = o as import('three').InstancedMesh;
      if (!im.isInstancedMesh || im.geometry.type !== 'BoxGeometry') return;
      if ((im.material as import('three').MeshStandardMaterial).color?.getHex() !== 0xbfb6a6) return;
      const m = new M.THREE.Matrix4(), p = new M.THREE.Vector3(), q = new M.THREE.Quaternion(), sc = new M.THREE.Vector3();
      for (let k = 0; k < im.count; k++) { im.getMatrixAt(k, m); m.decompose(p, q, sc); out.push([p.x, p.y + sc.y / 2, p.y - sc.y / 2, p.z]); }
    });
    return out;
  };
  const SPRINT = 'amazon-canopy', CIRCUIT = 'amazon-varzea';

  it('loads the routes', async () => {
    M = await load();
    for (const id of [SPRINT, CIRCUIT]) T[id] = new M.Track(M.ROUTES[id]());
  }, 30000);

  it('the rope span and Brink Bridge hang free (dressedSpans), and a dressed span takes only the pillars inside it', ({ expect }) => {
    const free = T[SPRINT].def.dressedSpans!.map((d) => [d.from, d.to]);
    expect(free).toEqual([[1385, 1450], [2076, 2112]]);
    for (const [x, , , z] of pillarsOf(SPRINT)) {
      const s = T[SPRINT].nearestGlobal(x, z) * T[SPRINT].ds;
      for (const [a, b] of free) expect(s < a - 2 || s > b + 2).toBe(true);
    }
    // Japan dresses its own hump bridge in stone arches (14 Dec): undressed, the road stands it on 2 and 2
    // pillars (4 on the lake's lap until its inlet loop got fillets on 16 Dec and the same 36 m bridge
    // moved along it), and the dressed spans take away exactly the pillars inside them
    for (const [id, n] of [['japan-gates', 2], ['japan-lake', 2]] as const) {
      const t = T[id] ?? new M.Track(M.ROUTES[id]());
      const spans = (t.def.dressedSpans ?? []).map((d) => [d.from, d.to]);
      const inside = ([x, , , z]: [number, number, number, number]) => {
        const s = t.nearestGlobal(x, z) * t.ds;
        return spans.some(([a, b]) => s >= a - 2 && s <= b + 2);
      };
      const all = pillarsOf(id, true);
      expect(all.length, id).toBe(n);
      expect(pillarsOf(id).length, id).toBe(all.filter((p) => !inside(p)).length);
    }
  });

  it('the casings match the engine\'s pillars to 0.05 m', ({ expect }) => {
    for (const id of [SPRINT, CIRCUIT]) {
      const eng = pillarsOf(id), mine = M.casings.enginePillars(T[id]);
      expect(mine.length).toBe(eng.length);
      expect(mine.length).toBeGreaterThan(10);
      for (const [x, top, foot, z] of eng) {
        const c = mine.find((p) => Math.hypot(p.x - x, p.z - z) < 0.05)!;
        expect(c).toBeDefined();
        expect(Math.abs(c.top - top)).toBeLessThan(0.05);
        expect(Math.abs(c.foot - foot)).toBeLessThan(0.05);
      }
      // and every casing part builds one casing round each
      let built = 0;
      for (const part of M.casings.casings()) {
        if (part.routes?.[0] !== id) continue;
        const k = fakeKit(M.THREE); part.build(1, k.kit, T[id]); built += k.geos.length;
      }
      expect(built).toBe(mine.length);
    }
  });

  it('each span\'s triangles are within 10 % of 8.1\'s, at LOD 0 and 1', ({ expect }) => {
    const defs = M.spans.spanDefs();
    expect(defs.length).toBe(8);
    for (const sp of defs) {
      const want = M.spans.SPAN_TRIS[`${sp.route}:${sp.from}`];
      for (const lod of [0, 1] as const) {
        const k = fakeKit(M.THREE);
        M.spans.buildSpan(k.kit, T[sp.route], sp, lod);
        const got = k.tris();
        expect(Math.abs(got / want[lod] - 1), `${sp.route} ${sp.from} LOD ${lod}: ${got} against ${want[lod]}`).toBeLessThan(0.1);
      }
    }
  });

  it('nothing of the spans, deck or casings stands above the deck on the open stretches', ({ expect }) => {
    for (const id of [SPRINT, CIRCUIT]) {
      const t = T[id];
      const parts = [...M.spans.spans(), ...M.deck.deck(), ...M.casings.casings()].filter((p) => !p.routes || p.routes.includes(id));
      for (const part of parts) for (const lod of [0, 1, 2] as const) {
        const k = fakeKit(M.THREE);
        part.build(lod, k.kit, t);
        verts(k.geos, (x, y, z) => {
          const { i, lat, along } = lateral(t, x, z);
          if (Math.abs(along) > t.ds || t.barrierAt(i) !== 'none') return;
          if (Math.abs(lat) > t.halfW[i] + t.shoulder) return;
          expect(y - t.pointAt(i, lat).y, `${part.id} at ${(i * t.ds).toFixed(0)} m`).toBeLessThan(0.2);
        });
      }
    }
  });

  it('the overlay lies within 0.05 m of the road surface at every sample it covers', ({ expect }) => {
    for (const d of M.deck.deckDefs()) {
      const t = T[d.route];
      const pos = road(d.route).group.getObjectByName('road-surface') as import('three').Mesh;
      const rp = pos.geometry.getAttribute('position');
      const cols = 11;
      const k = fakeKit(M.THREE);
      M.deck.buildDeck(k.kit, t, d, 0);
      const top = k.geos[0].g.getAttribute('position');
      let rows = 0;
      for (let v = 0; v < top.count; v += 1) {
        const x = top.getX(v), y = top.getY(v), z = top.getZ(v);
        const i = t.nearestGlobal(x, z);
        // the engine's row at that sample, its vertex nearest this one
        let best = Infinity, by = 0;
        for (let c = 1; c < cols - 1; c++) {
          const dd = Math.hypot(rp.getX(i * cols + c) - x, rp.getZ(i * cols + c) - z);
          if (dd < best) { best = dd; by = rp.getY(i * cols + c); }
        }
        if (best > 0.05) continue;
        rows++;
        expect(Math.abs(y - by), `${d.route} ${d.from}: sample ${i}`).toBeLessThan(0.05);
      }
      expect(rows).toBeGreaterThan(10);
    }
  });

  it('the Hollow: 16 m over the asphalt in the flight zone, posts 2.5 m past the wall line', ({ expect }) => {
    const H = M.arches.HOLLOW_GEO;
    const k = fakeKit(M.THREE);
    M.arches.buildHollow(k.kit, (x, z) => T[SPRINT].def.land.height(x, z), 0);
    // the triangles, for vertical rays
    const tris: number[][] = [];
    for (const { g } of k.geos) {
      const p = g.getAttribute('position'), ix = g.index;
      const n = ix ? ix.count : p.count;
      for (let a = 0; a < n; a += 3) {
        const v = [0, 1, 2].map((j) => (ix ? ix.getX(a + j) : a + j));
        tris.push(v.flatMap((j) => [p.getX(j), p.getY(j), p.getZ(j)]));
      }
    }
    const lowestOver = (x: number, z: number, above: number) => {
      let lo = Infinity;
      for (const q of tris) {
        const [x0, y0, z0, x1, y1, z1, x2, y2, z2] = q;
        const d = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2);
        if (Math.abs(d) < 1e-9) continue;
        const a = ((z1 - z2) * (x - x2) + (x2 - x1) * (z - z2)) / d, b = ((z2 - z0) * (x - x2) + (x0 - x2) * (z - z2)) / d, c = 1 - a - b;
        if (a < 0 || b < 0 || c < 0) continue;
        const y = a * y0 + b * y1 + c * y2;
        if (y > above && y < lo) lo = y;
      }
      return lo;
    };
    const spans: [string, number, number][] = [[SPRINT, ...M.places.FLIGHT_SPANS[SPRINT][0]], [CIRCUIT, 584, 620]];
    for (const [id, a, b] of spans) {
      const t = T[id];
      let checked = 0;
      for (let s = a; s <= b; s += t.ds) {
        const i = Math.round(s / t.ds);
        for (let f = -1; f <= 1; f += 0.25) {
          const p = t.pointAt(i, f * t.halfW[i]);
          const lo = lowestOver(p.x, p.z, p.y - 0.5);
          if (lo === Infinity) continue;
          checked++;
          expect(lo - p.y, `${id} ${s.toFixed(0)} m`).toBeGreaterThanOrEqual(16);
        }
      }
      expect(checked).toBeGreaterThan(40);
      // the inner shell meets the road's height beyond the wall line + 2.5 m on both sides
      for (let s = a; s <= b; s += t.ds) {
        const i = Math.round(s / t.ds);
        if (t.x[i] > H.x1 || t.x[i] < H.x0) continue;
        const dy = t.y[i] - H.axisY, half = Math.sqrt(H.rIn ** 2 - dy * dy);
        const off = Math.abs(t.z[i] - H.cz);
        expect(half - off).toBeGreaterThanOrEqual(t.wallOffset(i) + 2.5);
      }
    }
  });

  it('the Hollow\'s standing flanges stand 4 m beyond the corridor of both routes and over no road', ({ expect }) => {
    expect(M.arches.FLANGES.length).toBe(5);
    for (const f of M.arches.FLANGES) {
      if (f.side === 0) continue;
      const g = M.arches.flangeGeo(f, (x, z) => T[SPRINT].def.land.height(x, z), 0);
      verts([{ g }], (x, _y, z) => {
        for (const id of [SPRINT, CIRCUIT]) {
          const t = T[id], i = t.nearestGlobal(x, z);
          const d = Math.hypot(x - t.x[i], z - t.z[i]);
          expect(d).toBeGreaterThanOrEqual(t.halfW[i] + t.shoulder + 4);
        }
      });
    }
  });

  it('the Lianas: post faces at the wall line + 2.85 m, tips 4.5 m over the lanes', ({ expect }) => {
    const t = T[SPRINT];
    const sites = M.arches.lianaSites(t);
    expect(sites.length).toBe(9);
    for (const s of sites) expect(s.half - 1.7 - t.wallOffset(s.i)).toBeCloseTo(2.85, 2);
    let over = 0;
    for (const lod of [0, 1] as const) {
      const k = fakeKit(M.THREE);
      for (const p of M.arches.arches()) if (p.id === 'lianas') p.build(lod, k.kit, t);
      verts(k.geos, (x, y, z) => {
        const { i, lat, along } = lateral(t, x, z);
        if (Math.abs(along) > t.ds || Math.abs(lat) > t.halfW[i]) return;
        over++;
        expect(y - t.pointAt(i, lat).y).toBeGreaterThanOrEqual(4.45);
      });
    }
    expect(over).toBeGreaterThan(100);
  });

  it('P4\'s parts are district parts only, every one in a district of 3.4', ({ expect }) => {
    const all = [...M.spans.spans(), ...M.deck.deck(), ...M.casings.casings(), ...M.arches.arches()];
    expect(all.length).toBeGreaterThan(15);
    const ids = new Set<string>();
    for (const p of all) {
      expect(['start', 'creek', 'stair', 'plateau', 'causeway', 'finish', 'lagoon']).toContain(p.district);
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
    }
    for (const r of roadOf.values()) r.dispose();
  });
});


// ---------------------------------------------------------------- P5

describe('P5 river, people and creatures', () => {
  // imported inside the block, so the other packages' import lines never meet this one's
  const load = async () => {
    const [{ Track }, { ROUTES }, river, { placeProps }, { PRESETS }, { land }, { GATE_LINES, SANDBARS }, { glideShape }] = await Promise.all([
      import('../../src/world/track'), import('../../src/cities/amazon/routes'), import('../../src/cities/amazon/riverside'),
      import('../../src/world/propsLayout'), import('../../src/render/quality'), import('../../src/cities/amazon/land'),
      import('../../src/cities/amazon/places'), import('../../src/world/track'),
    ]);
    const tracks = Object.fromEntries(Object.keys(ROUTES).map((id) => [id, new Track(ROUTES[id]())]));
    return { tracks, river, placeProps, PRESETS, land, GATE_LINES, SANDBARS, glideShape };
  };
  let ctx: Awaited<ReturnType<typeof load>>;
  const sprint = () => ctx.tracks['amazon-canopy'], circuit = () => ctx.tracks['amazon-varzea'];
  const preset = (name: 'low' | 'medium' | 'high') => ({ shadows: false, preset: ctx.PRESETS[name], renderer: null });

  it('loads the routes', async ({ expect }) => { ctx = await load(); expect(Object.keys(ctx.tracks).length).toBe(2); }, 30000);

  it('puts every fixed river prop 4 m beyond the corridor, the boats and the platform on water', ({ expect }) => {
    for (const t of Object.values(ctx.tracks)) {
      const fixed = ctx.river.riverFixed(t);
      expect(fixed.filter((f) => f.kind === 'riverboat').every((f) => f.water)).toBe(true);
      for (const f of fixed) {
        const r = f.radius ?? ctx.river.RIVER_SIZES[f.kind].radius;
        const gap = f.underGlide ? ctx.river.roadGap(t, f.x, f.z, r) : ctx.river.clearance(t, f.x, f.z, r);
        expect(gap, `${f.kind} at ${f.x.toFixed(1)}, ${f.z.toFixed(1)}`).toBeGreaterThanOrEqual(4);
      }
      for (const w of ctx.river.riverWants(t)) if (w.kind === 'canoe') expect(['shore', 'water']).toContain(w.ground);
      // the placer finds every searched prop it asks for
      const props = ctx.placeProps(t);
      for (const k of ctx.river.DRAWN_PROPS) {
        const want = ctx.river.riverWants(t).filter((w) => w.kind === k).reduce((n, w) => n + (w.count ?? 1), 0);
        expect(props.filter((p) => p.kind === k).length, k).toBeGreaterThanOrEqual(want);
      }
    }
  });

  it('shows about 104 figures in the 11 groups of section 9.2, half on Low, all 4 m beyond the corridor', ({ expect }) => {
    const want: Record<string, number> = {
      'start-west': 14, 'start-east': 12, 'finish-beach': 16, 'finish-forest': 10, 'hollow-jump': 6, 'turnstile-launch': 8,
      'leap-lip': 6, 'leap-rim': 10, causeway: 6, 'root-hop': 6, 'lagoon-platform': 10,
    };
    const seen: Record<string, number> = {};
    for (const t of Object.values(ctx.tracks)) {
      for (const g of ctx.river.crowdGroups(t)) {
        seen[g.id] = g.figures.length;
        for (const f of g.figures) expect(ctx.river.roadGap(t, f.x, f.z, 0.6), `${g.id}`).toBeGreaterThanOrEqual(4);
      }
      const all = ctx.river.crowdFigures(t, false).length, low = ctx.river.crowdFigures(t, true).length;
      expect(low).toBeGreaterThanOrEqual(Math.floor(all / 2));
      expect(low).toBeLessThanOrEqual(Math.ceil(all / 2) + 11);
    }
    expect(seen).toEqual(want);
    expect(Object.values(seen).reduce((a, b) => a + b, 0)).toBe(104);
  });

  it('lays the caimans on sand 4 m beyond the corridor, swimmers in water, the falls pool 10 m under the glide', ({ expect }) => {
    const leap = ctx.GATE_LINES[0];
    for (const t of Object.values(ctx.tracks)) {
      const list = ctx.river.caimans(t);
      expect(list.length).toBeGreaterThanOrEqual(30);
      expect(list.filter((c) => c.bar === 2 && !c.swim).length).toBeGreaterThanOrEqual(4); // Caiman Crossing
      for (const c of list) {
        const r = ctx.river.caimanRadius(c.scale);
        expect(ctx.river.roadGap(t, c.x, c.z, r)).toBeGreaterThanOrEqual(4);
        if (c.swim) expect(ctx.land.height(c.x, c.z)).toBeLessThan(-0.6);
        else expect(ctx.land.height(c.x, c.z)).toBeGreaterThan(0.2);
        if (c.underGlide) {
          const ax = leap.start[0], az = leap.start[2], dx = leap.target[0] - ax, dz = leap.target[2] - az;
          const u = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.z - az) * dz) / (dx * dx + dz * dz)));
          const y = leap.start[1] + (leap.target[1] - leap.start[1]) * u + leap.apex * ctx.glideShape(u);
          expect(y - (c.y + 0.6)).toBeGreaterThan(10);
        } else expect(ctx.river.glideGap(t, c.x, c.z, r)).toBeGreaterThanOrEqual(4);
      }
      // the falls pool's are on the sprint
      if (t.def.id === 'amazon-canopy') expect(list.some((c) => c.underGlide)).toBe(true);
    }
  });

  it('keeps every lily pad 8.6 m from the Lily glide line, 300 of them (150 on Low)', ({ expect }) => {
    const pads = ctx.river.lilyPads(300);
    expect(pads.length).toBe(300);
    expect(ctx.river.lilyPads(150).length).toBe(150);
    for (const p of pads) expect(ctx.river.glideOff(ctx.river.LILY_GLIDE, p.x, p.z) - p.r).toBeGreaterThanOrEqual(8.6);
    expect(pads.filter((p) => p.flower).length).toBe(25);
  });

  it('draws crowds in 2, creatures in 4 (caimans 2, lilies 1, macaws 1), props in at most 4; three flocks, one on Low', async ({ expect }) => {
    const [{ crowd }, { creatures }, { buildProps }] = await Promise.all([
      import('../../src/cities/amazon/art/crowd'), import('../../src/cities/amazon/art/creatures'), import('../../src/cities/amazon/art/props'),
    ]);
    const THREE = await import('three');
    const meshes = (o: import('three').Object3D) => { let n = 0; o.traverse((m) => { if ((m as import('three').Mesh).isMesh) n++; }); return n; };
    for (const t of [sprint(), circuit()]) {
      const c = crowd(t, preset('medium'));
      expect(meshes(c[0].object)).toBe(2);
      const cr = creatures(t, preset('medium'));
      expect(meshes(cr[0].object)).toBe(4);
      const birds = cr[0].object.getObjectByName('amz-macaws') as import('three').Mesh;
      const flocks = new Set<number>();
      const a = birds.geometry.getAttribute('aPath');
      for (let i = 0; i < a.count; i += 30) flocks.add(a.getX(i));
      expect(flocks.size).toBe(3);
      const lowBirds = (creatures(t, preset('low'))[0].object.getObjectByName('amz-macaws') as import('three').Mesh).geometry.getAttribute('aPath');
      const lowFlocks = new Set<number>();
      for (let i = 0; i < lowBirds.count; i++) lowFlocks.add(lowBirds.getX(i));
      expect(lowFlocks.size).toBe(1);
      const p = buildProps(ctx.placeProps(t), false);
      expect(p.group.children.length).toBeLessThanOrEqual(4);
      expect(p.group.children.length).toBeGreaterThan(0);
      // update() allocates nothing: run it 1,000 times through a day and a night
      const atm = { hour: 20, lights: 1 } as unknown as import('../../src/render/tod').Atmosphere;
      const cam = new THREE.PerspectiveCamera();
      for (let k = 0; k < 1000; k++) { atm.hour = (k / 40) % 24; atm.lights = k % 2; cr[0].update?.(k, atm, cam); c[0].update?.(k, atm, cam); }
      for (const f of [cr[0].update, c[0].update]) if (f) expect(String(f)).not.toMatch(/new |\[\]|=> \{|\{ *[a-z]+:/);
      c[0].dispose(); cr[0].dispose(); p.dispose();
    }
  });

  it('paints the banners with shapes only, never lettering', async ({ expect }) => {
    const { paintBanners } = await import('../../src/cities/amazon/art/crowd');
    const calls: string[] = [];
    const g = new Proxy({}, {
      get: (_o, k: string) => (k === 'fillStyle' ? '' : (...a: unknown[]) => { void a; calls.push(k); }),
      set: () => true,
    });
    paintBanners(g as unknown as CanvasRenderingContext2D);
    expect(calls.length).toBeGreaterThan(10);
    expect(calls).not.toContain('fillText');
    expect(calls).not.toContain('strokeText');
  });
});


// ---------------------------------------------------------------- P6

describe('P6 nature', async () => {
  const { expect } = await import('vitest');
  const THREE = await import('three');
  const { ROUTES: ALL } = await import('../../src/world/routes');
  const { Track } = await import('../../src/world/track');
  const { placeScenery } = await import('../../src/world/sceneryLayout');
  const { placeProps } = await import('../../src/world/propsLayout');
  const { buildScenery, createSceneryMaterial } = await import('../../src/world/scenery');
  const { cityOf } = await import('../../src/cities');
  const T = await import('../../src/cities/amazon/trees');
  const { amazonTree } = await import('../../src/cities/amazon/art/trees');
  const { shellGeometry, shellHeight, shellEdges, SHELL } = await import('../../src/cities/amazon/art/shell');
  const { land } = await import('../../src/cities/amazon/land');
  const { canopyTop, amazonHeight } = await import('../../src/cities/amazon/terrain');
  const { FLIGHT_SPANS, CLEARINGS } = await import('../../src/cities/amazon/places');
  const { hash2 } = await import('../../src/core/rng');

  const tracks = Object.fromEntries(['amazon-canopy', 'amazon-varzea'].map((id) => [id, new Track(ALL[id]())]));
  const tris = (g: { getAttribute(n: string): { count: number } }) => g.getAttribute('position').count / 3;

  it('pick reproduces the weights over 10,000 candidates (where nothing thins it)', () => {
    const want: Record<string, number> = {}, got: Record<string, number> = {};
    let n = 0;
    const t = tracks['amazon-canopy'];
    for (let k = 0; n < 10000; k++) {
      const i = Math.floor(hash2(k, 7) * t.n), side = hash2(k, 11) < 0.5 ? -1 : 1, off = 12 + hash2(k, 13) * 600;
      const x = t.x[i] - t.tz[i] * side * off, z = t.z[i] + t.tx[i] * side * off;
      const rd = T.roadDist(x, z);
      if (rd < 45 || T.inClearing(x, z) || T.nearFlight(x, z)) continue;
      if (rd < 150 && T.inThin(x, z)) continue;
      const h = land.height(x, z), biome = land.biome(x, z);
      const w = T.weights(biome, h, 0.1, rd, x, z);
      for (const kind of T.KINDS) want[kind] = (want[kind] ?? 0) + (w[kind] ?? 0);
      const r = hash2(k, 17);
      const kind = T.pick(biome, x, z, h, 0.1, r);
      if (kind) got[kind] = (got[kind] ?? 0) + 1;
      n++;
    }
    for (const kind of T.KINDS) {
      const e = (want[kind] ?? 0) / n, o = (got[kind] ?? 0) / n;
      expect(Math.abs(o - e), `${kind}: ${o.toFixed(4)} against ${e.toFixed(4)}`).toBeLessThanOrEqual(Math.max(0.03 * e, 0.004));
    }
    expect(Object.values(got).reduce((a, b) => a + b, 0)).toBeGreaterThan(500);
  });

  it('only the verge near a ramp flight and in the clearings, and no crown over a flight\'s road', () => {
    for (const [id, t] of Object.entries(tracks)) {
      const items = placeScenery(t, 1, placeProps(t));
      const spans = FLIGHT_SPANS[id].flatMap(([a, b]) => Array.from({ length: Math.round((b - a) / t.ds) + 1 }, (_, k) => Math.round(a / t.ds) + k));
      for (const it of items) {
        const verge = it.kind === 'shrub' || it.kind === 'rock';
        if (!verge) for (const c of CLEARINGS) expect(Math.hypot(it.x - c.x, it.z - c.z), `${it.kind} in ${c.name}`).toBeGreaterThanOrEqual(c.r);
        if (verge) continue;
        const crown = amazonTree(it.kind, 1).boundingBox!;
        const half = Math.max(-crown.min.x, crown.max.x, -crown.min.z, crown.max.z) * it.scale;
        for (const i of spans) {
          const d = Math.hypot(it.x - t.x[i], it.z - t.z[i]);
          expect(d, `${it.kind} at ${it.x.toFixed(0)}, ${it.z.toFixed(0)} by ${id}'s flight`).toBeGreaterThanOrEqual(25);
          expect(d - half, `${it.kind}'s crown over ${id}'s flight road`).toBeGreaterThan(t.halfW[i] + t.shoulder);
        }
      }
    }
  }, 60000);

  it('each kind\'s triangles (section 10, the verge thinned) and its LOD1 keeps the crown\'s outline', () => {
    const want: Record<string, [number, number]> = { kapok: [610, 176], canopy: [308, 84], palm: [376, 78], shrub: [110, 40], strangler: [344, 80], rock: [80, 20] };
    for (const [kind, [a, b]] of Object.entries(want)) {
      const g0 = amazonTree(kind, 0), g1 = amazonTree(kind, 1);
      expect(Math.abs(tris(g0) - a), `${kind} LOD0 ${tris(g0)}`).toBeLessThanOrEqual(a * 0.03);
      expect(Math.abs(tris(g1) - b), `${kind} LOD1 ${tris(g1)}`).toBeLessThanOrEqual(b * 0.12);
      if (kind === 'shrub' || kind === 'rock') continue; // swapped at 50-70 m: only the trees' outlines count
      const b0 = g0.boundingBox!, b1 = g1.boundingBox!;
      expect(Math.abs(b1.max.y - b0.max.y), `${kind} height`).toBeLessThan(0.06 * b0.max.y + 0.2);
      expect(Math.abs(b1.max.x - b0.max.x) + Math.abs(b1.min.z - b0.min.z), `${kind} spread`).toBeLessThan(0.12 * (b0.max.x - b0.min.x) + 0.3);
    }
    expect(amazonTree('kapok', 0).boundingBox!.max.y).toBeGreaterThan(49);
    expect(cityOf('amazon').kit.scenery.kinds).toEqual(T.KINDS);
  });

  it('the canopy shell: nothing near a road, the skirt to 140 m, about 22 k triangles (5.5 k on Low), no shadow', () => {
    const g = shellGeometry(SHELL.grid), lo = shellGeometry(SHELL.lowGrid);
    expect(tris(g)).toBeGreaterThan(17000); expect(tris(g)).toBeLessThan(27000);
    expect(tris(lo)).toBeGreaterThan(4000); expect(tris(lo)).toBeLessThan(7500);
    const p = g.getAttribute('position');
    let full = 0;
    for (let i = 0; i < p.count; i += 3) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = T.roadDist(x, z);
      const [hole, fullAt] = shellEdges(x, z);
      if (d < hole) expect(y, `a shell vertex ${d.toFixed(0)} m from a road`).toBeLessThanOrEqual(Math.max(amazonHeight(x, z), -1) + 3.01);
      if (d >= fullAt && shellHeight(x, z) !== null) { expect(y).toBeCloseTo(canopyTop(x, z) - 1.5, 3); full++; }
    }
    expect(full).toBeGreaterThan(1000);
    expect(shellHeight(430, -415), 'the Mother Tree\'s glade is open').toBeNull();
  });

  it('the shell extra draws one mesh that casts no shadow and paints no lettering', async () => {
    const calls: string[] = [];
    const ctx2d = new Proxy({}, { get: (_t, k: string) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a: unknown[]) => { void a; calls.push(k); }), set: () => true });
    const g = globalThis as unknown as { document?: unknown };
    const had = g.document;
    g.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
    try {
      const { shell } = await import('../../src/cities/amazon/art/shell');
      const { PRESETS } = await import('../../src/render/quality');
      const [x] = shell(tracks['amazon-canopy'], { shadows: true, preset: PRESETS.medium, renderer: null });
      const mesh = x.object as InstanceType<typeof THREE.Mesh>;
      expect(mesh.castShadow).toBe(false);
      expect(mesh.receiveShadow).toBe(true);
      expect(calls).not.toContain('fillText');
      expect(calls).not.toContain('strokeText');
      x.dispose();
    } finally { g.document = had; }
  });

  it('E5: other cities keep the base scenery; the Amazon draws tree by tree, each kind at its own distance', () => {
    // Japan now brings its (heavier) cherry trees to the simple mesh sooner; it still draws in batches
    const jk = cityOf('japan').kit.scenery;
    expect([jk.lodAt, jk.shadowLodBeyond, jk.casters, jk.perTree]).toEqual([{ blossom: 95 }, undefined, undefined, undefined]);
    const t = tracks['amazon-canopy'];
    const items = placeScenery(t, 0.75, placeProps(t));
    const b = buildScenery(items, createSceneryMaterial(), true, 'amazon');
    const meshes = b.group.children as InstanceType<typeof THREE.InstancedMesh>[];
    expect(meshes.filter((m) => m.name.startsWith('shadow-')).map((m) => m.name).sort()).toEqual(['shadow-canopy', 'shadow-canopy~1', 'shadow-kapok', 'shadow-kapok~1']);
    expect(meshes.length).toBeLessThanOrEqual(6 * 3 + 8);
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 3600);
    const i = 300;
    cam.position.set(t.x[i] - t.tx[i] * 7, t.y[i] + 2.6, t.z[i] - t.tz[i] * 7);
    cam.lookAt(t.x[i] + t.tx[i] * 10, t.y[i] + 1.2, t.z[i] + t.tz[i] * 10);
    cam.updateMatrixWorld();
    b.update(cam, 650);
    const m4 = new THREE.Matrix4(), s = new THREE.Sphere();
    let checked = 0;
    for (const kind of T.KINDS) for (const lod of [0, 1]) {
      const mesh = b.group.getObjectByName(`${kind}-near${lod ? '~1' : ''}`) as InstanceType<typeof THREE.InstancedMesh> | undefined;
      if (!mesh) continue;
      const bs = amazonTree(kind, 0).boundingSphere!;
      for (let k = 0; k < mesh.count; k++) {
        mesh.getMatrixAt(k, m4);
        s.copy(bs).applyMatrix4(m4);
        const gap = cam.position.distanceTo(s.center) - s.radius;
        if (lod) expect(gap, `${kind} simple at ${gap.toFixed(0)} m`).toBeGreaterThan(T.LOD_AT[kind] - 0.01);
        else expect(gap, `${kind} detailed at ${gap.toFixed(0)} m`).toBeLessThanOrEqual(T.LOD_AT[kind] + 6.01);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(100);
    b.dispose();
  }, 60000);

  it('E5: the cell walk draws every tree a full walk would, at the same LOD; each frame refills half the kinds, a cut refills all', () => {
    const t = tracks['amazon-canopy'];
    const items = placeScenery(t, 0.75, placeProps(t));
    const lodAt = cityOf('amazon').kit.scenery.lodAt!;
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 3600);
    const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    const pos = new THREE.Vector3(), scl = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Sphere();
    const place = (i: number, back = 7) => {
      cam.position.set(t.x[i] - t.tx[i] * back, t.y[i] + 2.6, t.z[i] - t.tz[i] * back);
      cam.lookAt(t.x[i] + t.tx[i] * 10, t.y[i] + 1.2, t.z[i] + t.tz[i] * 10);
      cam.updateMatrixWorld();
    };
    /** what a scenery draws, by tree foot: the mesh drawing it */
    const drawn = (b: ReturnType<typeof buildScenery>) => {
      const got = new Map<string, string>();
      for (const mesh of b.group.children as InstanceType<typeof THREE.InstancedMesh>[]) {
        if (mesh.name.startsWith('shadow-') || !mesh.visible) continue;
        const a = mesh.instanceMatrix.array;
        for (let k = 0; k < mesh.count; k++) got.set(`${a[k * 16 + 12]},${a[k * 16 + 14]}`, mesh.name);
      }
      return got;
    };
    // a full walk's trees from a fresh start (none simple yet): in range, in view, each at its own LOD
    const expected = () => {
      frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const want = new Map<string, string>();
      for (const it of items) {
        if (!T.KINDS.includes(it.kind)) continue;
        q.setFromAxisAngle(up, it.rot);
        m4.compose(pos.set(it.x, it.y, it.z), q, scl.set(it.scale, it.scale * it.stretch, it.scale));
        s.copy(amazonTree(it.kind, 0).boundingSphere!).applyMatrix4(m4);
        const dx = s.center.x - cam.position.x, dz = s.center.z - cam.position.z;
        if (dx * dx + dz * dz > (650 + s.radius) ** 2 || !frustum.intersectsSphere(s)) continue;
        const simple = it.far || cam.position.distanceTo(s.center) - s.radius > 650 * Math.min(0.6, lodAt[it.kind] / 650) + 6;
        want.set(`${Math.fround(it.x)},${Math.fround(it.z)}`, `${it.kind}-${it.far ? 'far' : 'near'}${simple ? '~1' : ''}`);
      }
      return want;
    };
    let compared = 0;
    for (const i of [120, 300, 900, 1800]) {
      const fresh = buildScenery(items, createSceneryMaterial(), false, 'amazon');
      place(i);
      fresh.update(cam, 650);
      const got = drawn(fresh), want = expected();
      for (const [key, name] of want) expect(got.get(key), `tree at ${key}`).toBe(name);
      // the widened view adds only a few trees at its edges
      expect(got.size).toBeLessThan(want.size * 1.25 + 40);
      compared += want.size;
      fresh.dispose();
    }
    expect(compared).toBeGreaterThan(1000);

    // frame 1 fills every kind; from then on each frame refills half the kinds and keeps the other
    // half (filled the frame before): the camera 1 m on still sees every tree it should
    const b = buildScenery(items, createSceneryMaterial(), false, 'amazon');
    const meshes = b.group.children as InstanceType<typeof THREE.InstancedMesh>[];
    const versions = () => meshes.map((m) => m.instanceMatrix.version);
    place(400);
    b.update(cam, 650);
    const v1 = versions();
    place(400, 6);
    b.update(cam, 650);
    const v2 = versions(), second = drawn(b);
    for (const key of expected().keys()) expect(second.has(key), `kept tree at ${key}`).toBe(true);
    b.update(cam, 650);
    const v3 = versions();
    // no mesh is refilled on two frames in a row, and each frame refills some
    meshes.forEach((m, k) => expect(v2[k] !== v1[k] && v3[k] !== v2[k], m.name).toBe(false));
    expect(v2.some((v, k) => v !== v1[k])).toBe(true);
    expect(v3.some((v, k) => v !== v2[k])).toBe(true);
    // a cut (a respawn 500 points on) refills that same frame, even right after a refill
    place(900);
    b.update(cam, 650);
    const now = drawn(b);
    for (const [key, name] of expected()) expect(now.get(key), `tree at ${key} after the cut`).toBe(name);
    b.dispose();
  }, 120000);
});


// ---------------------------------------------------------------- P7

describe('P7 sky, water and life', () => {
  // its own imports (dynamic, so this block's merge touches no other line); the extras paint a few
  // canvases, and a canvas that takes every call and draws nothing will do
  const load = async () => {
    const { vi, expect } = await import('vitest');
    const paint: unknown = new Proxy({}, {
      get: (_o, key) => key === 'measureText' ? () => ({ width: 0 })
        : key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
        : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
        : () => {},
      set: () => true,
    });
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });
    const THREE = await import('three');
    const { Track } = await import('../../src/world/track');
    const { ROUTES } = await import('../../src/cities/amazon/routes');
    const { PRESETS } = await import('../../src/render/quality');
    const tod = await import('../../src/render/tod');
    const { SKY } = await import('../../src/cities/amazon/sky');
    const places = await import('../../src/cities/amazon/places');
    const W = await import('../../src/cities/amazon/art/waters');
    const F = await import('../../src/cities/amazon/art/fallsWater');
    const X = await import('../../src/cities/amazon/art/fx');
    const L = await import('../../src/cities/amazon/art/life');
    const T = await import('../../src/cities/amazon/art/tepuis');
    const tracks = { canopy: new Track(ROUTES['amazon-canopy']()), varzea: new Track(ROUTES['amazon-varzea']()) };
    const ctx = (q: 'low' | 'medium' | 'high' | 'ultra') => ({ shadows: true, preset: PRESETS[q], renderer: null });
    const keys = tod.cityKeys(SKY.keys);
    const atm = (hour: number, rain = 0, yaw = -1) => {
      const a = tod.createAtmosphere();
      tod.evaluate(a, hour, { t: 0, wet: rain, rain, cloud: rain ? 1 : 0.35, fog: rain ? 0.3 : 0.12 }, yaw, 0.35, keys);
      a.fogDensity *= SKY.fogScale ?? 1;
      return a;
    };
    /** draws (meshes and points) and triangles under an object */
    const cost = (o: InstanceType<typeof THREE.Object3D>) => {
      let draws = 0, tris = 0;
      o.traverse((m) => {
        const g = (m as { geometry?: InstanceType<typeof THREE.BufferGeometry> }).geometry;
        if (!g) return;
        draws++;
        if (!(m as { isPoints?: boolean }).isPoints) tris += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
      });
      return { draws, tris };
    };
    return { THREE, vi, expect, tracks, ctx, atm, cost, places, W, F, X, L, T };
  };
  let cached: ReturnType<typeof load> | null = null;
  const get = () => (cached ??= load());

  it('the plateau river: a ribbon along PLATEAU_RIVER at 47.5 m, 19 m each side, 2 m short of the lip, white over its last 12 m', async () => {
    const { expect, places, W, THREE, tracks, ctx, cost } = await get();
    const g = W.ribbonGeometry();
    const p = g.getAttribute('position'), c = g.getAttribute('color');
    const brown = new THREE.Color(W.RIBBON.colour), white = new THREE.Color(W.RIBBON.foam);
    const pts = places.PLATEAU_RIVER.pts;
    const lip = W.alongPolyline(pts, 150, places.FALLS.z);
    expect(W.ribbonEnd()).toBeCloseTo(lip - 2, 6);
    for (let v = 0; v < p.count; v += 2) {
      // each cross-section is 38 m wide, centred on the river's line
      const ax = p.getX(v), az = p.getZ(v), bx = p.getX(v + 1), bz = p.getZ(v + 1);
      expect(Math.hypot(ax - bx, az - bz)).toBeCloseTo(38, 3);
      const s = W.alongPolyline(pts, (ax + bx) / 2, (az + bz) / 2);
      const at = W.pointAlong(pts, s);
      expect(Math.hypot(at[0] - (ax + bx) / 2, at[1] - (az + bz) / 2)).toBeLessThan(0.5);
      expect(s).toBeLessThanOrEqual(lip - 2 + 1e-3);
      const toEnd = lip - 2 - s;
      if (toEnd > 12) expect(Math.abs(c.getX(v) - brown.r)).toBeLessThan(1e-4);
      if (toEnd < 8) expect(Math.abs(c.getX(v) - white.r)).toBeLessThan(1e-4);
    }
    // the last section ends 2 m before the lip's line (z −472), across the falls' 40 m
    const last = p.count - 2;
    expect((p.getZ(last) + p.getZ(last + 1)) / 2).toBeCloseTo(places.FALLS.z - 2, 0);
    const [extra] = W.waters(tracks.canopy, ctx('medium'));
    expect(extra.object.position.y).toBe(47.5);
    expect(cost(extra.object).draws).toBe(1);
    extra.dispose();
  });

  it('every effect buffer has 11.3\'s size for its preset and is never reallocated over 1,000 updates', async () => {
    const { expect, THREE, tracks, ctx, atm, X, L } = await get();
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 3000);
    const want = {
      low: { mist: 0, shafts: 0, streaks: 0, life: 150 },
      medium: { mist: 6, shafts: 8, streaks: 1800, life: 1100 },
      high: { mist: 6, shafts: 8, streaks: 3500, life: 1400 },
      ultra: { mist: 6, shafts: 8, streaks: 5000, life: 2000 },
    } as const;
    expect(L.LIFE_SIZES.medium.butterfly).toBe(120);
    for (const q of ['low', 'medium', 'high', 'ultra'] as const) {
      for (const track of [tracks.canopy, tracks.varzea]) {
        const fx = X.fx(track, ctx(q));
        const lf = L.life(track, ctx(q));
        const quads = (name: string) => {
          const m = fx[0]?.object.getObjectByName(name) as InstanceType<typeof THREE.Mesh> | undefined;
          return m ? m.geometry.index!.count / 6 : 0;
        };
        expect(quads('amz-mist')).toBe(want[q].mist);
        expect(quads('amz-shafts')).toBe(want[q].shafts);
        expect(quads('amz-rain')).toBe(want[q].streaks);
        if (q === 'low') expect(fx).toHaveLength(0); // Low: no mist, shafts or streaks at all
        const pts = lf[0].object as InstanceType<typeof THREE.Points>;
        expect(pts.geometry.getAttribute('position').count).toBe(want[q].life);
        if (q === 'low') expect(L.LIFE_SIZES.low).toEqual({ firefly: 150, butterfly: 0, leaf: 0, mote: 0, bat: 0, foxfire: 0 });
        // a thousand frames through a storm, a sunset and a night: the same arrays, never replaced
        const arrays = [...fx, ...lf].flatMap((x) => {
          const out: unknown[] = [];
          x.object.traverse((m) => {
            const g = (m as { geometry?: InstanceType<typeof THREE.BufferGeometry> }).geometry;
            if (g) for (const a of Object.values(g.attributes)) out.push(a, (a as { array: unknown }).array);
          });
          return out;
        });
        const skies = [atm(15.2, 1, 0.4), atm(18.5), atm(20.5)];
        for (let f = 0; f < 1000; f++) {
          cam.position.set(Math.sin(f) * 40, 20, f * 0.5);
          for (const x of [...fx, ...lf]) x.update?.(f / 60, skies[f % 3], cam);
        }
        const after = [...fx, ...lf].flatMap((x) => {
          const out: unknown[] = [];
          x.object.traverse((m) => {
            const g = (m as { geometry?: InstanceType<typeof THREE.BufferGeometry> }).geometry;
            if (g) for (const a of Object.values(g.attributes)) out.push(a, (a as { array: unknown }).array);
          });
          return out;
        });
        expect(after.length).toBe(arrays.length);
        after.forEach((a, i) => expect(a).toBe(arrays[i]));
        for (const x of [...fx, ...lf]) x.dispose();
      }
    }
  });

  it('fireflies from about 19.4 h; butterflies by day; rain streaks only in the rain', async () => {
    const { expect, X, THREE, tracks, ctx, atm, L } = await get();
    expect(X.nightOf(12)).toBe(0);
    expect(X.nightOf(19.0)).toBe(0);
    expect(X.nightOf(19.4)).toBeGreaterThan(0.4);
    expect(X.nightOf(20.1)).toBe(1);
    expect(X.nightOf(2)).toBe(1);
    expect(X.nightOf(6)).toBe(0);
    const cam = new THREE.PerspectiveCamera();
    const [lf] = L.life(tracks.varzea, ctx('low'));
    const u = ((lf.object as InstanceType<typeof THREE.Points>).material as InstanceType<typeof THREE.ShaderMaterial>).uniforms;
    lf.update!(1, atm(17), cam);
    expect(u.uNight.value).toBe(0);
    expect(u.uDay.value).toBe(1);
    lf.update!(2, atm(20.1), cam);
    expect(u.uNight.value).toBe(1);
    expect(u.uDay.value).toBe(0);
    const [fx] = X.fx(tracks.canopy, ctx('medium'));
    const rain = fx.object.getObjectByName('amz-rain')!;
    fx.update!(1, atm(15.2, 0), cam);
    expect(rain.visible).toBe(false);
    fx.update!(2, atm(15.2, 1, 0.4), cam);
    expect(rain.visible).toBe(true);
    fx.dispose();
    lf.dispose();
  });

  it('the falls in 2 draws with about 1,000 curtain triangles; the streaks fall at the water\'s own speed', async () => {
    const { expect, tracks, ctx, cost, F, THREE } = await get();
    for (const q of ['low', 'medium'] as const) {
      const xs = F.fallsWater(tracks.canopy, ctx(q));
      expect(xs).toHaveLength(1);
      const c = cost(xs[0].object);
      expect(c.draws).toBe(2);
      const curtain = xs[0].object.getObjectByName('amz-falls-curtain') as InstanceType<typeof THREE.Mesh>;
      const ct = curtain.geometry.index!.count / 3;
      expect(ct).toBeGreaterThan(900);
      expect(ct).toBeLessThan(1200);
      // the curtain spans x 130–170 at the lip, from 47.5 m to the pool
      curtain.geometry.computeBoundingBox();
      const b = curtain.geometry.boundingBox!;
      expect(b.min.x).toBeGreaterThanOrEqual(129);
      expect(b.max.x).toBeLessThanOrEqual(171);
      expect(b.max.y).toBeCloseTo(47.5, 3);
      expect(b.min.y).toBeCloseTo(0, 3);
      xs[0].dispose();
    }
    expect(F.fallTime(0)).toBe(0);
    // 1.5 m/s over the lip; about 30.5 m/s at the foot: 47.5 m in about 2.96 s
    expect(F.fallTime(47.5)).toBeCloseTo((Math.sqrt(2 * 9.81 * 47.5 + 2.25) - 1.5) / 9.81, 9);
    expect(9.81 * F.fallTime(47.5) + 1.5).toBeCloseTo(30.56, 1);
  });

  it('the rainbow sits 40.6–42.3° from the antisolar point and the leap camera sees it at 18.52 h', async () => {
    const { expect, THREE } = await get();
    const tod = await import('../../src/render/tod');
    // the `leap` shot's camera (CITY.md 13.2) looking at the spray, Golden Canopy's sun at 18.52 h
    const sun = tod.sunDirection(18.52, -1.0);
    const cam = new THREE.Vector3(149.3, 60.5, -427.4);
    const anti = sun.clone().negate();
    // somewhere in the spray (the foot cloud's column and the veil over it) lies on the bow
    let hit = 0;
    for (let y = 3; y <= 70; y += 1) for (let x = 120; x <= 180; x += 2) for (let z = -470; z <= -440; z += 2) {
      const v = new THREE.Vector3(x, y, z).sub(cam).normalize();
      const a = THREE.MathUtils.radToDeg(Math.acos(v.dot(anti)));
      if (a > 40.6 && a < 42.3) hit++;
    }
    expect(hit).toBeGreaterThan(50);
    expect(sun.y).toBeGreaterThan(0.02); // the bow shows only with the sun up
  });

  it('the tepuis: 1 draw, 960 triangles (480 on Low), no shadow, drawn at the far plane', async () => {
    const { expect, tracks, ctx, cost, T, THREE } = await get();
    for (const [q, n] of [['low', 480], ['medium', 960], ['ultra', 960]] as const) {
      const [x] = T.tepuis(tracks.canopy, ctx(q));
      const c = cost(x.object);
      expect(c.draws).toBe(1);
      expect(c.tris - 2).toBe(n); // and the east tepui's 2-triangle waterfall thread
      const m = x.object as InstanceType<typeof THREE.Mesh>;
      expect(m.castShadow).toBe(false);
      expect(m.frustumCulled).toBe(false);
      expect((m.material as InstanceType<typeof THREE.ShaderMaterial>).vertexShader).toContain('p.z = p.w');
      x.dispose();
    }
    // the walls face out
    const g = T.tepuiGeometry(false);
    const p = g.getAttribute('position'), nr = g.getAttribute('normal');
    let out = 0;
    for (let i = 0; i < 64 * 6; i++) if ((p.getX(i) - 520) * nr.getX(i) + (p.getZ(i) + 2900) * nr.getZ(i) >= 0) out++;
    expect(out).toBe(64 * 6);
  });

  it('puts the document back for the blocks after it', async () => {
    const { vi } = await get();
    vi.unstubAllGlobals();
  });
});


// ---------------------------------------------------------------- P8

import * as p8Track from '../../src/world/track';
import * as p8Cities from '../../src/cities';
import * as p8Places from '../../src/cities/amazon/places';
import * as p8Routes from '../../src/cities/amazon/routes';
import * as p8Events from '../../src/cities/amazon/events';
import * as p8Radio from '../../src/cities/amazon/radio';
import * as p8Checks from '../../src/cities/amazon/checks';
import * as p8Sky from '../../src/cities/amazon/sky';
import * as p8Props from '../../src/world/propsLayout';

describe('P8 assembly', () => {
  const sprint = new p8Track.Track(p8Routes.ROUTES['amazon-canopy']());
  const circuit = new p8Track.Track(p8Routes.ROUTES['amazon-varzea']());
  const city = p8Cities.CITY_BY_ID['amazon'];

  it('registers the finished city once, with its credits', ({ expect }) => {
    expect(city).toBeDefined();
    expect(p8Cities.CITIES.filter((c) => c.id === 'amazon').length).toBe(1);
    expect(city.credits).toEqual([['Sumaúma Falls', 'Rainforest, river, falls, ruins and creatures generated from the route data']]);
    expect(city.routeOrder).toEqual(['amazon-canopy', 'amazon-varzea']);
  });

  it('runs the cup\'s five events with the re-timed targets (CITY.md 12.1)', ({ expect }) => {
    const T = Object.fromEntries(p8Events.EVENTS.map((e) => [e.id, e.targets]));
    expect(T).toEqual({
      'amazon-golden-canopy': [0, 0, 0, 110000], // pilot 112.4 s
      'amazon-buttress-ballet': [2000, 4000, 6000, 10000], // pilot (drifting 0.6) scores 7,800-9,900
      'amazon-cloudburst': [0, 0, 0, 120500], // pilot 122.9 s
      'amazon-sun-in-the-crown': [140000, 130000, 119500, 112000], // the sunset; 1.165, 1.071, 1.0 x 111.8 s
      'amazon-firefly-night': [0, 0, 0, 274000], // pilot 279.5 s
    });
    const crown = p8Events.EVENTS.find((e) => e.id === 'amazon-sun-in-the-crown')!;
    // the medals stay in order, and the sunset is still the bronze line
    for (let k = 1; k < 4; k++) expect(crown.targets[k]).toBeLessThan(crown.targets[k - 1]);
    expect(p8Events.CHAMPIONSHIPS.map((c) => c.events)).toEqual([p8Events.EVENTS.map((e) => e.id)]);
    for (const e of p8Events.EVENTS) expect(e.rivals.length).toBe(e.type === 'drift' || e.type === 'sunset' ? 0 : 5);
  });

  it('wires the B11 groups (gate and ramp calls, the rivals\' flights) into the city\'s radio (CITY.md 12.3)', ({ expect }) => {
    expect(city.radio).toBe(p8Radio.RADIO);
    for (const k of ['gateAhead_amazon-canopy', 'rampAhead_amazon', 'flight_nyx_amazon-canopy', 'flight_dario_amazon-canopy']) {
      expect(city.radio[k]?.length, k).toBe(1);
    }
  });

  it('stands Brink Bridge\'s anchors at least 4 m beyond the corridor, from BRINK_ANCHORS alone', ({ expect }) => {
    const gap = (t: p8Track.Track, x: number, z: number, r: number) => {
      let best = Infinity;
      const n = t.closed ? t.n : t.n - 1;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % t.n;
        const ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az;
        const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        const edge = t.halfW[i] * (1 - u) + t.halfW[j] * u + t.shoulder;
        best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u) - edge - r);
      }
      return best;
    };
    const fixed = p8Checks.checkProps(sprint).filter((f) => f.kind === 'brink-anchor');
    expect(fixed.map((f) => [f.x, f.z])).toEqual(p8Places.BRINK_ANCHORS.map((a) => [a.x, a.z]));
    const placed = p8Props.placeProps(sprint).filter((p) => p.kind === 'brink-anchor');
    for (const a of p8Places.BRINK_ANCHORS) {
      expect(gap(sprint, a.x, a.z, a.r), `(${a.x}, ${a.z})`).toBeGreaterThanOrEqual(4.5); // past the placer's margin too
      expect(Math.abs(sprint.def.land.height(a.x, a.z) - a.y)).toBeLessThan(0.1);
      // with the placer's margin cleared, the engine places them, so check-world checks them
      expect(placed.some((p) => p.x === a.x && p.z === a.z), `(${a.x}, ${a.z}) placed`).toBe(true);
    }
  });

  it('gives the Leap its speed margin and keeps Lily Lagoon at the defaults', ({ expect }) => {
    const leap = sprint.def.wingGates![0], lily = circuit.def.wingGates![0];
    expect(leap.minSpeed).toBe(22);
    expect(leap.minApex).toBeUndefined();
    expect(sprint.gates[0].minSpeed).toBe(22);
    expect(sprint.gates[0].apex).toBeCloseTo(7.8, 1);
    expect(leap.look).toEqual({ yaw: -0.7, from: 0, to: 0.62 });
    expect(lily.minSpeed).toBeUndefined();
    expect(circuit.gates[0].minSpeed).toBe(p8Track.GLIDE.minSpeed);
  });

  it('moves into the RouteDefs and the CityDef the planned fields the base has (CITY.md 5.3)', ({ expect }) => {
    // dressedSpans: the free-hanging spans, named by `dress` as the base's type
    expect(sprint.def.dressedSpans).toEqual(p8Places.ROUTE_EXTRAS.canopy.dressedSpans);
    expect(sprint.def.dressedSpans!.map((d) => d.dress)).toEqual(['rope-span', 'brink']);
    expect(circuit.def.dressedSpans).toBeUndefined();
    for (const r of Object.values(p8Places.PLANNED)) for (const d of r.dressedSpans) expect(typeof d.dress).toBe('string');
    // setPieces: each kind once per route
    expect(sprint.def.setPieces).toEqual([
      { s: 692, kind: 'tunnel' }, { s: 801, kind: 'low' }, { s: 1416, kind: 'crane' }, { s: 1962, kind: 'glide', side: 1 },
    ]);
    expect(circuit.def.setPieces).toEqual([
      { s: 600, kind: 'tunnel' }, { s: 1110, kind: 'low' }, { s: 1301, kind: 'glide', side: 1 }, { s: 1590, kind: 'crane' },
    ]);
    // lampZones: fire bowls, beach torches, boardwalk lanterns in the sky's lamp colours
    const L = p8Sky.AMZ_LAMPS;
    expect(sprint.def.lampZones).toEqual([
      { from: 2600, to: 3058, spacing: 30, side: 0, colour: L.fireBowl }, { from: 3640, to: 3870, spacing: 25, side: -1, colour: L.torch },
    ]);
    expect(circuit.def.lampZones).toEqual([{ from: 1195, to: 1592, spacing: 20, side: 0, colour: L.lantern }]);
    for (const t of [sprint, circuit]) {
      expect(t.def.lampZones!.length).toBeLessThanOrEqual(4);
      const keys = Object.keys(t.def);
      for (const k of ['arches', 'pillarGaps']) expect(keys, k).not.toContain(k);
      expect(t.def.humps).toBeUndefined();
    }
    // the title shot (E8's title?)
    expect(city.title).toEqual({ side: 1, lookUp: 1.3 });
    // what moved left PLANNED; arches, the spans' looks and the Leap's look stay
    for (const r of Object.values(p8Places.PLANNED)) {
      const keys = Object.keys(r);
      for (const k of ['setPieces', 'lampZones', 'title']) expect(keys, k).not.toContain(k);
      for (const k of ['dressedSpans', 'arches', 'look']) expect(keys, k).toContain(k);
    }
    expect(p8Places.OPEN_EDGES).toBe(false);
    expect(p8Places.BRINK_OPEN).toBe(false);
  });
});


// ---------------------------------------------------------------- M3 falls

describe('M3 falls', () => {
  it('the curtain carries the plunge pool\'s foam disc and the spray one bow sheet, still 2 draws', async () => {
    const { expect } = await import('vitest');
    const F = await import('../../src/cities/amazon/art/fallsWater');
    const { Track } = await import('../../src/world/track');
    const { ROUTES } = await import('../../src/cities/amazon/routes');
    const { PRESETS } = await import('../../src/render/quality');
    const g = F.curtainGeometry();
    const info = g.getAttribute('aInfo'), pos = g.getAttribute('position');
    const foot = F.sprayFoot();
    let pool = 0;
    for (let i = 0; i < info.count; i++) {
      if (info.getY(i) !== 3) continue;
      pool++;
      expect(pos.getY(i)).toBeCloseTo(F.POOL.y, 6);
      expect(Math.abs(pos.getX(i) - foot.x)).toBeLessThanOrEqual(F.POOL.r1 * 1.25 + 1e-6);
      expect(pos.getZ(i)).toBeGreaterThanOrEqual(foot.z - 4 - 1e-6); // in front of the face only
    }
    expect(pool).toBe((F.POOL.rings + 1) * (F.POOL.seg + 1));
    const t = new Track(ROUTES['amazon-canopy']());
    const [x] = F.fallsWater(t, { shadows: true, preset: PRESETS.medium, renderer: null } as never);
    const spray = x.object.getObjectByName('amz-falls-spray') as unknown as { geometry: { getAttribute(n: string): { count: number; getX(i: number): number } } };
    const seed = spray.geometry.getAttribute('aSeed');
    let bow = 0;
    for (let i = 0; i < seed.count; i += 4) if (seed.getX(i) === 2) bow++;
    expect(bow).toBe(F.SPRAY.bow);
    x.dispose();
  });
});
