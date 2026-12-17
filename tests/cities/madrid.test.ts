// Madrid's tests: one describe block per build package (CITY.md 2.1, 15). Each package edits only
// its own block.

import { describe, expect, it, vi } from 'vitest';
import { Track } from '../../src/world/track';
import { RAMP, rampFlightZones, resolveRings, routePlacements, validateRamps, validateRings } from '../../src/world/placements';
import { cityKeys, sunDirection, createAtmosphere, evaluate, type Atmosphere } from '../../src/render/tod';
import { CITY_BY_ID, cityOf } from '../../src/cities';
import { RADIO as ALL_RADIO } from '../../src/game/radio';
import { RIVALS } from '../../src/game/roster';
import { weatherLabel } from '../../src/game/career';
import { madrid } from '../../src/cities/madrid';
import { madridHeight, waterAt, WATERS, CANAL, land, DIOSA, biomeAt } from '../../src/cities/madrid/land';
import { ROUTES, ROUTE_ORDER } from '../../src/cities/madrid/routes';
import { EVENTS, CHAMPIONSHIPS } from '../../src/cities/madrid/events';
import { RADIO } from '../../src/cities/madrid/radio';
import { SKY, RING_CREST, SKY_KEYS, GOLDEN_YAW } from '../../src/cities/madrid/sky';
import { CHECK_KINDS, CHECK_SIZES, checkProps } from '../../src/cities/madrid/checks';
import { CALDERA_LINE, GEMELAS, lineAt, CALDERA, LM, type Place, RAIL, UNDERPASS, AVENIDA, PROMENADE, PUENTE, TELEFERICO, MADRID } from '../../src/cities/madrid/places';
import * as THREE from 'three';
import { paintAtlasA, paintAtlasC, paintAtlasD, cellRect, CELL_A, CELL_C, CELL_D, RECTS_C, RECTS_D } from '../../src/cities/madrid/art/atlas';
import { createKit, pickLod, lodEdges, districtsExtra, type DistrictDef, buildDistrictLod, type Lod } from '../../src/cities/madrid/art/core';
import { MAT, GLOW, CROWD, MAT_TABLE, M_CITY, M_GLOW, M_CROWD, M_CITY_I, MADRID_U } from '../../src/cities/madrid/art/materials';
import { SCENERY_SHADOW_LAYER } from '../../src/world/scenery';
import { worldUniforms } from '../../src/world/terrainMesh';
import { PRESETS } from '../../src/render/quality';
import { buildCaldera, caldera, stage, stagingState } from '../../src/cities/madrid/art/caldera';
import { AX, AZ, CX, CZ, diveDepth, lineNear, plazaAt, portalTop, type GateLine } from '../../src/cities/madrid/art/caldera/frame';
import { towers, TOWER_HEIGHTS } from '../../src/cities/madrid/art/towers';
import { civic, COLUMNA } from '../../src/cities/madrid/art/civic';
import { avenida, avenidaPlots } from '../../src/cities/madrid/art/avenida';
import { readFileSync } from 'node:fs';
import { rio, puenteArches, puentePiers, archUnderside, PASARELA_ENDS, telefericoSupports, beachLayout, PARASOL_R, miradorFrame, PUENTE_SPRING } from '../../src/cities/madrid/art/rio';
import { corridorDistance, glideDistance, placeScenery, itemClearance, type SceneryItem, SCENERY_CLEARANCE } from '../../src/world/sceneryLayout';
import { fabricLayout, fabricTracks, fabricOccupied, perimeter, rectGap, landmarkRect, landmarkGap, pointGap, ROOF, type Rect } from '../../src/cities/madrid/art/blocks/layout';
import { buildingGeometry, farGeometry, M_FABRIC, M_FABRIC_DEPTH } from '../../src/cities/madrid/art/blocks/mesh';
import { fabric } from '../../src/cities/madrid/art/blocks';
import { hash2 } from '../../src/core/rng';
import { scenery, SCENERY_KINDS, ROUTE_CLEAR, NEAR, routeIndex, zoneAt } from '../../src/cities/madrid/trees';
import { madridTree, madridColour } from '../../src/cities/madrid/art/trees';
import { ponds, pondShape } from '../../src/cities/madrid/art/ponds';
import type { ExtrasContext, CityExtra } from '../../src/cities/artTypes';
import { placeProps } from '../../src/world/propsLayout';
import { furnitureFixed, crowdGroups, figuresOf, POST_KINDS, CROWD_KINDS, FURNITURE_SIZES, furnitureWants } from '../../src/cities/madrid/furniture';
import { buildProps, propInstances } from '../../src/cities/madrid/art/props';
import { madridView } from '../../src/cities/madrid/art/view';
import { horizon, ringGeometry, ringCrest, ringTone, paintStrip, sierraMask, RING_QUADS, RING_FAR } from '../../src/cities/madrid/art/horizon';
import { fx, jetList, jetGeometry, jetRuns, glowList, JET_TRIS, LAMP_HEADS } from '../../src/cities/madrid/art/fx';

/** A plain atmosphere for the look-core tests (the districts' update only passes it through). */
const atmosphereFor = () => ({ lights: 0 } as unknown as Atmosphere);

// ---------- P1: ground, routes and events ----------

describe('P1 ground, routes and events', () => {
  it('paves the city: asphalt between the blocks, granite by the buildings, courtyards found', () => {
    const g = { r: 0, g: 0, b: 0, veg: 0, rock: 0, tone: 0 };
    const lum = (x: number, z: number, rd = 99) => {
      land.ground(x, z, madridHeight(x, z), 1, rd, 'madrid', g);
      return { l: 0.2126 * g.r + 0.7152 * g.g + 0.0722 * g.b, veg: g.veg };
    };
    const { buildings } = fabricLayout();
    // sample the ground in a ring round Ensanche buildings: 2 m off is pavement, 9 m off mostly asphalt
    let pave = 0, asph = 0, n = 0;
    for (const b of buildings.filter((q) => q.family === 'ensanche').slice(0, 200)) {
      const ext = Math.max(b.hw, b.hd);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const near = lum(b.x + dx * (ext + 2), b.z + dz * (ext + 2)), far = lum(b.x + dx * (ext + 9), b.z + dz * (ext + 9));
        if (biomeAt(b.x + dx * (ext + 9), b.z + dz * (ext + 9)) !== 'plaza') continue;
        n++; pave += near.l; asph += far.l;
        expect(near.veg).toBeLessThan(0.7);
      }
    }
    expect(n).toBeGreaterThan(100);
    expect(asph / n).toBeLessThan(0.8 * (pave / n));
    // the kerb is the lightest strip
    expect(lum(300, -500, 0.2).l).toBeGreaterThan(lum(300, -500, 4).l);
  });

  const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;
  // each route's build time: the best of three, so a busy machine doesn't fail it
  const timed = (id: string) => {
    let best = Infinity, t: Track | null = null;
    for (let k = 0; k < 3; k++) { const t0 = performance.now(); t = new Track(ROUTES[id]()); best = Math.min(best, performance.now() - t0); }
    return { t: t!, ms: best };
  };
  const { t: paseo, ms: paseoMs } = timed('madrid-paseo');
  const { t: anillo, ms: anilloMs } = timed('madrid-anillo');
  const tracks = [paseo, anillo];
  /** Race samples: start to finish on the sprint, the whole lap on the circuit. */
  const raceIdx = (t: Track) => {
    const out: number[] = [];
    if (t.closed) for (let i = 0; i < t.n; i++) out.push(i);
    else for (let i = t.startIndex; i <= t.finishIndex; i++) out.push(i);
    return out;
  };

  it('stands the land at CITY.md 4.2\'s heights (±0.15 m)', () => {
    const pts: [number, number, number][] = [
      [0, -1814, 59.57], [0, -1664, 58.24], [-600, -1470, 48.27], [-600, -1490, 57.27], [0, -990, 52.69], [0, -900, 37.79],
      [0, -810, 51.49], [0, -550, 41.83], [40, -550, 49.9], [-48, 30, 43.42], [-800, -10, 43.75], [-950, -220, 46.39],
      [-980, 450, 42.9], [-1000, 610, 41.16], [-1433, 600, 7.01], [-1470, 0, -3.5], [-2000, 0, 23.38], [-2600, -500, 78.7],
      [0, -3600, 240.82], [-800, -4200, 314.35], [0, -4800, 479.33], [3000, -800, 79.39], [0, 3000, 23.89],
      [-48, 0, 42.4], [520, -80, 43.74],
    ];
    for (const [x, z, y] of pts) expect(near(madridHeight(x, z), y, 0.15), `(${x}, ${z})`).toBe(true);
  });

  it('keeps water where it belongs: ponds in hollows, the canal the only land under 0', () => {
    for (const w of WATERS) {
      for (const e of w.ellipses!) {
        expect(madridHeight(e.x, e.z), `${w.id} centre`).toBeLessThan(w.level);
        expect(waterAt(e.x, e.z)).toBe(w.level);
      }
      // just outside the outline, all round: at or above the level, and dry
      for (let k = 0; k < 72; k++) {
        const a = (k / 72) * Math.PI * 2;
        for (const e of w.ellipses!) {
          const x = e.x + Math.cos(a) * (e.rx + 0.6), z = e.z + Math.sin(a) * (e.rz + 0.6);
          if (w.ellipses!.some((o) => Math.hypot((x - o.x) / o.rx, (z - o.z) / o.rz) < 1)) continue;
          expect(madridHeight(x, z), `${w.id} rim`).toBeGreaterThanOrEqual(w.level);
        }
      }
    }
    // land under 0 only between the canal walls, and the canal's bed at -3.5 under a water level of 0
    expect(madrid.land.seaLevel).toBe(0);
    for (let z = -4000; z <= 4000; z += 500) {
      expect(waterAt(-1470, z)).toBe(0);
      for (let x = -3000; x <= 3000; x += 25) {
        const h = madridHeight(x, z);
        if (h < 0) expect(x > CANAL.x0 - 1.5 && x < CANAL.x1 + 1.5, `(${x}, ${z}) ${h}`).toBe(true);
      }
    }
  });

  it('builds both routes fast, at CITY.md 5.5\'s numbers', () => {
    expect(paseoMs).toBeLessThan(300);
    expect(anilloMs).toBeLessThan(300);
    // the sprint: road 4,122 m, start s 36 and finish s 4,092 heading south, race 4,056 m
    expect(near(paseo.length, 4122, 2)).toBe(true);
    expect(near(paseo.sAt(paseo.startIndex), 36, 2)).toBe(true);
    expect(near(paseo.sAt(paseo.finishIndex), 4092, 2)).toBe(true);
    const S = paseo.startIndex, F = paseo.finishIndex;
    expect([paseo.x[S], paseo.y[S], paseo.z[S]].map((v, k) => near(v, [0, 59.6, -1814][k], 0.3))).toEqual([true, true, true]);
    expect([paseo.x[F], paseo.y[F], paseo.z[F]].map((v, k) => near(v, [-1433, 7.0, 813.1][k], 0.3))).toEqual([true, true, true]);
    expect(paseo.tz[S]).toBeGreaterThan(0.99);
    expect(paseo.tz[F]).toBeGreaterThan(0.99);
    // the circuit: 2,494 m a lap from (-280, 52.3, -1,000) heading north
    expect(near(anillo.length, 2494, 2)).toBe(true);
    const A = anillo.startIndex;
    expect([anillo.x[A], anillo.y[A], anillo.z[A]].map((v, k) => near(v, [-280, 52.3, -1000][k], 0.3))).toEqual([true, true, true]);
    expect(anillo.tz[A]).toBeLessThan(-0.99);
    // y ranges and the steepest grades: 9.5 % at s 3,408 on the Cuesta, 2.1 % on the circuit
    const range = (t: Track) => raceIdx(t).reduce(([a, b], i) => [Math.min(a, t.y[i]), Math.max(b, t.y[i])], [Infinity, -Infinity]);
    const [p0, p1] = range(paseo), [a0, a1] = range(anillo);
    expect(near(p0, 7.0, 0.3) && p1 > 59.3 && p1 < 60.2).toBe(true);
    expect(near(a0, 51.4, 0.3) && near(a1, 59.0, 0.3)).toBe(true);
    const steep = (t: Track) => raceIdx(t).reduce((b, i) => (Math.abs(t.grade[i]) > b.g ? { g: Math.abs(t.grade[i]), s: t.sAt(i) } : b), { g: 0, s: 0 });
    const ps = steep(paseo), as = steep(anillo);
    expect(near(ps.g, 0.095, 0.002) && near(ps.s, 3408, 6)).toBe(true);
    expect(near(as.g, 0.021, 0.002)).toBe(true);
    // minimum radius: 24.5 m on the sprint, 19.7 m on the circuit (±2 m), since the Ronda was re-drawn without its
    // 16 m corners (16 Dec 2026); the circuit's tightest is now elsewhere on the lap
    const minR = (t: Track) => raceIdx(t).reduce((m, i) => Math.min(m, 1 / Math.max(1e-9, Math.abs(t.curv[i]))), Infinity);
    expect(near(minR(paseo), 24.5, 2)).toBe(true);
    expect(near(minR(anillo), 19.7, 2)).toBe(true);
    // checkpoints
    const cps = (t: Track) => t.checkpoints.map((i) => Math.round(t.sAt(i)));
    expect(cps(paseo).every((s, k) => near(s, [396, 756, 1210, 1476, 1836, 2196, 2556, 2916, 3276, 3636, 4092][k], 2))).toBe(true);
    expect(cps(anillo).slice(0, 7).every((s, k) => near(s, [300, 600, 900, 1200, 1500, 1916, 2100][k], 2))).toBe(true);
  });

  it('has no grade over 10 % on either route (the underpass ramps under 9 %)', () => {
    for (const t of tracks) for (const i of raceIdx(t)) expect(Math.abs(t.grade[i]), `${t.def.id} s ${t.sAt(i)}`).toBeLessThanOrEqual(0.1);
    let under = 0;
    for (const i of raceIdx(paseo)) if (Math.abs(paseo.x[i]) < 1 && paseo.z[i] > -740 && paseo.z[i] < -360) under = Math.max(under, Math.abs(paseo.grade[i]));
    // CITY.md quotes 8.4 % (final.ts's coarse probe); the steepest 2 m sample is 8.9 %
    expect(under).toBeGreaterThan(0.08);
    expect(under).toBeLessThan(0.092);
  });

  it('flies La Caldera on CITY.md 6.1\'s line on both routes', () => {
    const want = [
      { kick: 840, launch: 858, land: 1196, apex: 12 },
      { kick: 1546, launch: 1564, land: 1902, apex: 12 },
    ];
    tracks.forEach((t, k) => {
      expect(t.gates.length).toBe(1);
      const g = t.gates[0], w = want[k];
      expect(near(t.sAt(g.kickFrom), w.kick, 2) && near(t.sAt(g.launch), w.launch, 2) && near(t.sAt(g.land), w.land, 2)).toBe(true);
      expect(g.side).toBe(1);
      expect(near(g.apex, w.apex, 0.02)).toBe(true);
      // 222.5 m on the sprint; 221.9 m on the circuit since the re-drawn Ronda moved its landing sample 0.45 m
      expect(near(Math.hypot(g.target[0] - g.start[0], g.target[2] - g.start[2]), [222.5, 221.9][k], 0.5)).toBe(true);
      // within ±0.5 m in plan and ±0.3 m in height of CALDERA_LINE for z -990..-810
      const line = { start: g.start, target: g.target, apex: g.apex };
      for (let z = -990; z <= -810; z += 5) {
        const a = lineAt(z), b = lineAt(z, line);
        expect(Math.abs(a.x - b.x), `${t.def.id} z ${z}`).toBeLessThanOrEqual(0.5);
        expect(Math.abs(a.y - b.y), `${t.def.id} z ${z}`).toBeLessThanOrEqual(0.3);
      }
    });
    expect(CALDERA_LINE.apex).toBe(12);
  });

  it('places ramps and rings by the contract, the first race\'s lip 150-600 m in, no checkpoint in a flight', () => {
    for (const t of tracks) {
      expect(validateRamps(t), t.def.id).toEqual([]);
      expect(validateRings(t), t.def.id).toEqual([]);
      const { ramps } = routePlacements(t.def);
      for (const r of ramps) {
        for (const c of t.checkpoints) {
          const s = t.sAt(c);
          expect(s >= r.s - 6 && s <= r.s + (r.flight ?? RAMP.flight) + 6, `${t.def.id} checkpoint ${s} in ramp ${r.s}`).toBe(false);
        }
      }
    }
    const first = routePlacements(paseo.def).ramps[0];
    const raceM = first.s - paseo.sAt(paseo.startIndex);
    expect(raceM).toBeGreaterThanOrEqual(150);
    expect(raceM).toBeLessThanOrEqual(600);
    expect(near(raceM, 234, 2)).toBe(true);
    // ramp lips and nominal landings (CITY.md 5.5)
    const pt = (t: Track, s: number) => { const i = Math.round(s / t.ds); return [t.x[i], t.y[i], t.z[i]]; };
    const close = (a: number[], b: number[]) => a.every((v, k) => near(v, b[k], 0.3));
    expect(close(pt(paseo, 270), [0, 57.9, -1580])).toBe(true);
    expect(close(pt(paseo, 350), [0, 58.3, -1500])).toBe(true);
    expect(close(pt(paseo, 2980), [-914, 43.8, -39.2])).toBe(true);
    expect(close(pt(paseo, 3070), [-986.9, 39.7, 13.6])).toBe(true);
    expect(close(pt(anillo, 1040), [0, 58.4, -1514.6])).toBe(true);
    // rings: A under the sky-bridge and over the cutting, B in the bowl (27 m over the pitch with minApex 12)
    const rings = (t: Track) => resolveRings(t).map((r) => [r!.x, r!.y, r!.z]);
    const [pa, pb] = rings(paseo), [aa, ab] = rings(anillo);
    expect(close(pa, [0, 66.8, -1528]) && close(pb, [1.7, 65.1, -898.8])).toBe(true);
    expect(close(aa, [0, 68.0, -1469.6]) && close(ab, [1.9, 65.1, -897.2])).toBe(true);
    // flight zones
    expect(rampFlightZones(paseo.def).map((z) => [z.from, z.to])).toEqual([[255, 375], [2965, 3085]]);
    expect(rampFlightZones(anillo.def).map((z) => [z.from, z.to])).toEqual([[1025, 1145]]);
  });

  it('keeps landmarks and overhead items clear of flights (the contract\'s 11.4)', () => {
    const props = checkProps();
    for (const p of props) expect(CHECK_KINDS.has(p.kind), p.kind).toBe(true);
    /** Plan gap from a prop's footprint to (x, z): the Gemelas' square shafts by their faces, the rest by their circles. */
    const gap = (p: (typeof props)[number], x: number, z: number) => {
      if (p.kind === 'gemelas') {
        const h = 18;
        return Math.hypot(Math.max(0, Math.abs(x - p.x) - h), Math.max(0, Math.abs(z - p.z) - h));
      }
      return Math.hypot(x - p.x, z - p.z) - (p.radius ?? CHECK_SIZES[p.kind].radius);
    };
    const CORRIDOR = 9.6;
    for (const t of tracks) {
      for (const zone of rampFlightZones(t.def)) {
        for (let s = zone.from; s <= zone.to; s += t.ds) {
          const i = t.idx(Math.round(s / t.ds));
          for (const p of props) {
            if (p.arch) {
              // over the road: the underside at road + 16 or higher, or the arch away from this stretch
              const along = Math.hypot(t.x[i] - p.x, t.z[i] - p.z);
              if (along < p.arch.half) expect((p.y ?? 0) + p.arch.clear, `${p.kind} over ${t.def.id} s ${s}`).toBeGreaterThanOrEqual(t.y[i] + 16);
            } else if ((p.height ?? CHECK_SIZES[p.kind].height) > 10) {
              expect(gap(p, t.x[i], t.z[i]) - CORRIDOR, `${p.kind} by ${t.def.id} s ${s}`).toBeGreaterThanOrEqual(20);
            }
          }
        }
      }
      // tall landmarks keep 20 m in plan from the gate's glide line
      for (const g of t.gates) {
        for (let k = 0; k <= 100; k++) {
          const f = k / 100, x = g.start[0] + (g.target[0] - g.start[0]) * f, z = g.start[2] + (g.target[2] - g.start[2]) * f;
          for (const p of props) {
            if (p.arch || p.underGlide || (p.height ?? CHECK_SIZES[p.kind].height) <= 10) continue;
            expect(gap(p, x, z), `${p.kind} by ${t.def.id}'s glide`).toBeGreaterThanOrEqual(20);
          }
        }
      }
    }
    // the sky-bridge: 42 m over the road
    expect(GEMELAS.bridge.under - GEMELAS.road).toBeCloseTo(42, 6);
  });

  it('registers the Copa del Ocaso and its five events exactly', () => {
    // registered (anywhere in the tour: the lead sets the order) as this city
    expect(CITY_BY_ID['madrid']).toBe(madrid);
    expect(madrid.firstEvent).toBe('madrid-hora-dorada');
    expect(madrid.routeOrder).toEqual(['madrid-paseo', 'madrid-anillo']);
    expect(EVENTS.map((e) => e.id)).toEqual(['madrid-hora-dorada', 'madrid-calima', 'madrid-tormenta', 'madrid-ultimo-sol', 'madrid-noche-caldera']);
    const rows: [string, string, number, number, number, number][] = [
      ['sprint', 'madrid-paseo', 1, 17.9, 18.7, -0.6], ['drift', 'madrid-anillo', 2, 16.6, 17.4, -0.6],
      ['sprint', 'madrid-paseo', 1, 17.6, 18.3, -0.6], ['sunset', 'madrid-paseo', 1, 18.45, 18.9, -0.6],
      ['circuit', 'madrid-anillo', 3, 20.8, 21.8, -1.8],
    ];
    EVENTS.forEach((e, k) => {
      const [type, route, laps, from, to, yaw] = rows[k];
      expect([e.type, e.route, e.laps, e.sweep.from, e.sweep.to, e.sweep.sunYaw]).toEqual([type, route, laps, from, to, yaw]);
      expect(e.classes).toEqual(['A', 'B', 'C', 'D']);
      expect(e.rivals.length, e.id).toBe(type === 'drift' || type === 'sunset' ? 0 : 5);
      for (const r of e.rivals) expect(RIVALS.some((x) => x.id === r), r).toBe(true);
      expect(cityOf(e.id).id).toBe('madrid');
    });
    expect(EVENTS[3].deadline).toBe(18.9);
    expect(EVENTS.map((e) => e.reward)).toEqual([3000, 3500, 4500, 6000, 12000]);
    expect(CHAMPIONSHIPS).toHaveLength(1);
    const cup = CHAMPIONSHIPS[0];
    expect([cup.id, cup.name, cup.bonus, cup.events]).toEqual(['madrid-cup', 'Copa del Ocaso', 15000, EVENTS.map((e) => e.id)]);
  });

  it('scopes every radio group to a known key and a Madrid id', () => {
    const plain = new Set(Object.keys(ALL_RADIO).filter((k) => !k.includes('_') || /^(passed|bump)_[a-z]+$/.test(k)));
    const scopes = ['madrid', ...Object.keys(ROUTES), ...EVENTS.map((e) => e.id)];
    for (const key of Object.keys(RADIO)) {
      expect(scopes.some((s) => key.endsWith(`_${s}`) && plain.has(key.slice(0, -s.length - 1))), key).toBe(true);
    }
    const ids = Object.values(RADIO).flat().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('reproduces ATMOSPHERE 5.1\'s full key table and stands the sun down the Cuesta at R2', () => {
    const keys = cityKeys(SKY.keys);
    expect(keys.map((k) => k.h)).toEqual(FULL_KEYS.map((k) => k.h));
    keys.forEach((k, i) => {
      for (const [f, v] of Object.entries(FULL_KEYS[i])) {
        const got = (k as unknown as Record<string, number | string>)[f];
        if (typeof v === 'number') expect(Math.abs((got as number) - v), `h ${k.h} ${f}`).toBeLessThan(1e-6);
        else expect(got, `h ${k.h} ${f}`).toBe(v);
      }
    });
    expect(SKY.fogScale).toBe(1);
    const d = sunDirection(18.47, -0.6);
    expect(Math.abs((Math.asin(d.y) * 180) / Math.PI - 8.3)).toBeLessThanOrEqual(0.2);
    expect(Math.abs((((Math.atan2(d.x, -d.z) * 180) / Math.PI + 360) % 360) - 227)).toBeLessThanOrEqual(1);
  });
});

/** ATMOSPHERE 5.1's keys with every field (the tints in sky.ts are these minus the shared fields). */
const FULL_KEYS = [
  { h: 0,    zenith: '#050816', horizon: '#2e2542', away: '#251f3a', ground: '#0c0b14', sun: '#9aacff', sunI: 0.2,  env: 0.38, fog: '#1b1830', fogSun: '#231d38', fogD: 0.0008,  exp: 1.22, cloudLit: '#4e3e56', cloudShade: '#120f20', stars: 0.75, lights: 1,    bloom: 1.12, tint: '#d0caf2', sat: 1.08, con: 1.06, lift: 0.012, glow: 0.25 },
  { h: 4.6,  zenith: '#070b22', horizon: '#33294a', away: '#1e1d3e', ground: '#0e0d18', sun: '#9aacff', sunI: 0.22, env: 0.42, fog: '#1f1d3c', fogSun: '#2c2648', fogD: 0.0008,  exp: 1.2,  cloudLit: '#544466', cloudShade: '#131226', stars: 0.7,  lights: 1,    bloom: 1.08, tint: '#d0cef6', sat: 1.06, con: 1.06, lift: 0.012, glow: 0.25 },
  { h: 5.6,  zenith: '#2a3270', horizon: '#e89a8a', away: '#6a6492', ground: '#2e2430', sun: '#ffa27e', sunI: 0.9,  env: 0.55, fog: '#6c6690', fogSun: '#d6a0a0', fogD: 0.00085, exp: 1.15, cloudLit: '#ffbaa2', cloudShade: '#4e3f72', stars: 0.2,  lights: 0.7,  bloom: 0.95, tint: '#ffe2e2', sat: 1.12, con: 1.06, lift: 0.012, glow: 1.0 },
  { h: 6.4,  zenith: '#4766b0', horizon: '#ffc48c', away: '#b0b4d6', ground: '#3e3228', sun: '#ffbe86', sunI: 2.5,  env: 0.75, fog: '#b6b4cc', fogSun: '#f6c09a', fogD: 0.0006,  exp: 1.05, cloudLit: '#ffe2c0', cloudShade: '#7e6e9a', stars: 0,    lights: 0.25, bloom: 0.8,  tint: '#fff0e4', sat: 1.12, con: 1.07, lift: 0.006, glow: 1.0 },
  { h: 8.5,  zenith: '#2f6fd0', horizon: '#dfe6ee', away: '#b4cdea', ground: '#403a32', sun: '#fff0d6', sunI: 3.7,  env: 0.85, fog: '#b6c8e0', fogSun: '#ece2d4', fogD: 0.0004,  exp: 1.0,  cloudLit: '#ffffff', cloudShade: '#98a6c0', stars: 0,    lights: 0,    bloom: 0.6,  tint: '#fffaf2', sat: 1.07, con: 1.09, lift: 0,     glow: 0.5 },
  { h: 12.5, zenith: '#1f5fca', horizon: '#cfe0f2', away: '#a9c8ea', ground: '#433d34', sun: '#fff6e6', sunI: 4.1,  env: 0.9,  fog: '#b0c8e4', fogSun: '#d8e4f0', fogD: 0.00038, exp: 1.0,  cloudLit: '#ffffff', cloudShade: '#a0b0c8', stars: 0,    lights: 0,    bloom: 0.55, tint: '#fffaf4', sat: 1.07, con: 1.09, lift: 0,     glow: 0.4 },
  { h: 16.2, zenith: '#2a62c0', horizon: '#f0d8b8', away: '#aac4e4', ground: '#433a2e', sun: '#ffe2b2', sunI: 3.8,  env: 0.85, fog: '#b0c2dc', fogSun: '#ecd2b2', fogD: 0.00042, exp: 1.0,  cloudLit: '#fff0d6', cloudShade: '#a296ae', stars: 0,    lights: 0,    bloom: 0.65, tint: '#fff6ea', sat: 1.14, con: 1.09, lift: 0,     glow: 0.7 },
  { h: 17.9, zenith: '#2c5aac', horizon: '#ffae5c', away: '#a6b4d2', ground: '#34291f', sun: '#ffbe70', sunI: 3.5,  env: 0.8,  fog: '#a6b0c8', fogSun: '#f6aa70', fogD: 0.0005,  exp: 1.0,  cloudLit: '#ffcc96', cloudShade: '#7c76a0', stars: 0,    lights: 0.1,  bloom: 0.9,  tint: '#fff0dc', sat: 1.18, con: 1.09, lift: 0,     glow: 1.35 },
  { h: 18.9, zenith: '#283a7e', horizon: '#ff7444', away: '#cc96b8', ground: '#3a2726', sun: '#ff8648', sunI: 2.2,  env: 0.65, fog: '#a87a96', fogSun: '#ff8656', fogD: 0.00065, exp: 1.08, cloudLit: '#ff9466', cloudShade: '#5c3a66', stars: 0.04, lights: 0.45, bloom: 1.1,  tint: '#ffe4d4', sat: 1.18, con: 1.08, lift: 0.008, glow: 1.55 },
  { h: 19.6, zenith: '#1b2256', horizon: '#e0567a', away: '#544478', ground: '#2a1f30', sun: '#ff5a52', sunI: 0.6,  env: 0.5,  fog: '#46396a', fogSun: '#b84c6c', fogD: 0.00075, exp: 1.18, cloudLit: '#d66094', cloudShade: '#30224a', stars: 0.3,  lights: 0.85, bloom: 1.15, tint: '#f2d0e8', sat: 1.15, con: 1.07, lift: 0.01,  glow: 1.0 },
  { h: 20.6, zenith: '#080b20', horizon: '#30264a', away: '#1e1c3c', ground: '#0e0c18', sun: '#9aacff', sunI: 0.2,  env: 0.4,  fog: '#1d1a36', fogSun: '#28204a', fogD: 0.0008,  exp: 1.22, cloudLit: '#544262', cloudShade: '#140f24', stars: 0.7,  lights: 1,    bloom: 1.12, tint: '#d0caf2', sat: 1.08, con: 1.06, lift: 0.012, glow: 0.25 },
  { h: 24,   zenith: '#050816', horizon: '#2e2542', away: '#251f3a', ground: '#0c0b14', sun: '#9aacff', sunI: 0.2,  env: 0.38, fog: '#1b1830', fogSun: '#231d38', fogD: 0.0008,  exp: 1.22, cloudLit: '#4e3e56', cloudShade: '#120f20', stars: 0.75, lights: 1,    bloom: 1.12, tint: '#d0caf2', sat: 1.08, con: 1.06, lift: 0.012, glow: 0.25 },
];

// ---------- P2: look core and La Caldera ----------

describe('P2 look core and La Caldera', () => {
  // Madrid's look core (P2): atlases never letter anything, the Kit's triangle counts, and the
  // districts' LOD switching with hysteresis.
  describe('look core', () => {
    /** A fake 2D context: every method is a no-op that returns another fake; calls are counted by name. */
    function fakeContext(size: number) {
      const calls = new Map<string, number>();
      const make = (): unknown => new Proxy(function () { /* callable */ }, {
        get(_t, key) {
          if (key === 'canvas') return { width: size, height: size };
          if (typeof key === 'symbol') return undefined;
          return (..._args: unknown[]) => { calls.set(key, (calls.get(key) ?? 0) + 1); return make(); };
        },
        set() { return true; },
      });
      return { ctx: make() as CanvasRenderingContext2D, calls };
    }

    it('paints the atlases without any lettering', () => {
      for (const [paint, size] of [[paintAtlasA, 1024], [paintAtlasA, 2048], [paintAtlasC, 1024], [paintAtlasD, 1024]] as const) {
        const { ctx, calls } = fakeContext(size);
        paint(ctx, size);
        expect(calls.get('fillText') ?? 0).toBe(0);
        expect(calls.get('strokeText') ?? 0).toBe(0);
        expect(calls.get('fillRect') ?? 0).toBeGreaterThan(50);
        expect(calls.get('drawImage') ?? 0).toBeGreaterThan(0); // the wrapped gutters
      }
    });

    it('keeps every atlas cell inside its atlas with gutters', () => {
      const cells: ['A' | 'C' | 'D', number][] = [
        ...Object.values(CELL_A).map((c) => ['A', c] as ['A', number]),
        ...Object.values(CELL_C).map((c) => ['C', c] as ['C', number]),
        ...Object.values(CELL_D).map((c) => ['D', c] as ['D', number]),
      ];
      expect(Object.keys(CELL_A)).toHaveLength(64);
      expect(RECTS_C.length).toBe(Object.keys(CELL_C).length);
      expect(RECTS_D.length).toBe(Object.keys(CELL_D).length);
      for (const [a, c] of cells) {
        const [u, v, du, dv] = cellRect(a, c);
        expect(u).toBeGreaterThan(0);
        expect(v).toBeGreaterThan(0);
        expect(u + du).toBeLessThan(1);
        expect(v + dv).toBeLessThan(1);
      }
      // grid cells don't overlap in C and D
      for (const rects of [RECTS_C, RECTS_D]) {
        const used = new Set<number>();
        for (const [c, r, w, h] of rects) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
          const k = (r + j) * 8 + c + i;
          expect(used.has(k)).toBe(false);
          used.add(k);
        }
      }
    });

    it('has the 16 material classes and the shared uniforms', () => {
      expect(Object.keys(MAT)).toHaveLength(16);
      expect(MAT_TABLE).toHaveLength(16);
      expect(MAT_TABLE[MAT.COPPER].slice(0, 2)).toEqual([0.38, 0.85]);
      expect(MAT_TABLE[MAT.GILT].slice(0, 2)).toEqual([0.25, 1]);
      expect(MAT_TABLE[MAT.GLASS_BRONZE].slice(0, 2)).toEqual([0.08, 0.9]);
      expect(MADRID_U.uLights).toBe(worldUniforms.uLights);
      for (const k of ['uWavePhi', 'uChase', 'uGateLive', 'uLeaderZ'] as const) expect(MADRID_U[k].value).toBe(0);
      expect(M_CROWD.alphaTest).toBe(0.5);
      expect(M_GLOW.visible).toBe(false); // until atlas C is painted after the first frame
      expect(M_CITY).not.toBe(M_CITY_I);
    });

    it('counts the Kit triangles of every shape', () => {
      const p = { cls: MAT.STONE, cell: CELL_A.GRANITE_ASHLAR };
      const steps: [(k: ReturnType<typeof createKit>) => void, number][] = [
        [(k) => k.box(2, 3, 4, p), 12],
        [(k) => k.box(2, 3, 4, p, [10, 0, 5, 0.5]), 12],
        [(k) => k.cylinder(1, 1, 4, 8, p), 32],
        [(k) => k.cylinder(1, 1, 4, 8, p, undefined, true), 16],
        [(k) => k.lathe([[1, 0], [2, 1], [0.5, 3]], 12, p), 48],
        [(k) => k.torus(5, 0.5, 6, 10, p), 120],
        [(k) => k.prism([[0, 0], [4, 0], [4, 4], [0, 4]], 0, 10, p), 12],
        [(k) => k.prism([[0, 0], [0, 4], [4, 4], [4, 0]], 0, 10, p), 12],
        [(k) => k.fan([new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(1, 1, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 1, 0)], p), 3],
        [(k) => k.grid([0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => new THREE.Vector3(j, i, 0))), p), 12],
        [(k) => k.tube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(5, 2, 0), new THREE.Vector3(10, 0, 0)], 0.3, 8, 6, p), 96],
        [(k) => k.quad(3, 2, { cls: CROWD.FIGURES, cell: CELL_D.STRIP_SEATED_A, mat: 'crowd' }), 2],
        [(k) => k.add('glow', new THREE.PlaneGeometry(1, 1), GLOW.LED_DAY, CELL_C.LED_RIBBON), 2],
      ];
      for (const [f, n] of steps) {
        const k = createKit();
        f(k);
        expect(k.tris()).toBe(n);
      }
      const k = createKit();
      k.box(2, 3, 4, p);
      k.quad(3, 2, { cls: CROWD.FIGURES, cell: CELL_D.STRIP_SEATED_A, mat: 'crowd' });
      k.add('glow', new THREE.PlaneGeometry(1, 1), GLOW.NIGHT, CELL_C.GLOBE);
      expect([k.tris('city'), k.tris('glow'), k.tris('crowd'), k.tris()]).toEqual([12, 2, 2, 16]);
    });

    it('writes the per-vertex attributes the materials read', () => {
      const k = createKit();
      k.box(10, 20, 10, { cls: MAT.STUCCO, cell: CELL_A.STOREY_OCHRE_BALCONY, tint: '#ffffff', seed: 7 }, [100, 50, -900]);
      const g = k.geometry('city')!;
      expect(k.geometry('glow')).toBeNull();
      for (const a of ['position', 'normal', 'uv', 'color', 'aCell', 'aTile', 'aMat', 'aSeed', 'aVar']) expect(g.getAttribute(a)).toBeTruthy();
      expect(g.getAttribute('position').count).toBe(36);
      const uv = g.getAttribute('uv'), pos = g.getAttribute('position'), nor = g.getAttribute('normal');
      // on the walls uv.y is the height above the piece's base (50)
      let walls = 0;
      for (let i = 0; i < pos.count; i++) {
        if (Math.abs(nor.getY(i)) > 0.7) continue;
        walls++;
        expect(uv.getY(i)).toBeCloseTo(pos.getY(i) - 50, 4);
      }
      expect(walls).toBe(24);
      const [u0, v0] = cellRect('A', CELL_A.STOREY_OCHRE_BALCONY);
      expect(g.getAttribute('aCell').getX(0)).toBeCloseTo(u0, 3);
      expect(g.getAttribute('aCell').getY(0)).toBeCloseTo(v0, 3);
      expect(g.getAttribute('aMat').getX(0)).toBe(MAT.STUCCO);
      expect(g.getAttribute('aSeed').getX(5)).toBe(7);
      expect(g.boundingBox!.min.y).toBeCloseTo(50);
      expect(g.boundingBox!.max.y).toBeCloseTo(70);
    });

    it('starts tiles at each face edge, so a card shows its cell once', () => {
      for (const yaw of [0, Math.PI, 1.1]) {
        const k = createKit();
        k.quad(2, 1.6, { mat: 'crowd', cls: CROWD.STATIC, cell: CELL_D.TIFO }, [37.3, 4, -911.7, yaw]);
        const g = k.geometry('crowd')!, uv = g.getAttribute('uv'), t = g.getAttribute('aTile');
        const us = Array.from({ length: uv.count }, (_, i) => uv.getX(i)), vs = Array.from({ length: uv.count }, (_, i) => uv.getY(i));
        expect(Math.min(...us)).toBeCloseTo(0, 5);
        expect(Math.max(...us)).toBeCloseTo(2, 5);
        expect(Math.min(...vs)).toBeCloseTo(0, 5);
        expect(Math.max(...vs)).toBeCloseTo(1.6, 5);
        expect([t.getX(0), t.getY(0)]).toEqual([2, expect.closeTo(1.6, 5)]);
      }
    });

    it('picks LODs by distance with 10 % hysteresis', () => {
      expect(lodEdges(650)).toEqual([390, 1300]);
      // Medium, Tier 1 (LOD0 and LOD2 built): LOD0 out to half way to the LOD1 edge (845 m)
      expect(pickLod(800, 0, 650, false)).toBe(0);
      expect(pickLod(900, 0, 650, false)).toBe(0); // inside 845 x 1.1
      expect(pickLod(940, 0, 650, false)).toBe(2);
      expect(pickLod(900, 2, 650, false)).toBe(2);
      expect(pickLod(840, 2, 650, false)).toBe(0);
      // Low: LOD2 beyond the LOD0 edge (228 m)
      expect(pickLod(240, 0, 380, true)).toBe(0);
      expect(pickLod(260, 0, 380, true)).toBe(2);
      expect(pickLod(240, 2, 380, true)).toBe(2);
      expect(pickLod(220, 2, 380, true)).toBe(0);
      // all three LODs (Tier 2)
      const all = [0, 1, 2] as const;
      expect(pickLod(420, 0, 650, false, all)).toBe(0);
      expect(pickLod(440, 0, 650, false, all)).toBe(1);
      expect(pickLod(380, 1, 650, false, all)).toBe(0);
      expect(pickLod(1400, 1, 650, false, all)).toBe(1);
      expect(pickLod(1500, 1, 650, false, all)).toBe(2);
      expect(pickLod(3000, 0, 650, false, all)).toBe(2);
      expect(pickLod(10, 2, 650, false, all)).toBe(0);
    });

    it('switches a district by its bounding box and casts from the proxy', () => {
      const built: number[] = [];
      const def: DistrictDef = {
        id: 'D5',
        build(lod, kit) {
          built.push(lod);
          // a long district: 600 m along x
          kit.box(600, lod ? 10 : 20, 20, { cls: MAT.STONE, cell: CELL_A.LIMESTONE }, [0, 0, 0]);
          if (lod === 0) kit.add('glow', new THREE.PlaneGeometry(2, 2), GLOW.NIGHT, CELL_C.GLOBE);
        },
      };
      const x = districtsExtra([def], { shadows: true, preset: PRESETS.medium, renderer: null });
      expect(built.sort()).toEqual([0, 2]);
      const groups = x.object.children.filter((c) => c instanceof THREE.Group);
      const shadow = x.object.children.find((c) => c.name.endsWith('shadow')) as THREE.Mesh;
      expect(groups).toHaveLength(2);
      expect(shadow.layers.mask).toBe(1 << SCENERY_SHADOW_LAYER);
      expect(shadow.castShadow).toBe(true);
      const cam = new THREE.PerspectiveCamera();
      const at = (px: number, pz: number) => { cam.position.set(px, 5, pz); cam.updateMatrixWorld(); x.update!(0, atmosphereFor(), cam); };
      const shown = () => groups.findIndex((g) => g.visible);
      at(1100, 0); // 800 m from the box's end, though 1100 from its centre
      expect(shown()).toBe(0);
      expect(groups[0].children.map((m) => (m as THREE.Mesh).receiveShadow)).toEqual([true, false]);
      at(300 + 900, 0);
      expect(shown()).toBe(0); // hysteresis (845 x 1.1)
      at(300 + 940, 0);
      expect(shown()).toBe(1); // LOD2's group
      at(300 + 880, 0);
      expect(shown()).toBe(1);
      at(300 + 830, 0);
      expect(shown()).toBe(0);
      x.setShadows!(false);
      expect(shadow.visible).toBe(false);
      x.dispose();
    });
  });

  // La Caldera (D2): CITY.md 6.4's six clearance rules at both built LODs against both routes' real
  // gate lines (from Track) at their apex (the gate's minApex 12) and at CALDERA_LINE's, the triangle budget of 6.3, the draws, and the
  // camera-driven staging of 6.6.
  describe('P2 La Caldera', () => {
    const tracks = [new Track(ROUTES['madrid-paseo']()), new Track(ROUTES['madrid-anillo']())];
    const realLines: GateLine[] = tracks.map((t) => ({ start: t.gates[0].start, target: t.gates[0].target, apex: t.gates[0].apex }));
    /** each route's real line at its own apex and at CALDERA_LINE's (both 12 now that the gate has minApex 12) */
    const LINES: { name: string; l: GateLine }[] = [];
    realLines.forEach((l, i) => {
      for (const apex of new Set([l.apex, CALDERA_LINE.apex, 12])) LINES.push({ name: `${tracks[i].def.id} apex ${apex.toFixed(2)}`, l: { ...l, apex } });
    });

    interface Built { pos: Float32Array[]; tris: Record<string, number> }
    const built = new Map<Lod, Built>();
    function lod(l: Lod): Built {
      if (!built.has(l)) {
        const kit = createKit();
        buildCaldera(l, kit);
        const pos: Float32Array[] = [];
        const tris: Record<string, number> = {};
        for (const m of ['city', 'glow', 'crowd'] as const) {
          const g = kit.geometry(m);
          tris[m] = g ? g.getAttribute('position').count / 3 : 0;
          if (g) pos.push(g.getAttribute('position').array as Float32Array);
        }
        built.set(l, { pos, tris });
      }
      return built.get(l)!;
    }
    function eachVertex(b: Built, fn: (x: number, y: number, z: number) => void) {
      for (const a of b.pos) for (let i = 0; i < a.length; i += 3) fn(a[i], a[i + 1], a[i + 2]);
    }
    const ellE = (x: number, z: number) => Math.hypot((x - CX) / AX, (z - CZ) / AZ);
    const onTerrain = (x: number, y: number, z: number) => Math.abs(y - madridHeight(x, z)) <= 0.3;
    const fmt = (x: number, y: number, z: number) => `(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`;

    it('builds both routes\' gate lines within 0.5 m of the design line through the stadium', () => {
      for (const l of realLines) for (let z = -976; z <= -824; z += 8) {
        const g = lineNear(0, z, l), d = lineNear(0, z, CALDERA_LINE);
        expect(Math.abs(g.y - d.y)).toBeLessThan(0.5);
      }
    });

    for (const L of [0, 2] as Lod[]) {
      it(`LOD${L}: rule 1 and 2, the slot and the lintels (nothing in the 12.6 m band but under the slot, on the ground or over the lintel)`, () => {
        const bad: string[] = [];
        let lintel = Infinity, slot = Infinity;
        for (const { name, l } of LINES) eachVertex(lod(L), (x, y, z) => {
          const g = lineNear(x, z, l);
          if (g.lat >= 12.6 || g.t <= 0 || g.t >= 1) return;
          if (ellE(x, z) > 1.001) {
            if (y > madridHeight(x, z) + 0.3) bad.push(`${name}: outside the façade ${fmt(x, y, z)}`);
            return;
          }
          if (onTerrain(x, y, z)) return;
          if (y <= g.y) { slot = Math.min(slot, g.y - y); if (y > g.y - 10) bad.push(`${name}: ${(g.y - y).toFixed(2)} m under the line at ${fmt(x, y, z)}`); }
          else { lintel = Math.min(lintel, y - g.y); if (y < g.y + 5.6) bad.push(`${name}: ${(y - g.y).toFixed(2)} m over the line at ${fmt(x, y, z)}`); }
        });
        expect(bad.slice(0, 8)).toEqual([]);
        expect(slot).toBeGreaterThanOrEqual(10);
        expect(lintel).toBeGreaterThanOrEqual(5.6);
        // rule 2 on the frame itself: the lintel's underside across each soffit's depth
        for (const p of [CALDERA.north, CALDERA.south]) for (const { l } of LINES) {
          for (let dx = -(p.half - 3); dx <= p.half - 3; dx += 1) for (let dz = 0; dz <= p.soffit; dz += 0.4) {
            const x = p.x + dx, z = p.z + (p === CALDERA.north ? dz : -dz);
            const g = lineNear(x, z, l);
            if (g.lat > 12.6) continue;
            expect(plazaAt(x, z) + portalTop(x, z) - g.y).toBeGreaterThanOrEqual(5.6);
          }
        }
      });

      it(`LOD${L}: rule 3, the piers 20.3 m from the lines and nothing tall within 28.6 m but the end walls`, () => {
        const bad: string[] = [];
        let pier = Infinity;
        for (const { name, l } of LINES) eachVertex(lod(L), (x, y, z) => {
          const g = lineNear(x, z, l);
          if (g.t <= 0 || g.t >= 1 || g.lat >= 28.6) return;
          const wall = ellE(x, z) >= 1 - 7 / AZ; // the end walls: fins, plinth, glass, rim, soffits
          if (wall) {
            // floor-level parts (the tiers' tops, the concourse) are rule 1's; piers rise above the plaza
            if (onTerrain(x, y, z) || y >= g.y + 5.6 || y <= g.y - 10 || y < plazaAt(x, z) + 1) return;
            const p = z < CZ ? CALDERA.north : CALDERA.south;
            if (y >= plazaAt(x, z) + p.clear - 3 - 0.01) {
              // the arch over the opening (its rounded corners included): on or above the opening's edge
              if (y < plazaAt(x, z) + portalTop(x, z) - 0.05) bad.push(`${name}: ${fmt(x, y, z)} hangs into the opening`);
              return;
            }
            pier = Math.min(pier, g.lat);
            if (g.lat < 20.3) bad.push(`${name}: pier ${g.lat.toFixed(2)} m from the line at ${fmt(x, y, z)}`);
          } else if (y > plazaAt(x, z) + 10) bad.push(`${name}: ${fmt(x, y, z)} is over plaza + 10 m ${g.lat.toFixed(1)} m from the line`);
        });
        expect(bad.slice(0, 8)).toEqual([]);
        expect(pier).toBeGreaterThanOrEqual(20.3);
      });

      it(`LOD${L}: rule 4, the flyer's envelope inside each portal with 3 m at the sides and top and 2 m over the plaza`, () => {
        for (const p of [CALDERA.north, CALDERA.south]) for (const { name, l } of LINES) {
          const g0 = lineNear(p.x, p.z, l);
          const lx = l.start[0] + (l.target[0] - l.start[0]) * g0.t;
          // sides
          expect(lx - 11.1 - (p.x - p.half), name).toBeGreaterThanOrEqual(3);
          expect(p.x + p.half - (lx + 11.1), name).toBeGreaterThanOrEqual(3);
          for (let dz = 0; dz <= p.soffit; dz += 0.6) {
            const z = p.z + (p === CALDERA.north ? dz : -dz);
            const g = lineNear(lx, z, l);
            const ground = madridHeight(lx, z);
            const dive = g.t >= 0.35 ? Math.max(g.y - diveDepth(g.t), ground + 3) : g.y;
            const bottom = Math.min(g.y - 1, dive), top = g.y + 1.5;
            for (let dx = -11.1; dx <= 11.1; dx += 1.1) {
              const plaza = plazaAt(lx + dx, z);
              expect(plaza + portalTop(lx + dx, z) - top, `${name} lintel`).toBeGreaterThanOrEqual(3);
              // the floor in the façade's plane (inside it the ground falls away into the bowl)
              if (dz === 0) expect(bottom - plaza, `${name} floor`).toBeGreaterThanOrEqual(2);
            }
          }
          // and no vertex of the stadium inside the opening's envelope box
          eachVertex(lod(L), (x, y, z) => {
            if (Math.abs(z - p.z) > p.soffit + 0.5) return;
            const g = lineNear(x, z, l);
            if (g.lat > 14.1 || onTerrain(x, y, z)) return;
            if (y > g.y - 4 && y < g.y + 4.5) expect.fail(`${name}: ${fmt(x, y, z)} in the portal's envelope`);
          });
        }
      });

      it(`LOD${L}: rule 5, the upper structure 7.2 m from both routes' corridor edges`, () => {
        let worst = Infinity, at = '';
        for (const t of tracks) {
          let hint = -1;
          eachVertex(lod(L), (x, y, z) => {
            if (y <= madridHeight(x, z) + 1) return;
            hint = hint < 0 ? t.nearestGlobal(x, z) : t.nearestLocal(x, z, hint, 60);
            const i = t.nearestLocal(x, z, hint, 60);
            const pr = t.project(x, z, i);
            const gap = Math.abs(pr.lat) - (t.halfW[pr.a] + t.shoulder);
            if (gap < worst) { worst = gap; at = `${t.def.id} ${fmt(x, y, z)}`; }
          });
        }
        expect(worst, at).toBeGreaterThanOrEqual(7.2);
      });

      it(`LOD${L}: rule 6, a car diving to the limit between the portals keeps 4 m over everything under it`, () => {
        let worst = Infinity, at = '';
        for (const { name, l } of LINES) eachVertex(lod(L), (x, y, z) => {
          if (z < CALDERA.north.z || z > CALDERA.south.z) return;
          const g = lineNear(x, z, l);
          if (g.lat > 11.1 || g.t <= 0 || g.t >= 1) return;
          const car = g.t >= 0.35 ? Math.max(g.y - diveDepth(g.t), madridHeight(x, z) + 3) : g.y - 1;
          if (y > car) return;
          if (car - y < worst) { worst = car - y; at = `${name} ${fmt(x, y, z)}`; }
        });
        expect(worst, at).toBeGreaterThanOrEqual(4);
      });
    }

    it('keeps the triangle budget of CITY.md 6.3 (within 10 %)', () => {
      const t0 = lod(0).tris, t2 = lod(2).tris;
      const within = (v: number, want: number) => v >= want * 0.9 && v <= want * 1.1;
      expect(within(t0.city + t0.glow, 21500), `LOD0 ${t0.city + t0.glow}`).toBe(true);
      expect(within(t0.crowd, 6000), `LOD0 crowd ${t0.crowd}`).toBe(true);
      expect(within(t2.city + t2.glow, 3400), `LOD2 ${t2.city + t2.glow}`).toBe(true);
      expect(t2.crowd).toBe(0);
    });

    it('draws in 3 main calls and casts from 1 shadow proxy', () => {
      const def = caldera();
      expect(buildDistrictLod(def, 0).group.children).toHaveLength(3);
      expect(buildDistrictLod(def, 2).group.children.length).toBeLessThanOrEqual(3);
      const x = districtsExtra([def], { shadows: true, preset: PRESETS.medium, renderer: null });
      const meshes: THREE.Mesh[] = [];
      x.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
      const shadows = meshes.filter((m) => m.castShadow);
      expect(shadows).toHaveLength(1);
      const cam = new THREE.PerspectiveCamera();
      cam.position.set(0, 60, -900); cam.updateMatrixWorld();
      x.update!(1, atmosphereFor(), cam);
      const shown = meshes.filter((m) => !m.castShadow && m.parent!.visible);
      expect(shown).toHaveLength(3);
      expect(x.bands!.length).toBeGreaterThan(4);
      x.dispose();
    });

    it('stages the wave, the LED wake and the floods from the camera (no E15)', () => {
      const s = stagingState();
      const clear = { cloudCover: 0.2 }, storm = { cloudCover: 0.9 };
      // idle: the wave goes round once in 12 s; the LED sleeps
      stage(s, 0, clear, 0, 60, -1600);
      for (let k = 1; k <= 20; k++) stage(s, k * 0.1, clear, 0, 60, -1600);
      expect(Math.abs(Math.atan2(Math.sin(s.phi - 0.52 * 2), Math.cos(s.phi - 0.52 * 2)))).toBeLessThan(0.2);
      expect(s.wake).toBe(0);
      // racing south towards the north portal: the LED wakes within a second
      let z = -1200;
      for (let k = 1; k <= 12; k++) { z += 4; stage(s, 2 + k * 0.1, clear, 0, 56, z); }
      expect(s.wake).toBeGreaterThan(0.9);
      // flying the bowl: the wave rises beside the camera (east of the centre: angle pi / 2)
      for (let k = 1; k <= 20; k++) stage(s, 4 + k * 0.1, clear, 30, 60, -900);
      expect(Math.abs(s.phi - Math.PI / 2)).toBeLessThan(0.05);
      // gone: the LED fades over 5 s; a storm sky lights the floods
      for (let k = 1; k <= 60; k++) stage(s, 6 + k * 0.1, storm, 0, 60, -1600);
      expect(s.wake).toBe(0);
      expect(s.flood).toBeGreaterThan(0.9);
      // the district's update writes the shared uniforms
      const def = caldera(), cam = new THREE.PerspectiveCamera();
      cam.position.set(30, 60, -900); cam.updateMatrixWorld();
      def.update!(1, atmosphereFor(), cam);
      expect(MADRID_U.uWavePhi.value).toBeCloseTo(Math.atan2(30, 0), 3);
    });
  });
});

// ---------- P3: landmarks ----------

describe('P3 landmarks', () => {
  // Madrid's D1 Torres (P3): the four towers, Las Gemelas and the sky-bridge, the plazas and the x 0
  // rail bridge. Heights per CITY.md 7, triangles within 15 % of its row, and the clearance rule of
  // CITY.md 15 (P3) against both routes.
  describe('P3 D1 Torres', () => {
    const [D1] = towers();
    const LODS: Lod[] = [0, 2];
    const built = new Map(LODS.map((l) => [l, buildDistrictLod(D1, l)]));

    /** every vertex of one LOD (all materials) as [x, y, z] */
    function verts(lod: Lod) {
      const out: [number, number, number][] = [];
      for (const g of Object.values(built.get(lod)!.geos)) {
        const p = g.getAttribute('position');
        for (let i = 0; i < p.count; i++) out.push([p.getX(i), p.getY(i), p.getZ(i)]);
      }
      return out;
    }

    /** plan distance from (x, z) to the segment a-b */
    function segGap(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
      const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
      const f = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
      return Math.hypot(x - ax - dx * f, z - az - dz * f);
    }

    /** A route's road as segments in a plan grid: the gap to the corridor edge near a point, and the deck's y there. */
    function roadIndex(t: Track) {
      const cell = 20, grid = new Map<string, number[]>();
      const last = t.closed ? t.n : t.n - 1;
      const inZone = new Uint8Array(t.n);
      for (const z of rampFlightZones(t.def)) for (let s = z.from; s <= z.to; s += t.ds) inZone[t.idx(Math.round(s / t.ds))] = 1;
      for (let i = 0; i < last; i++) {
        const j = (i + 1) % t.n;
        const x0 = Math.min(t.x[i], t.x[j]), x1 = Math.max(t.x[i], t.x[j]), z0 = Math.min(t.z[i], t.z[j]), z1 = Math.max(t.z[i], t.z[j]);
        for (let cx = Math.floor(x0 / cell); cx <= Math.floor(x1 / cell); cx++) for (let cz = Math.floor(z0 / cell); cz <= Math.floor(z1 / cell); cz++) {
          const k = `${cx},${cz}`;
          (grid.get(k) ?? grid.set(k, []).get(k)!).push(i);
        }
      }
      /** nearest segment within `reach` m: gap to the corridor edge, the deck's y, and whether it is in a flight zone */
      return (x: number, z: number, reach = 60) => {
        let best = { edge: Infinity, deckY: -Infinity, zoneEdge: Infinity };
        let bestD = Infinity;
        const r = Math.ceil(reach / cell), gx = Math.floor(x / cell), gz = Math.floor(z / cell);
        for (let cx = gx - r; cx <= gx + r; cx++) for (let cz = gz - r; cz <= gz + r; cz++) {
          for (const i of grid.get(`${cx},${cz}`) ?? []) {
            const j = (i + 1) % t.n;
            const d = segGap(x, z, t.x[i], t.z[i], t.x[j], t.z[j]);
            const corr = t.halfW[i] + t.shoulder;
            if (inZone[i] && d - corr < best.zoneEdge) best.zoneEdge = d - corr;
            if (d < bestD) { bestD = d; best = { ...best, edge: d - corr, deckY: Math.max(t.y[i], t.y[j]) }; }
          }
        }
        return best;
      };
    }

    const tracks = [new Track(ROUTES['madrid-paseo']()), new Track(ROUTES['madrid-anillo']())];
    const roads = tracks.map((t) => ({ t, near: roadIndex(t) }));

    /** the sky-bridge's vertices: between the shafts' inner faces, at the bridge's z, above 90 m */
    const onBridge = (x: number, y: number, z: number) => Math.abs(x) < GEMELAS.inner + 1 && Math.abs(z - GEMELAS.z) < GEMELAS.bridge.depth / 2 + 1.5 && y > 90;

    it('builds one district, D1, with city and glow geometry at LOD0 and LOD2', () => {
      expect(towers().map((d) => d.id)).toEqual(['D1']);
      for (const l of LODS) {
        const b = built.get(l)!;
        expect(b.geos.city, `LOD${l} city`).toBeTruthy();
        expect(b.geos.glow, `LOD${l} glow`).toBeTruthy();
        expect(b.geos.crowd).toBeUndefined();
      }
      expect(D1.bands).toHaveLength(6);
    });

    it('keeps the triangles within 15 % of CITY.md 7 (12 k / 1.3 k)', () => {
      const t0 = built.get(0)!.tris, t2 = built.get(2)!.tris;
      expect(t0, `LOD0 ${t0}`).toBeGreaterThanOrEqual(12000 * 0.85);
      expect(t0, `LOD0 ${t0}`).toBeLessThanOrEqual(12000 * 1.15);
      expect(t2, `LOD2 ${t2}`).toBeGreaterThanOrEqual(1300 * 0.85);
      expect(t2, `LOD2 ${t2}`).toBeLessThanOrEqual(1300 * 1.15);
    });

    it('stands every tower to its height (CITY.md 7) at both LODs', () => {
      const top = (vs: [number, number, number][], P: Place, rMin = 0, rMax = 40) => vs.reduce((m, [x, y, z]) => {
        const r = Math.hypot(x - P.x, z - P.z);
        return r >= rMin && r <= rMax ? Math.max(m, y) : m;
      }, -Infinity) - P.y;
      for (const l of LODS) {
        const vs = verts(l);
        expect(top(vs, LM.lumbre), `Lumbre LOD${l}`).toBeCloseTo(TOWER_HEIGHTS.lumbre, 1);
        expect(top(vs, LM.lumbre, 15.5, 17), `Lumbre's crown ring LOD${l}`).toBeCloseTo(TOWER_HEIGHTS.lumbreCrown, 1);
        expect(TOWER_HEIGHTS).toMatchObject({ lumbre: 240, lumbreCrown: 230, abanico: 205, celosia: 182, gnomon: 191, gemelas: 150 });
        expect(top(vs, LM.abanico), `Abanico LOD${l}`).toBeCloseTo(205, 0);
        expect(top(vs, LM.celosia), `Celosía LOD${l}`).toBeCloseTo(182, 1);
        expect(Math.abs(top(vs, LM.gnomon) - 191), `Gnomon LOD${l}`).toBeLessThan(0.5);
        expect(top(vs, LM.gemelasW, 0, 30), `Gemela W LOD${l}`).toBeCloseTo(150, 1);
        expect(top(vs, LM.gemelasE, 0, 30), `Gemela E LOD${l}`).toBeCloseTo(150, 1);
      }
    });

    it('hangs the sky-bridge\'s underside 42 m over the road (both routes)', () => {
      for (const l of LODS) {
        const under = verts(l).filter(([x, y, z]) => onBridge(x, y, z)).reduce((m, [, y]) => Math.min(m, y), Infinity);
        expect(under, `LOD${l}`).toBeCloseTo(GEMELAS.bridge.under, 3);
        for (const { t, near } of roads) {
          const road = near(0, GEMELAS.z).deckY;
          expect(Math.abs(under - road - 42), `${t.def.id} road ${road.toFixed(2)}`).toBeLessThan(0.15);
        }
      }
    });

    it('keeps every vertex clear of both routes\' corridors, gate lines and flight zones', () => {
      const bad: string[] = [];
      for (const l of LODS) {
        const seen = new Set<string>();
        for (const [x, y, z] of verts(l)) {
          const key = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          if (onBridge(x, y, z)) continue; // the arch entry: its underside is held above
          const ground = land.height(x, z);
          if (Math.abs(y - ground) <= 0.3) continue; // on the terrain (paving)
          for (const { t, near } of roads) {
            const n = near(x, z);
            if (n.edge < 4 && y <= n.deckY - 0.5) continue; // under the road (the rail bridge's girder and fascias)
            if (n.edge < 4) bad.push(`LOD${l} (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) ${n.edge.toFixed(2)} m from ${t.def.id}'s corridor`);
            if (y - ground <= 10) continue;
            if (n.zoneEdge < 20) bad.push(`LOD${l} (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) ${n.zoneEdge.toFixed(2)} m from ${t.def.id}'s flight zone`);
            for (const g of t.gates) {
              const d = segGap(x, z, g.start[0], g.start[2], g.target[0], g.target[2]);
              if (d < 28.6) bad.push(`LOD${l} (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) ${d.toFixed(2)} m from ${t.def.id}'s gate line`);
            }
          }
        }
      }
      expect(bad.slice(0, 12), `${bad.length} vertices too close`).toEqual([]);
    });

    it('frees its geometry cleanly', () => {
      for (const b of built.values()) for (const g of Object.values(b.geos)) {
        expect(g.getAttribute('aCell').count).toBe(g.getAttribute('position').count);
        g.computeBoundingBox();
        expect(Number.isFinite(g.boundingBox!.min.y)).toBe(true);
      }
      void THREE;
    });
  });

  // Madrid's D3 Paseo and D4 Diosa (P3): the Glorieta, the Columna's lid and column, the x -280 rail
  // bridge, the Alameda, the Diosa, the Telégrafo, the Puerta and the Ave. Heights per CITY.md 7,
  // triangles within 15 % of its rows, the lid's clearance and the clearance rule of CITY.md 15 (P3)
  // against both routes.
  describe('P3 D3 Paseo and D4 Diosa', () => {
    const defs = civic();
    const LODS: Lod[] = [0, 2];
    const built = new Map(defs.map((d) => [d.id, new Map(LODS.map((l) => [l, buildDistrictLod(d, l)]))]));

    type P3 = [number, number, number];
    function verts(id: string, lod: Lod) {
      const out: P3[] = [];
      for (const g of Object.values(built.get(id as 'D3')!.get(lod)!.geos)) {
        const p = g.getAttribute('position');
        for (let i = 0; i < p.count; i++) out.push([p.getX(i), p.getY(i), p.getZ(i)]);
      }
      return out;
    }

    function segGap(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
      const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
      const f = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
      return Math.hypot(x - ax - dx * f, z - az - dz * f);
    }

    /** a route's road in a plan grid: gap to the corridor edge near a point, the deck's y, the gap to a flight zone's corridor */
    function roadIndex(t: Track) {
      const cell = 20, grid = new Map<string, number[]>();
      const last = t.closed ? t.n : t.n - 1;
      const inZone = new Uint8Array(t.n);
      for (const z of rampFlightZones(t.def)) for (let s = z.from; s <= z.to; s += t.ds) inZone[t.idx(Math.round(s / t.ds))] = 1;
      for (let i = 0; i < last; i++) {
        const j = (i + 1) % t.n;
        const x0 = Math.min(t.x[i], t.x[j]), x1 = Math.max(t.x[i], t.x[j]), z0 = Math.min(t.z[i], t.z[j]), z1 = Math.max(t.z[i], t.z[j]);
        for (let cx = Math.floor(x0 / cell); cx <= Math.floor(x1 / cell); cx++) for (let cz = Math.floor(z0 / cell); cz <= Math.floor(z1 / cell); cz++) {
          const k = `${cx},${cz}`;
          (grid.get(k) ?? grid.set(k, []).get(k)!).push(i);
        }
      }
      return (x: number, z: number, reach = 60) => {
        let best = { edge: Infinity, deckY: -Infinity, zoneEdge: Infinity };
        let bestD = Infinity;
        const r = Math.ceil(reach / cell), gx = Math.floor(x / cell), gz = Math.floor(z / cell);
        for (let cx = gx - r; cx <= gx + r; cx++) for (let cz = gz - r; cz <= gz + r; cz++) {
          for (const i of grid.get(`${cx},${cz}`) ?? []) {
            const j = (i + 1) % t.n;
            const d = segGap(x, z, t.x[i], t.z[i], t.x[j], t.z[j]);
            const corr = t.halfW[i] + t.shoulder;
            if (inZone[i] && d - corr < best.zoneEdge) best.zoneEdge = d - corr;
            if (d < bestD) { bestD = d; best = { ...best, edge: d - corr, deckY: Math.max(t.y[i], t.y[j]) }; }
          }
        }
        return best;
      };
    }

    const tracks = [new Track(ROUTES['madrid-paseo']()), new Track(ROUTES['madrid-anillo']())];
    const roads = tracks.map((t) => ({ t, near: roadIndex(t) }));
    const lid = UNDERPASS.lid;
    /** the arch entry: the lid, the mouths' heads and everything riding on them, at or above the lid's underside */
    const onLid = (x: number, y: number, z: number) =>
      Math.abs(x - UNDERPASS.x) <= COLUMNA.inner + COLUMNA.pier + 0.01 && z >= lid.z0 - COLUMNA.pierD - 0.3 && z <= lid.z1 + COLUMNA.pierD + 0.3 && y >= COLUMNA.under - 1e-3;

    it('builds D3 and D4, each a city and a glow mesh at LOD0 and LOD2', () => {
      expect(defs.map((d) => d.id)).toEqual(['D3', 'D4']);
      for (const d of defs) for (const l of LODS) {
        const b = built.get(d.id)!.get(l)!;
        expect(b.geos.city, `${d.id} LOD${l}`).toBeTruthy();
        if (l === 0) expect(b.geos.glow, `${d.id} LOD0 glow`).toBeTruthy();
        expect(b.geos.crowd).toBeUndefined();
        expect(b.group.children.length).toBeLessThanOrEqual(2);
      }
    });

    it('keeps the triangles within 15 % of CITY.md 7 (D3 9 k / 0.8 k, D4 13.5 k / 1 k)', () => {
      const want: Record<string, [number, number]> = { D3: [9000, 800], D4: [13500, 1000] };
      for (const d of defs) {
        const [w0, w2] = want[d.id];
        const t0 = built.get(d.id)!.get(0)!.tris, t2 = built.get(d.id)!.get(2)!.tris;
        expect(Math.abs(t0 / w0 - 1), `${d.id} LOD0 ${t0}`).toBeLessThanOrEqual(0.15);
        expect(Math.abs(t2 / w2 - 1), `${d.id} LOD2 ${t2}`).toBeLessThanOrEqual(0.15);
      }
    });

    it('stands every landmark to its height (CITY.md 7, 7.9) at both LODs', () => {
      const top = (vs: P3[], P: { x: number; z: number }, r: number) =>
        vs.reduce((m, [x, y, z]) => (Math.hypot(x - P.x, z - P.z) <= r ? Math.max(m, y) : m), -Infinity);
      const inBox = (vs: P3[], P: Place) =>
        vs.reduce((m, [x, y, z]) => (Math.abs(x - P.x) <= P.w / 2 + 6 && Math.abs(z - P.z) <= P.d / 2 + 6 ? Math.max(m, y) : m), -Infinity);
      for (const l of LODS) {
        const d3 = verts('D3', l), d4 = verts('D4', l);
        expect(top(d3, LM.globo, 12) - LM.globo.y, `globe LOD${l}`).toBeCloseTo(24, 0);
        expect(top(d3, LM.columna, 3) - LM.columna.y, `column LOD${l}`).toBeCloseTo(48.2, 0);
        expect(top(d4, DIOSA, 17) - DIOSA.level, `Diosa LOD${l}`).toBeCloseTo(9, 1);
        expect(inBox(d4, LM.telegrafo) - LM.telegrafo.y, `Telégrafo LOD${l}`).toBeCloseTo(70, 1);
        expect(inBox(d4, LM.puerta) - LM.puerta.y, `Puerta LOD${l}`).toBeCloseTo(20, 1);
        expect(Math.abs(top(d4, LM.ave, 40) - LM.ave.y - 45), `Ave LOD${l}`).toBeLessThan(0.8);
        expect(top(d3, LM.alamedaPavilion, 25) - LM.alamedaPavilion.y, `pavilion LOD${l}`).toBeLessThanOrEqual(LM.alamedaPavilion.h);
        expect(top(d3, LM.alamedaColonnade, 25) - LM.alamedaColonnade.y, `colonnade LOD${l}`).toBeLessThanOrEqual(LM.alamedaColonnade.h);
        // the x -280 bridge's pylons stay 3 m tall
        for (const [x, y, z] of d3) if (Math.abs(x - RAIL.bridges[1]) > 12 && Math.abs(x - RAIL.bridges[1]) < 20 && Math.abs(z - RAIL.z) < 20) {
          expect(y - land.height(x, z), `pylon LOD${l}`).toBeLessThanOrEqual(RAIL.pylon.h + 0.15);
        }
      }
    });

    it('holds the lid\'s underside 6.9 m over the underpass road', () => {
      const paseo = roads[0];
      for (const l of LODS) {
        for (const [x, y, z] of verts('D3', l)) {
          if (Math.abs(x) > 10 || z < lid.z0 - 2 || z > lid.z1 + 2) continue;
          const road = paseo.near(x, z).deckY;
          expect(y - road, `LOD${l} (${x.toFixed(1)}, ${y.toFixed(2)}, ${z.toFixed(1)})`).toBeGreaterThanOrEqual(lid.clear - 0.02);
        }
      }
    });

    it('keeps every vertex clear of both routes\' corridors, gate lines and flight zones, and off the water', () => {
      const bad: string[] = [];
      for (const d of defs) for (const l of LODS) {
        const seen = new Set<string>();
        for (const [x, y, z] of verts(d.id, l)) {
          const key = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const at = `${d.id} LOD${l} (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`;
          const ground = land.height(x, z);
          if (waterAt(x, z) !== null && Math.hypot(x - DIOSA.x, z - DIOSA.z) > DIOSA.r + 0.01) bad.push(`${at} on water`);
          if (Math.abs(y - ground) <= 0.3) continue; // on the terrain
          const arch = onLid(x, y, z);
          for (const { t, near } of roads) {
            const n = near(x, z);
            if (!arch && n.edge < 4 && !(y <= n.deckY - 0.5)) bad.push(`${at} ${n.edge.toFixed(2)} m from ${t.def.id}'s corridor`);
            if (y - ground <= 10) continue;
            if (n.zoneEdge < 20) bad.push(`${at} ${n.zoneEdge.toFixed(2)} m from ${t.def.id}'s flight zone`);
            for (const g of t.gates) {
              const gd = segGap(x, z, g.start[0], g.start[2], g.target[0], g.target[2]);
              if (gd < 28.6) bad.push(`${at} ${gd.toFixed(2)} m from ${t.def.id}'s gate line`);
            }
          }
        }
      }
      expect(bad.slice(0, 12), `${bad.length} vertices too close`).toEqual([]);
    });

    it('writes every attribute the materials read', () => {
      for (const m of built.values()) for (const b of m.values()) for (const g of Object.values(b.geos)) {
        for (const a of ['normal', 'uv', 'color', 'aCell', 'aTile', 'aMat', 'aSeed', 'aVar']) expect(g.getAttribute(a).count).toBe(g.getAttribute('position').count);
        g.computeBoundingBox();
        expect(Number.isFinite(g.boundingBox!.min.y)).toBe(true);
      }
    });
  });

  // D5 Avenida de las Luces (P3): the frontage's distance from both routes' corridors, its heights,
  // the district's triangles, and the tall parts' distance from the gate lines and flight zones.
  //
  describe('P3 Avenida de las Luces', () => {
    const tracks = ROUTE_ORDER.map((id) => new Track(ROUTES[id]()));
    const [def] = avenida();
    const lods = ([0, 2] as const).map((lod) => ({ lod, ...buildDistrictLod(def, lod) }));

    /** Every distinct vertex of a LOD (city and glow), to the centimetre. */
    function vertices(geos: (typeof lods)[number]['geos']) {
      const seen = new Set<string>(), out: [number, number, number][] = [];
      for (const g of [geos.city, geos.glow]) {
        if (!g) continue;
        const p = g.getAttribute('position');
        for (let i = 0; i < p.count; i++) {
          const v: [number, number, number] = [p.getX(i), p.getY(i), p.getZ(i)];
          const k = v.map((c) => Math.round(c * 100)).join(',');
          if (seen.has(k)) continue;
          seen.add(k);
          out.push(v);
        }
      }
      return out;
    }

    /** Plan gap from (x, z) to the corridor edge (asphalt + shoulder) over samples a..b of a track. */
    function corridorGap(t: Track, x: number, z: number, a = 0, b = t.n - 1) {
      let best = Infinity;
      for (let i = Math.max(0, a); i < Math.min(b, t.n - 1); i++) {
        const j = i + 1;
        const ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
        const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
        const d = Math.hypot(x - ax - dx * f, z - az - dz * f) - (t.halfW[i] * (1 - f) + t.halfW[j] * f) - t.shoulder;
        if (d < best) best = d;
      }
      return best;
    }

    /** The samples of a track within reach of the district (x -1,000…-60, z -320…200). */
    function near(t: Track) {
      const out: number[] = [];
      for (let i = 0; i < t.n; i++) if (t.x[i] > -1000 && t.x[i] < -60 && t.z[i] > -320 && t.z[i] < 200) out.push(i);
      return out;
    }

    it('builds one district with LOD0 and LOD2 at the triangles CITY.md 7 gives (25 k / 2 k, ±15 %)', () => {
      expect(def.id).toBe('D5');
      const [l0, l2] = lods;
      expect(l0.tris).toBeGreaterThan(25000 * 0.85);
      expect(l0.tris).toBeLessThan(25000 * 1.15);
      expect(l2.tris).toBeGreaterThan(2000 * 0.85);
      expect(l2.tris).toBeLessThan(2000 * 1.15);
      // one city and one glow mesh at LOD0 (the neon, the screens, the lamps)
      expect(l0.geos.city).toBeTruthy();
      expect(l0.geos.glow).toBeTruthy();
      expect(l0.geos.crowd).toBeUndefined();
      expect(def.bands!.length).toBeGreaterThan(50);
    });

    it('lines both sides of the avenue from x -130 to -790 with plots 30-55 m tall', () => {
      const plots = avenidaPlots();
      expect(plots.length).toBeGreaterThan(55);
      for (const side of [1, -1]) {
        const mine = plots.filter((p) => p.side === side);
        const xs = mine.flatMap((p) => p.front.map((q) => q.x));
        expect(Math.max(...xs)).toBeGreaterThan(side > 0 ? AVENIDA.x1 - 2 : -150);
        expect(Math.min(...xs)).toBeLessThan(AVENIDA.x0 + 2);
        // continuous: plots touch except at the five cross streets (and the Plaza del Cine)
        let gaps = 0;
        for (let k = 1; k < mine.length; k++) if (mine[k].u0 - mine[k - 1].u1 > 0.01) gaps++;
        expect(gaps).toBe(5);
      }
      for (const p of plots) {
        expect(p.cornice).toBeGreaterThanOrEqual(30);
        expect(p.u1 - p.u0).toBeGreaterThan(10);
      }
      expect(plots.filter((p) => p.crown !== 'none')).toHaveLength(6);
      expect(plots.filter((p) => p.style === 'cinema').length).toBeGreaterThanOrEqual(5);
      // nothing along the avenue rises more than 55 m over its ground (crowns and rooftop signs included)
      for (const { geos } of lods) {
        for (const [x, y, z] of vertices(geos)) {
          if (x > AVENIDA.x1 + 10 || x < AVENIDA.x0 - 10 || corridorGap(tracks[0], x, z) > 40) continue;
          expect(y - madridHeight(x, z), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThanOrEqual(55.5);
        }
      }
    });

    it('keeps the façade line at least 4 m from both corridors at every road sample', () => {
      const plots = avenidaPlots();
      for (const t of tracks) {
        for (const i of near(t)) {
          const edge = t.halfW[i] + t.shoulder;
          let best = Infinity;
          for (const p of plots) {
            for (let k = 0; k + 1 < p.front.length; k++) {
              const a = p.front[k], b = p.front[k + 1];
              const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
              const f = l2 > 0 ? Math.max(0, Math.min(1, ((t.x[i] - a.x) * dx + (t.z[i] - a.z) * dz) / l2)) : 0;
              best = Math.min(best, Math.hypot(t.x[i] - a.x - dx * f, t.z[i] - a.z - dz * f));
            }
          }
          expect(best - edge, `${t.def.id} s ${t.sAt(i)}`).toBeGreaterThanOrEqual(4.2);
        }
      }
    });

    it('keeps every vertex off the road: 4 m from both corridors, tall parts 28.6 m from gate lines and 20 m from flight zones', () => {
      for (const { lod, geos } of lods) {
        const verts = vertices(geos);
        expect(verts.length).toBeGreaterThan(100);
        for (const t of tracks) {
          const idx = near(t);
          const a = idx.length ? Math.min(...idx) - 2 : 0, b = idx.length ? Math.max(...idx) + 2 : -1;
          const zones = rampFlightZones(t.def).map((z) => {
            const out: number[] = [];
            for (let s = z.from; s <= z.to; s += t.ds) out.push(t.idx(Math.round(s / t.ds)));
            return out;
          });
          // the worst of each rule, with where it happens
          let road = { gap: Infinity, at: '' }, glide = Infinity, flight = Infinity;
          for (const [x, y, z] of verts) {
            const up = y - madridHeight(x, z);
            if (Math.abs(up) > 0.3 && b > a) {
              const g = corridorGap(t, x, z, a, b);
              if (g < road.gap) road = { gap: g, at: `${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}` };
            }
            if (up <= 10) continue;
            for (const g of t.gates) {
              const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
              const f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
              glide = Math.min(glide, Math.hypot(x - ax - dx * f, z - az - dz * f));
            }
            for (const zone of zones) {
              for (const i of zone) flight = Math.min(flight, Math.hypot(x - t.x[i], z - t.z[i]) - t.halfW[i] - t.shoulder);
            }
          }
          expect(road.gap, `LOD${lod} ${t.def.id} at ${road.at}`).toBeGreaterThanOrEqual(4);
          expect(glide, `LOD${lod} ${t.def.id} gate line`).toBeGreaterThanOrEqual(28.6);
          expect(flight, `LOD${lod} ${t.def.id} flight zones`).toBeGreaterThanOrEqual(20);
        }
      }
    }, 60000);

    it('builds the closing set at its heights: the Torre de la Plaza, the Torre de los Arcos, the Jinetes and the Templo', () => {
      const v = vertices(lods[0].geos);
      const top = (l: { x: number; z: number; y: number }, r: number) => {
        let m = -Infinity;
        for (const [x, y, z] of v) if (Math.hypot(x - l.x, z - l.z) < r) m = Math.max(m, y);
        return m - madridHeight(l.x, l.z);
      };
      expect(top(LM.torrePlaza, 25)).toBeCloseTo(140, 0);
      expect(top(LM.arcos, 36)).toBeCloseTo(115, 0);
      expect(top(LM.jinetes, 12)).toBeCloseTo(22, 0);
      expect(top(LM.templo, 25)).toBeLessThanOrEqual(10.5);
      // the Plaza del Cine's screens: 16 x 9, 12 x 20 and the 24 m band, in the glow mesh
      const glow = lods[0].geos.glow!.getAttribute('position');
      let near = 0;
      for (let i = 0; i < glow.count; i++) if (Math.hypot(glow.getX(i) - LM.cine.x, glow.getZ(i) - LM.cine.z) < 60) near++;
      expect(near).toBeGreaterThan(60);
    });
  });

  // Madrid P3, D6 Cuesta and D7 Río: triangle budgets, the Puente's land arch over the run-off, the
  // piers, the Pasarela's ends and the teleférico's pylons where CITY.md 7.9 puts them, and every
  // vertex's clearance from both routes' corridors, gate lines and flight zones (CITY.md 15, P3).
  //
  describe('P3 D6 Cuesta and D7 Río', () => {
    const tracks = [new Track(ROUTES['madrid-paseo']()), new Track(ROUTES['madrid-anillo']())];

    /** Plan gap from (x, z) to the nearest corridor edge (asphalt + shoulder) of a track, with the road's y there. */
    class Corridor {
      private cell = 40;
      private grid = new Map<number, number[]>();
      constructor(public t: Track) {
        const segs = t.closed ? t.n : t.n - 1;
        for (let i = 0; i < segs; i++) {
          const j = (i + 1) % t.n;
          const x0 = Math.min(t.x[i], t.x[j]), x1 = Math.max(t.x[i], t.x[j]), z0 = Math.min(t.z[i], t.z[j]), z1 = Math.max(t.z[i], t.z[j]);
          for (let cx = Math.floor(x0 / this.cell); cx <= Math.floor(x1 / this.cell); cx++)
            for (let cz = Math.floor(z0 / this.cell); cz <= Math.floor(z1 / this.cell); cz++) {
              const k = cx * 100003 + cz;
              (this.grid.get(k) ?? this.grid.set(k, []).get(k)!).push(i);
            }
        }
      }
      /** { gap, d (to the centre line), y (road) }; gap is Infinity when no road is within 40 m */
      near(x: number, z: number) {
        const t = this.t;
        let best = { gap: Infinity, d: Infinity, y: 0, i: -1 };
        const cx = Math.floor(x / this.cell), cz = Math.floor(z / this.cell);
        for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) {
          for (const i of this.grid.get(a * 100003 + b) ?? []) {
            const j = (i + 1) % t.n;
            const dx = t.x[j] - t.x[i], dz = t.z[j] - t.z[i], l2 = dx * dx + dz * dz;
            const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - t.x[i]) * dx + (z - t.z[i]) * dz) / l2)) : 0;
            const d = Math.hypot(x - t.x[i] - dx * f, z - t.z[i] - dz * f);
            const gap = d - (t.halfW[i] * (1 - f) + t.halfW[j] * f + t.shoulder);
            if (gap < best.gap) best = { gap, d, y: t.y[i] * (1 - f) + t.y[j] * f, i };
          }
        }
        return best;
      }
    }
    const corridors = tracks.map((t) => new Corridor(t));

    /** Every vertex of a district at a LOD (all materials). */
    function vertices(id: 'D6' | 'D7', lod: Lod) {
      const def = rio().find((d) => d.id === id)!;
      const kit = createKit();
      def.build(lod, kit);
      const out: number[] = [];
      for (const m of ['city', 'glow', 'crowd'] as const) {
        const g = kit.geometry(m);
        if (g) out.push(...(g.getAttribute('position').array as Float32Array));
      }
      return { pos: out, tris: kit.tris(), city: kit.tris('city') };
    }

    /** On the terrain: within 0.3 m of the land (or below it) here or 2 m either side (the canal walls' slope cells). */
    const onTerrain = (x: number, y: number, z: number) =>
      y <= Math.max(madridHeight(x, z), madridHeight(x + 2, z), madridHeight(x - 2, z), madridHeight(x, z + 2), madridHeight(x, z - 2)) + 0.3;

    /** The Puente's land arch: the arch entry over the run-off (between its posts' outer faces, the deck's width). */
    const LAND = { x0: PUENTE.landPosts[1] - 1.75, x1: PUENTE.landPosts[0] + 1.75, z0: PUENTE.z - PUENTE.deckW / 2 - 0.6, z1: PUENTE.z + PUENTE.deckW / 2 + 0.6 };
    const inLandArch = (x: number, z: number) => x >= LAND.x0 && x <= LAND.x1 && z >= LAND.z0 && z <= LAND.z1;

    const built = {
      D6: [vertices('D6', 0), vertices('D6', 2)],
      D7: [vertices('D7', 0), vertices('D7', 2)],
    };

    it('builds both districts at LOD0 and LOD2 within the triangle budget', () => {
      // D7 is all hero (beach, canal walls, Puente) or small: 12.3 k / 1.5 k (CITY.md 7) ± 15 %
      expect(built.D7[0].tris).toBeGreaterThan(12300 * 0.85);
      expect(built.D7[0].tris).toBeLessThan(12300 * 1.15);
      expect(built.D7[1].tris).toBeLessThan(1500 * 1.15);
      // D6: the Basílica at full recipe (4.5 k), the gardens and the palace as massing (a quarter of 3.5 k + 5 k)
      expect(built.D6[0].tris).toBeGreaterThan(4500 + 0.25 * 8500 * 0.85);
      expect(built.D6[0].tris).toBeLessThan(13000 * 1.15);
      expect(built.D6[1].tris).toBeLessThan(1200 * 1.15);
      for (const k of ['D6', 'D7'] as const) expect(built[k][1].tris).toBeLessThan(built[k][0].tris);
    });

    it('spans the run-off with the 30 m land arch, 6.59 m over the road edge, the piers where 7.9 puts them', () => {
      const arches = puenteArches();
      expect(arches).toHaveLength(9);
      expect(arches.map(([a, b]) => +(a - b).toFixed(2))).toEqual([28, 28, 28, 28, 27, 30, 27, 28, 28]);
      expect(arches[0][0]).toBe(PUENTE.x0);
      expect(arches[8][1]).toBe(PUENTE.x1);
      const [xa, xb] = arches[5];
      expect((xa + xb) / 2).toBeCloseTo(PROMENADE.landArch.x, 6);
      const road = 7.0;
      expect(PUENTE_SPRING).toBeCloseTo(road, 6);
      expect(archUnderside(xa, xb, PROMENADE.landArch.x + 7)! - road).toBeCloseTo(6.59, 2);
      expect(archUnderside(xa, xb, PROMENADE.landArch.x - 7)! - road).toBeCloseTo(6.59, 2);
      expect(archUnderside(xa, xb, PROMENADE.landArch.x + 9.6)! - road).toBeGreaterThanOrEqual(5.2);
      // piers: 7.9's six centres plus the land arch's posts, 3.5 m thick; only the canal's are in water
      const piers = puentePiers();
      expect(piers.map((p) => p.x)).toEqual([...PUENTE.piers, ...PUENTE.landPosts]);
      for (const p of piers) expect(p.w).toBe(3.5);
      expect(piers.filter((p) => p.wet).map((p) => p.x).sort()).toEqual([-1480.25, -1449.75].sort());
      for (const p of piers) expect(p.wet).toBe(waterAt(p.x, PUENTE.z) !== null);
      // the built arch: nothing over the road lower than the arch allows, and the road really runs under it
      for (const c of corridors) {
        const n = c.near(PROMENADE.landArch.x, PUENTE.z);
        if (c.t.def.id === 'madrid-paseo') { expect(n.d).toBeLessThan(0.5); expect(n.y).toBeCloseTo(road, 1); }
      }
      let lowest = Infinity;
      for (const lod of [0, 1] as const) {
        const p = built.D7[lod].pos;
        for (let i = 0; i < p.length; i += 3) {
          const x = p[i], y = p[i + 1], z = p[i + 2];
          if (z < LAND.z0 || z > LAND.z1) continue;
          const off = Math.abs(x - PROMENADE.landArch.x);
          if (off <= 7) lowest = Math.min(lowest, y - road);
          if (off <= 9.6) expect(y - road, `arch at x ${x.toFixed(2)}`).toBeGreaterThanOrEqual(5.2);
        }
      }
      expect(lowest).toBeGreaterThanOrEqual(6.59 - 0.01);
      expect(lowest).toBeLessThan(6.7);
    });

    it('stands the Pasarela on both banks and the teleférico\'s pylons off the canal', () => {
      expect(PASARELA_ENDS.map((e) => [e.x, e.z])).toEqual([[-1443, 200], [-1507, 200]]);
      for (const e of PASARELA_ENDS) {
        expect(Math.hypot(e.hx, e.hz)).toBeLessThanOrEqual(3); // inside the check radius
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const x = e.x + sx * e.hx, z = e.z + sz * e.hz;
          expect(waterAt(x, z)).toBeNull();
          expect(madridHeight(x, z)).toBeGreaterThan(6.9);
        }
      }
      const S = telefericoSupports();
      expect(S.filter((s) => s.kind === 'pylon').map((s) => [s.x, s.z])).toEqual(TELEFERICO.pylons);
      expect([S[0].x, S[0].z]).toEqual(TELEFERICO.from);
      expect([S[S.length - 1].x, S[S.length - 1].z]).toEqual(TELEFERICO.to);
      for (const s of S) {
        for (const [dx, dz] of [[0, 0], [2.1, 2.1], [-2.1, 2.1], [2.1, -2.1], [-2.1, -2.1]]) expect(waterAt(s.x + dx, s.z + dz)).toBeNull();
        if (s.kind === 'pylon') { expect(s.h).toBeGreaterThanOrEqual(30); expect(s.h).toBeLessThanOrEqual(50); }
        // far from any road (LANDMARKS 9.8 says 380 m)
        for (const t of tracks) {
          let d = Infinity;
          for (let i = 0; i < t.n; i++) d = Math.min(d, Math.hypot(t.x[i] - s.x, t.z[i] - s.z));
          expect(d, `${s.kind} at ${s.x}`).toBeGreaterThan(s.kind === 'station' ? 380 : 150);
        }
      }
      // the cable clears the canal by more than 40 m
      const [a, b] = [S[1], S[2]];
      const f = (MADRID.riverEastWall - 24 - a.x) / (b.x - a.x);
      expect(a.top + (b.top - a.top) * f - 4 * 0.015 * Math.hypot(b.x - a.x, b.z - a.z) * f * (1 - f)).toBeGreaterThan(40);
    });

    it('keeps the parasols and the mirador 4 m from both corridors', () => {
      const L = beachLayout();
      expect(L.parasols).toHaveLength(60);
      expect(L.loungers).toHaveLength(80);
      for (const p of L.parasols) for (const c of corridors) expect(c.near(p.x, p.z).gap - PARASOL_R).toBeGreaterThanOrEqual(4);
      const M = miradorFrame();
      for (const lat of M.lat) for (const al of M.along) {
        const x = M.lip.x + M.r.x * lat + M.f.x * al, z = M.lip.z + M.r.z * lat + M.f.z * al;
        for (const c of corridors) expect(c.near(x, z).gap, `mirador ${lat} ${al}`).toBeGreaterThanOrEqual(4);
      }
      // the mirador sits beside R2's lip (s 2,980), on the road's right
      const t = tracks[0], i = Math.round(2980 / t.ds);
      expect(Math.hypot(t.x[i] - M.lip.x, t.z[i] - M.lip.z)).toBeLessThan(0.5);
      expect(t.rx[i] * M.r.x + t.rz[i] * M.r.z).toBeGreaterThan(0.99);
    });

    it('keeps every vertex clear of both routes\' corridors, gate lines and flight zones', () => {
      const zones = tracks.map((t) => rampFlightZones(t.def).map((zn) => {
        const out: [number, number][] = [];
        for (let s = zn.from; s <= zn.to; s += t.ds) { const i = t.idx(Math.round(s / t.ds)); out.push([t.x[i], t.z[i]]); }
        return out;
      }).flat());
      const glide = (x: number, z: number) => {
        let best = Infinity;
        for (const t of tracks) for (const g of t.gates) {
          const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
          const f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
          best = Math.min(best, Math.hypot(x - ax - dx * f, z - az - dz * f));
        }
        return best;
      };
      const fails: string[] = [];
      let checked = 0;
      for (const id of ['D6', 'D7'] as const) for (const lod of [0, 1] as const) {
        const p = built[id][lod].pos;
        const seen = new Set<string>();
        for (let i = 0; i < p.length; i += 3) {
          const x = p[i], y = p[i + 1], z = p[i + 2];
          const key = `${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          if (inLandArch(x, z)) continue; // the arch entry, checked above
          if (onTerrain(x, y, z)) continue;
          checked++;
          for (const c of corridors) {
            const n = c.near(x, z);
            if (n.gap < 4) fails.push(`${id} lod${lod * 2} (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) ${n.gap.toFixed(2)} m from ${c.t.def.id}`);
          }
          if (y - madridHeight(x, z) > 10) {
            if (glide(x, z) < 28.6) fails.push(`${id} tall vertex ${x},${z} by a gate line`);
            for (const zn of zones) for (const [qx, qz] of zn) if (Math.hypot(qx - x, qz - z) - 9.6 < 20) { fails.push(`${id} tall vertex ${x.toFixed(1)},${z.toFixed(1)} by a flight`); break; }
          }
          if (fails.length > 20) break;
        }
      }
      expect(fails.slice(0, 20)).toEqual([]);
      expect(checked).toBeGreaterThan(1000);
    });

    it('puts nothing in water but the canal\'s walls, steps and piers, and leaves the promenade\'s edge open', () => {
      const fails: string[] = [];
      const wE = PROMENADE.wallE, wW = PROMENADE.wallW;
      const wetPiers = puentePiers().filter((q) => q.wet);
      for (const lod of [0, 1] as const) {
        const p = built.D7[lod].pos;
        for (let i = 0; i < p.length; i += 3) {
          const x = p[i], y = p[i + 1], z = p[i + 2];
          const w = waterAt(x, z);
          if (w !== null && y < w - 0.01) {
            const byWall = x > wE - 1.7 || x < wW + 1.7;
            const byPier = Math.abs(z - PUENTE.z) < PUENTE.deckW / 2 + 2.5 && wetPiers.some((q) => Math.abs(x - q.x) <= q.w / 2 + 0.01);
            if (!byWall && !byPier) fails.push(`(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`);
          }
          // no railing (nothing standing) on the east wall's coping along the open edge, except the Puente itself
          if (x > wE - 0.3 && x < wE + 2 && z > PROMENADE.open[0] + 1 && z < PROMENADE.open[1] - 1 && Math.abs(z - PUENTE.z) > PUENTE.deckW / 2 + 3 && y > MADRID.parkY + 0.1) {
            fails.push(`standing on the open edge at (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`);
          }
          if (fails.length > 10) break;
        }
      }
      expect(fails).toEqual([]);
      // D6 and the beach stay out of the water entirely
      const d6 = built.D6[0].pos;
      for (let i = 0; i < d6.length; i += 3) expect(waterAt(d6[i], d6[i + 2])).toBeNull();
    });

    it('places the districts\' centres from places.ts and letters nothing', () => {
      const src = readFileSync('src/cities/madrid/art/rio.ts', 'utf8');
      expect(src).not.toMatch(/fillText|strokeText/);
      // the Basílica's finial reaches 72 m, the Palacio's cupola 48 m above their ground
      const p = built.D6[0].pos;
      let top = -Infinity, ocasoTop = -Infinity;
      for (let i = 0; i < p.length; i += 3) {
        if (Math.hypot(p[i] - LM.basilica.x, p[i + 2] - LM.basilica.z) < 40) top = Math.max(top, p[i + 1]);
        if (Math.abs(p[i] - LM.ocaso.x) < 75 && Math.abs(p[i + 2] - LM.ocaso.z) < 75) ocasoTop = Math.max(ocasoTop, p[i + 1]);
      }
      expect(top - LM.basilica.y).toBeCloseTo(72, 0);
      expect(ocasoTop - LM.ocaso.y).toBeGreaterThan(46);
      expect(ocasoTop - LM.ocaso.y).toBeLessThan(50);
    });
  });
});

// ---------- P4: fabric, nature and light ----------

describe('P4 fabric, nature and light', () => {
  // Madrid's building fabric (P4 fabric): about 3,000 buildings and 14 churches, every footprint held
  // to CITY.md 8.1's rules against both routes, and the instanced meshes' draws and LOD.
  //
  describe('P4 fabric', () => {
    const tracks = fabricTracks();
    const L = fabricLayout();
    const LANDMARK_RECTS = Object.entries(LM).map(([k, p]) => ({ k, r: landmarkRect(p) }));

    /** Every footprint the fabric draws: buildings, their turrets (as squares round the disc) and churches. */
    function footprints() {
      const out: { name: string; r: Rect; top: number }[] = [];
      L.buildings.forEach((b, i) => {
        out.push({ name: `${b.family} ${i} (${b.x.toFixed(0)}, ${b.z.toFixed(0)})`, r: b, top: b.top });
        if (b.turret) out.push({ name: `turret ${i}`, r: { x: b.turret.x, z: b.turret.z, hw: b.turret.r, hd: b.turret.r, yaw: 0 }, top: b.turret.top });
      });
      L.churches.forEach((c, i) => out.push({ name: `church ${i}`, r: c, top: c.top }));
      return out;
    }

    it('lays out about 3,000 buildings in five families and 14 churches 300-600 m apart', () => {
      expect(L.buildings.length).toBeGreaterThan(2700);
      expect(L.buildings.length).toBeLessThan(3300);
      const fam = new Set(L.buildings.map((b) => b.family));
      expect([...fam].sort()).toEqual(['ensanche', 'office', 'old', 'shed', 'slab']);
      expect(L.buildings.filter((b) => b.roof === ROOF.MANSARD).length).toBeGreaterThan(600);
      expect(L.buildings.filter((b) => b.turret).length).toBeGreaterThan(15);
      expect(L.churches).toHaveLength(14);
      for (const c of L.churches) {
        const d = Math.min(...L.churches.filter((o) => o !== c).map((o) => Math.hypot(o.x - c.x, o.z - c.z)));
        expect(d).toBeGreaterThanOrEqual(300);
        expect(d).toBeLessThanOrEqual(600);
        expect(c.top).toBeGreaterThan(46);
      }
      // the same layout whichever route asks first
      expect(fabricLayout(tracks[1])).toBe(L);
      expect(fabricOccupied(L.churches[0].x, L.churches[0].z)).toBe(true);
    });

    it('keeps every footprint 4 m from both corridors, 28.6 m from both gate lines and 20 m from the flight zones', () => {
      const zones = tracks.map((t) => {
        const pts: [number, number][] = [];
        for (const z of rampFlightZones(t.def)) for (let s = z.from; s <= z.to; s += t.ds) {
          const i = t.idx(Math.round(s / t.ds));
          pts.push([t.x[i], t.z[i]]);
        }
        return pts;
      });
      let worstRoad = Infinity, worstGlide = Infinity;
      for (const f of footprints()) {
        const pts = perimeter(f.r, 2);
        // a footprint's corners lie within its half-diagonal of its centre: one far enough away from a
        // route needs no perimeter check against it (keeps the test quick)
        const diag = Math.hypot(f.r.hw, f.r.hd);
        for (const [ti, t] of tracks.entries()) {
          const farRoad = corridorDistance(t, f.r.x, f.r.z) - diag > 4 + 2, farGlide = glideDistance(t, f.r.x, f.r.z) - diag > 28.6 + 2;
          if (!(farRoad && farGlide)) for (const [x, z] of pts) {
            const road = corridorDistance(t, x, z), glide = glideDistance(t, x, z);
            worstRoad = Math.min(worstRoad, road);
            worstGlide = Math.min(worstGlide, glide);
            if (road < 4) expect.fail(`${f.name} ${road.toFixed(2)} m from ${t.def.id}'s corridor`);
            if (glide < 28.6) expect.fail(`${f.name} ${glide.toFixed(2)} m from ${t.def.id}'s gate line`);
          }
          if (f.top > 10) for (const [x, z] of zones[ti]) {
            if (Math.hypot(x - f.r.x, z - f.r.z) > 60) continue;
            const gap = pointGap(f.r, x, z) - 9.6;
            if (gap < 20) expect.fail(`${f.name} ${gap.toFixed(2)} m from ${t.def.id}'s flight zone`);
          }
        }
      }
      expect(worstRoad).toBeGreaterThanOrEqual(4);
      expect(worstGlide).toBeGreaterThanOrEqual(28.6);
    });

    it('builds nothing on water or in a landmark, and nothing over 26 m within 120 m of one', () => {
      for (const f of footprints()) {
        for (const [x, z] of perimeter(f.r, 3)) {
          if (land.height(x, z) < 0 || land.waterAt(x, z) !== null) expect.fail(`${f.name} on water at (${x.toFixed(0)}, ${z.toFixed(0)})`);
        }
        for (const l of LANDMARK_RECTS) {
          const gap = rectGap(l.r, f.r);
          if (gap <= 0) expect.fail(`${f.name} inside ${l.k}`);
          if (gap < 120 && f.top > 26) expect.fail(`${f.name} ${f.top.toFixed(1)} m tall ${gap.toFixed(0)} m from ${l.k}`);
        }
      }
      // the churches (48 m) stand clear of every landmark's 120 m
      for (const c of L.churches) expect(landmarkGap(c)).toBeGreaterThanOrEqual(120);
      // and the buildings don't overlap each other
      const all = footprints().filter((f) => !f.name.startsWith('turret'));
      const cell = new Map<string, typeof all>();
      for (const f of all) {
        const k = `${Math.floor(f.r.x / 100)},${Math.floor(f.r.z / 100)}`;
        (cell.get(k) ?? cell.set(k, []).get(k)!).push(f);
      }
      let overlaps = 0;
      for (const f of all) {
        const cx = Math.floor(f.r.x / 100), cz = Math.floor(f.r.z / 100);
        for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) {
          for (const o of cell.get(`${a},${b}`) ?? []) {
            if (o === f || Math.hypot(o.r.x - f.r.x, o.r.z - f.r.z) > 80) continue;
            // neighbours in a block touch; overlapping by more than a hand's width is a bug
            const c0 = Math.cos(f.r.yaw), s0 = Math.sin(f.r.yaw);
            const dx = o.r.x - f.r.x, dz = o.r.z - f.r.z;
            const lx = Math.abs(dx * c0 - dz * s0), lz = Math.abs(dx * s0 + dz * c0);
            if (rectGap(o.r, f.r) === 0 && lx < f.r.hw - 0.5 && lz < f.r.hd - 0.5) overlaps++;
          }
        }
      }
      expect(overlaps).toBe(0);
    });

    it('draws every building from one template with three roofs', () => {
      const g = buildingGeometry(), far = farGeometry();
      expect(g.getAttribute('position').count / 3).toBe(50);
      expect(far.getAttribute('position').count / 3).toBe(10);
      for (const a of ['position', 'normal', 'color', 'aCell', 'aTile', 'aFrac', 'aInfo']) {
        expect(g.getAttribute(a), a).toBeTruthy();
      }
      // triangles drawn per roof variant (the rest collapse)
      const info = g.getAttribute('aInfo');
      const drawn = (v: number) => {
        let n = 0;
        for (let i = 0; i < info.count; i += 3) if (info.getY(i) < -0.5 || info.getY(i) === v) n++;
        return n;
      };
      expect([drawn(0), drawn(1), drawn(2)]).toEqual([34, 30, 34]);
    });

    it('patches the city material and the shadow pass to place the instances', () => {
      const sh = {
        uniforms: {} as Record<string, unknown>,
        vertexShader: THREE.ShaderLib.physical.vertexShader,
        fragmentShader: THREE.ShaderLib.physical.fragmentShader,
      } as unknown as THREE.WebGLProgramParametersWithUniforms;
      M_FABRIC.onBeforeCompile(sh, null as unknown as THREE.WebGLRenderer);
      expect(sh.vertexShader).toContain('transformed = position + aFrac * iSize.xyz;');
      // WebGL's 16 attribute slots: three's position, normal, uv, color and instanceMatrix (4), plus what the body declares
      const declared = [...sh.vertexShader.matchAll(/^\s*attribute\s+(\w+)\s+(\w+);/gm)].map((m) => m[2]);
      expect(declared.sort()).toEqual(['aCell', 'aFrac', 'aInfo', 'aTile', 'iSize', 'iStyle']);
      const slots = 4 + 4 + declared.length;
      expect(slots).toBeLessThanOrEqual(16);
      expect(sh.vertexShader.indexOf('vCell = vec4(fCol')).toBeLessThan(sh.vertexShader.indexOf('#include <project_vertex>'));
      expect(sh.vertexShader.indexOf('vUvM = uv;')).toBeLessThan(sh.vertexShader.indexOf('vUvM = abs(fN.y)'));
      expect(sh.uniforms.uAtlasA).toBeTruthy();
      const dh = { uniforms: {}, vertexShader: THREE.ShaderLib.depth.vertexShader, fragmentShader: THREE.ShaderLib.depth.fragmentShader } as unknown as THREE.WebGLProgramParametersWithUniforms;
      M_FABRIC_DEPTH.onBeforeCompile(dh, null as unknown as THREE.WebGLRenderer);
      expect(dh.vertexShader).toContain('transformed = position + aFrac * iSize.xyz;');
    });

    it('draws one instanced mesh per tile, near or far by distance, shadows from the shells', () => {
      const x = fabric(tracks[0], { shadows: true, preset: PRESETS.medium, renderer: null });
      expect(x).toHaveLength(1);
      const kids = x[0].object.children;
      const near = kids.filter((c) => c.name.endsWith('-near')) as THREE.InstancedMesh[];
      const far = kids.filter((c) => c.name.endsWith('-far')) as THREE.InstancedMesh[];
      const shadow = kids.filter((c) => c.name.endsWith('-shadow')) as THREE.InstancedMesh[];
      const churches = kids.find((c) => c.name === 'madrid-fabric-churches') as THREE.Mesh;
      expect(near.length).toBe(far.length);
      expect(near.length).toBeLessThanOrEqual(16);
      expect(near.reduce((s, m) => s + m.count, 0)).toBe(L.buildings.length);
      for (const m of shadow) {
        expect(m.layers.mask).toBe(1 << 7);
        expect(m.castShadow).toBe(true);
        expect(m.customDepthMaterial).toBe(M_FABRIC_DEPTH);
      }
      // churches and turrets: one merged mesh, about 200 triangles a church
      const tris = churches.geometry.getAttribute('position').count / 3;
      expect(tris).toBeGreaterThan(14 * 150);
      expect(tris).toBeLessThan(14 * 300 + 40 * 40);
      const cam = new THREE.PerspectiveCamera();
      const at = (px: number, pz: number) => { cam.position.set(px, 60, pz); cam.updateMatrixWorld(); x[0].update!(0, atmosphereFor(), cam); };
      // on the Gran Paseo: the tiles round the camera near, the rest far; never both
      at(0, -400);
      const shown = near.filter((m) => m.visible).length;
      expect(shown).toBeGreaterThan(0);
      expect(shown).toBeLessThan(near.length);
      near.forEach((m, i) => expect(m.visible).toBe(!far[i].visible));
      // far away everything is a shell
      at(0, -6000);
      expect(near.some((m) => m.visible)).toBe(false);
      // the shadow copy holds only the shells in reach of the sun's 120 m shadow box
      expect(shadow).toHaveLength(1);
      expect(shadow[0].visible).toBe(false);
      const scene = new THREE.Scene();
      const sun = new THREE.DirectionalLight();
      sun.castShadow = true;
      Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 600 });
      sun.target.position.set(0, 50, -400);
      sun.position.set(150, 250, -350);
      scene.add(sun, sun.target, x[0].object);
      at(0, -400);
      const held = shadow[0].count;
      expect(held).toBeGreaterThan(10);
      expect(held).toBeLessThan(L.buildings.length / 5);
      expect(shadow[0].visible).toBe(true);
      scene.remove(x[0].object);
      x[0].setShadows!(false);
      expect(shadow.every((m) => !m.visible)).toBe(true);
      expect(churches.castShadow).toBe(false);
      x[0].dispose();
    });
  });

  // Madrid's nature (P4): the five tree kinds, `pick`'s zones and clearances, the trees' draw calls on
  // Medium along both routes, and the two ponds.
  describe('P4 nature: trees and ponds', () => {
    // the water paints a few canvas textures; a canvas that takes every call and draws nothing will do
    const paint: unknown = new Proxy({}, {
      get: (_o, key) => key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
        : key === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
        : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
        : () => {},
      set: () => true,
    });

    const tracks = [new Track(ROUTES['madrid-paseo']()), new Track(ROUTES['madrid-anillo']())];

    /** Distance from (x, z) to a track's centre line (its 2 m samples as a polyline). */
    function centreDist(t: Track, x: number, z: number) {
      let best = Infinity;
      t.forEachSampleNear(x, z, 40, (i) => {
        for (const j of [i - 1, i]) {
          const a = t.closed ? (j + t.n) % t.n : j;
          if (a < 0 || (!t.closed && a + 1 >= t.n)) continue;
          const b = (a + 1) % t.n;
          const ax = t.x[a], az = t.z[a], dx = t.x[b] - ax, dz = t.z[b] - az, l2 = dx * dx + dz * dz;
          const f = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
          best = Math.min(best, Math.hypot(x - ax - dx * f, z - az - dz * f));
        }
      });
      return best;
    }

    function slopeAt(x: number, z: number) {
      const h = madridHeight(x, z), e = 1.6;
      return Math.hypot(madridHeight(x + e, z) - h, madridHeight(x, z + e) - h) / e;
    }

    it('has six kinds with shapes at the designed triangle counts', () => {
      expect(SCENERY_KINDS).toEqual(['plane', 'poplar', 'grove', 'pine', 'shrub', 'rock']);
      expect(scenery.kinds.length).toBeLessThanOrEqual(6);
      const tris: Record<string, [number, number]> = { plane: [340, 64], poplar: [296, 44], grove: [320, 40], pine: [472, 50] };
      const c = new THREE.Color();
      for (const k of SCENERY_KINDS) {
        for (const lod of [0, 1]) {
          const g = madridTree(k, lod);
          if (tris[k]) expect(g.getAttribute('position').count / 3, `${k} LOD${lod}`).toBe(tris[k][lod]);
          else expect(g.getAttribute('position').count / 3, `${k} LOD${lod}`).toBeLessThanOrEqual(lod ? 60 : 200);
          expect(g.getAttribute('color')).toBeTruthy();
          expect(g.getAttribute('aSway')).toBeTruthy();
          g.computeBoundingBox();
          const bb = g.boundingBox!;
          // the kit's footprint radius is the canopy's, within a metre (the stone pine's crown leans)
          expect(Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z), k).toBeLessThan(scenery.radius[k] + 1);
          g.dispose();
        }
        for (const t of [0, 0.5, 0.99]) {
          madridColour(k, t, c);
          expect(Math.min(c.r, c.g, c.b)).toBeGreaterThan(0.7);
          expect(Math.max(c.r, c.g, c.b)).toBeLessThan(1.25);
        }
        expect(scenery.bands[k].length).toBeGreaterThan(0);
      }
    });

    it('never grows within 14 m of either route\'s centre line (4 m grid near both routes)', () => {
      const seen = new Set<string>();
      let tested = 0;
      for (const t of tracks) {
        for (let i = 0; i < t.n; i += 2) {
          for (let gx = Math.floor((t.x[i] - 24) / 4); gx <= Math.ceil((t.x[i] + 24) / 4); gx++) {
            for (let gz = Math.floor((t.z[i] - 24) / 4); gz <= Math.ceil((t.z[i] + 24) / 4); gz++) {
              const k = `${gx},${gz}`;
              if (seen.has(k)) continue;
              seen.add(k);
              const x = gx * 4, z = gz * 4;
              const d = Math.min(centreDist(tracks[0], x, z), centreDist(tracks[1], x, z));
              if (d >= ROUTE_CLEAR) continue;
              tested++;
              const h = madridHeight(x, z);
              // the most willing pick (r 0) on the land's own biome and on every biome that grows trees
              for (const biome of [biomeAt(x, z), 'avenue', 'park', 'garden', 'terrace', 'dehesa', 'beach', 'plaza']) {
                expect(scenery.pick(biome, x, z, h, 0, 0), `${biome} at ${x}, ${z} (${d.toFixed(1)} m)`).toBeNull();
              }
            }
          }
        }
      }
      expect(tested).toBeGreaterThan(5000);
    });

    it('grows ATMOSPHERE 3.2\'s tree counts per zone at density 1 (within 10 %)', () => {
      // the world's scatter grid (6.5 m cells near either route, 14 m beyond), each cell's chance from
      // pick (its largest r that still grows), the engine's corridor and glide clearance for both routes
      const expected: Record<string, number> = {};
      const Q = { d: [0, 0], s: [0, 0] };
      for (const [band, cell] of [[0, 6.5], [1, 14]] as const) {
        for (let gx = Math.floor(-2400 / cell); gx <= Math.ceil(1100 / cell); gx++) {
          for (let gz = Math.floor(-1000 / cell); gz <= Math.ceil(1600 / cell); gz++) {
            const x = (gx + 0.15 + hash2(gx * 3 + band, gz * 5) * 0.7) * cell, z = (gz + 0.15 + hash2(gz * 7 + 11, gx * 13 + band) * 0.7) * cell;
            const zone = zoneAt(x, z);
            if (!zone) continue;
            const q = routeIndex().query(x, z, Q);
            if ((Math.min(q.d[0], q.d[1]) < NEAR) !== (band === 0)) continue;
            const h = madridHeight(x, z), slope = slopeAt(x, z), biome = biomeAt(x, z);
            const kind = scenery.pick(biome, x, z, h, slope, 0);
            if (!kind) continue;
            let lo = 0, hi = 1;
            for (let k = 0; k < 12; k++) {
              const m = (lo + hi) / 2;
              if (scenery.pick(biome, x, z, h, slope, m)) lo = m; else hi = m;
            }
            const radius = scenery.radius[kind] * scenery.scale(kind, hash2(gx * 101, gz * 7 + 3), band === 1);
            if (tracks.some((t) => itemClearance(t, { x, z, radius }) < 4.5)) continue;
            expected[zone] = (expected[zone] ?? 0) + lo;
          }
        }
      }
      const want: [string[], number][] = [
        [['alameda-west', 'alameda-north'], 241], [['alameda-groves'], 146], [['espana'], 45],
        [['cuesta'], 188], [['pine-walk'], 133], [['casa-de-campo'], 1112],
      ];
      for (const [ids, n] of want) {
        const got = ids.reduce((a, id) => a + (expected[id] ?? 0), 0);
        expect(got, ids.join(' + ')).toBeGreaterThan(n * 0.9);
        expect(got, ids.join(' + ')).toBeLessThan(n * 1.1);
      }
    }, 30000);

    it('keeps the trees to 26 calls at p95 and 34 at most on Medium along both routes', () => {
      const preset = PRESETS.medium;
      const maxDist = preset.sceneryDistance;
      const half = Math.atan(Math.tan(Math.PI / 6) * 16 / 9); // the race camera: 60 degrees tall, 16:9
      const geoR: Record<string, number> = {};
      for (const k of SCENERY_KINDS) {
        const g = madridTree(k, 0);
        g.computeBoundingSphere();
        geoR[k] = g.boundingSphere!.radius + g.boundingSphere!.center.length();
        g.dispose();
      }
      const calls: number[] = [];
      for (const t of tracks) {
        const items = placeScenery(t, Math.min(1, preset.scenery));
        // buildScenery's cells: 160 m near, 400 m far; one instanced mesh per kind per cell
        const cells = new Map<string, SceneryItem[]>();
        for (const it of items) {
          const size = it.far ? 400 : 160;
          const key = `${it.far ? 'f' : 'n'}${Math.floor(it.x / size)},${Math.floor(it.z / size)}`;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key)!.push(it);
        }
        // each mesh: its own bounding circle and its cell's centre and show distance
        const meshes: { cx: number; cz: number; r: number; ccx: number; ccz: number; lim: number }[] = [];
        for (const [key, list] of cells) {
          const far = key[0] === 'f';
          let cx = 0, cz = 0, cr = 0;
          for (const it of list) { cx += it.x; cz += it.z; }
          cx /= list.length; cz /= list.length;
          for (const it of list) cr = Math.max(cr, Math.hypot(it.x - cx, it.z - cz) + it.radius);
          const lim = (far ? maxDist : Math.min(maxDist, 900)) + cr;
          for (const kind of SCENERY_KINDS) {
            const mine = list.filter((it) => it.kind === kind);
            if (!mine.length) continue;
            let mx = 0, mz = 0, r = 0;
            for (const it of mine) { mx += it.x; mz += it.z; }
            mx /= mine.length; mz /= mine.length;
            for (const it of mine) r = Math.max(r, Math.hypot(it.x - mx, it.z - mz) + geoR[kind] * it.scale * it.stretch);
            meshes.push({ cx: mx, cz: mz, r, ccx: cx, ccz: cz, lim });
          }
        }
        for (let s = 0; s < t.length; s += 25) {
          const i = Math.min(t.n - 1, Math.round(s / t.ds));
          const hx = t.tx[i], hz = t.tz[i], px = t.x[i] - hx * 7, pz = t.z[i] - hz * 7;
          let n = 0;
          for (const m of meshes) {
            // the cell is shown within the scenery distance, and the frustum keeps the mesh's sphere
            if (Math.hypot(m.ccx - px, m.ccz - pz) >= m.lim) continue;
            const dx = m.cx - px, dz = m.cz - pz, d = Math.hypot(dx, dz);
            if (d > m.r) {
              const ang = Math.acos(Math.max(-1, Math.min(1, (dx * hx + dz * hz) / d)));
              if (ang > half + Math.asin(Math.min(1, m.r / d))) continue;
            }
            n++;
          }
          calls.push(n);
        }
      }
      calls.sort((a, b) => a - b);
      const p95 = calls[Math.floor(calls.length * 0.95)], max = calls[calls.length - 1];
      expect(p95).toBeLessThanOrEqual(26);
      expect(max).toBeLessThanOrEqual(34);
    }, 30000);

    it('draws both ponds on their outlines at their levels, under the banks', () => {
      vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });
      const ctx = { shadows: false, preset: PRESETS.medium, renderer: null } as unknown as ExtrasContext;
      const extras = ponds(tracks[0], ctx);
      expect(extras.length).toBe(2);
      for (const [k, body] of WATERS.entries()) {
        const mesh = extras[k].object as THREE.Mesh;
        expect(mesh.position.y).toBe(body.level);
        const { geo, cx, cz } = pondShape(body);
        const p = geo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
          expect(Math.abs(p.getY(i))).toBeLessThan(1e-6);
          const x = cx + p.getX(i), z = cz + p.getZ(i);
          // the outline is just past the ellipses, where the bank stands above the water
          const d = Math.min(...body.ellipses!.map((l) => Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz)));
          if (i > 0) expect(d).toBeGreaterThan(0.97);
          expect(d).toBeLessThan(1.04);
          if (d > 1) expect(madridHeight(x, z)).toBeGreaterThanOrEqual(body.level);
        }
        // the water covers the middle of every lobe
        for (const l of body.ellipses!) expect(madridHeight(l.x, l.z)).toBeLessThan(body.level);
        geo.dispose();
        // hidden beyond twice the scenery distance (1,300 m on Medium)
        const cam = new THREE.PerspectiveCamera();
        cam.position.set(cx + 1200, 60, cz); cam.updateMatrixWorld();
        extras[k].update!(0, atmosphereFor(), cam);
        expect(mesh.visible).toBe(true);
        cam.position.set(cx, 60, cz - 1500); cam.updateMatrixWorld();
        extras[k].update!(0, atmosphereFor(), cam);
        expect(mesh.visible).toBe(false);
      }
      for (const e of extras) e.dispose();
      vi.unstubAllGlobals();
    });
  });

  // Madrid's furniture, lamps, crowds and tribunas (P4 props): every lamp post and bollard on CITY.md
  // 8.2's rule, the 12 crowd groups and their 480 figures clear of both corridors, nothing dropped by
  // the placer on either route, and the art's draws.
  describe('P4 props: furniture, lamps, crowds and tribunas', () => {
    const tracks = ['madrid-paseo', 'madrid-anillo'].map((id) => new Track(ROUTES[id]()));
    const fixed = furnitureFixed(tracks[0]);
    const edge = (x: number, z: number) => Math.min(...tracks.map((t) => corridorDistance(t, x, z)));
    const glide = (x: number, z: number) => Math.min(...tracks.map((t) => glideDistance(t, x, z)));

    it('lays out every kind of Tier 1 furniture', () => {
      const count = (k: string) => fixed.filter((p) => p.kind === k).length;
      expect(count('lamp-baculo')).toBeGreaterThan(120);
      expect(count('lamp-villa')).toBeGreaterThan(80);
      expect(count('lamp-baliza')).toBeGreaterThan(30);
      expect(count('bollard')).toBeGreaterThan(40);
      expect(count('bench') + count('bin') + count('planter')).toBeGreaterThan(120);
      expect(count('kiosk')).toBe(14); // two a plaza, and two under the boulevard's trees
      expect(count('avenue-plane')).toBeGreaterThan(50);
      expect(count('basin')).toBe(2);
      expect(count('metro')).toBe(6);
      expect(count('shelter')).toBe(8);
      expect(count('pennant')).toBeGreaterThan(40);
      expect(count('tribuna')).toBe(9);
      for (const p of fixed) expect(FURNITURE_SIZES[p.kind], p.kind).toBeDefined();
      expect(count('church')).toBe(14);
    });

    it('stands every lamp post and bollard on CITY.md 8.2\'s rule (each one tested)', () => {
      const posts = fixed.filter((p) => POST_KINDS.has(p.kind));
      expect(posts.length).toBeGreaterThan(300);
      let ring = 0;
      for (const p of posts) {
        const d = edge(p.x, p.z);
        const where = `${p.kind} at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}): ${d.toFixed(3)} m`;
        // never nearer either route's corridor than the edge + 4.6 m (14.2 m from either centre line)
        expect(d, where).toBeGreaterThanOrEqual(4.6);
        // a road's posts stand on that line; the plaza rings (the Diosa's island at r 28 and its
        // pavement at r 64, the globe at r 20) stand further out
        const rD = Math.hypot(p.x - LM.diosa.x, p.z - LM.diosa.z), rG = Math.hypot(p.x - LM.globo.x, p.z - LM.globo.z);
        const onRing = p.kind === 'lamp-villa' && (Math.abs(rD - 28) < 0.01 || Math.abs(rD - 64) < 0.01 || Math.abs(rG - 20) < 0.01);
        if (onRing) ring++;
        else expect(d, where).toBeLessThanOrEqual(4.7);
        // never within 12.6 m of a glide line (the placer's band needs 13.2 for a 0.1 m post)
        expect(glide(p.x, p.z), where).toBeGreaterThanOrEqual(12.6);
        // the Báculo's 0.6 m bracket keeps 4.0 m
        if (p.kind === 'lamp-baculo') expect(d - 0.6, where).toBeGreaterThanOrEqual(4.0 - 1e-9);
      }
      expect(ring).toBeGreaterThanOrEqual(16);
    });

    it('has 12 crowd groups and 480 figures, every one 4 m clear of both corridors but the Puente deck', () => {
      const groups = crowdGroups();
      expect(groups.length).toBe(12);
      expect(groups.reduce((n, g) => n + g.figures, 0)).toBe(480);
      let figures = 0;
      for (const g of groups) {
        const mine = g.props.flatMap((p) => figuresOf(p));
        expect(mine.length, g.name).toBe(g.figures);
        figures += mine.length;
        if (g.name === 'Puente deck') continue;
        for (const [x, z] of mine) expect(edge(x, z) - 0.35, `${g.name} (${x.toFixed(1)}, ${z.toFixed(1)})`).toBeGreaterThanOrEqual(4);
      }
      expect(figures).toBe(480);
      const crowdProps = fixed.filter((p) => CROWD_KINDS.has(p.kind));
      expect(crowdProps.reduce((n, p) => n + figuresOf(p).length, 0)).toBe(480);
    });

    it('keeps every piece on both routes: nothing dropped by the placer, all 4 m from both corridors and glide bands', () => {
      for (const t of tracks) {
        const items = placeProps(t).filter((p) => !CHECK_KINDS.has(p.kind));
        expect(items.length, t.def.id).toBe(fixed.length);
        for (const p of items) {
          if (p.arch) continue;
          for (const u of tracks) expect(itemClearance(u, p), `${p.kind} at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) on ${u.def.id}`).toBeGreaterThanOrEqual(SCENERY_CLEARANCE);
        }
      }
    });

    it('draws everything instanced in ten draws, skipping the check-only kinds', () => {
      const items = placeProps(tracks[0]);
      const build = buildProps(items, true);
      const all = build.group.children as THREE.InstancedMesh[];
      // the main pass's meshes, and the shadow-only copies (the lamps, tribunas and trees in reach of the shadow box)
      const meshes = all.filter((m) => m.layers.mask === 1);
      const copies = all.filter((m) => m.layers.mask === 1 << SCENERY_SHADOW_LAYER);
      expect(meshes.length).toBeLessThanOrEqual(10);
      expect(copies.map((m) => m.name).sort()).toEqual(['madrid-props-baculo-shadow', 'madrid-props-trees-shadow', 'madrid-props-tribunas-shadow']);
      for (const m of meshes) expect(m.castShadow).toBe(false);
      for (const m of copies) expect([m.castShadow, m.count, m.visible]).toEqual([true, 0, false]);
      let tris = 0;
      for (const m of meshes) {
        expect(m).toBeInstanceOf(THREE.InstancedMesh);
        tris += (m.geometry.getAttribute('position').count / 3) * m.count;
      }
      expect(tris).toBeLessThan(90000);
      // the boulevard's trees: the scenery's plane (LOD0), its swaying material, one per tree
      const trees = meshes.find((m) => m.name.endsWith('trees'))!;
      expect(trees.count).toBe(items.filter((p) => p.kind === 'avenue-plane').length);
      expect(trees.geometry.getAttribute('aSway')).toBeDefined();
      expect(trees.count * trees.geometry.getAttribute('position').count / 3).toBeLessThan(26000);
      const crowd = meshes.find((m) => m.name.endsWith('crowd'))!;
      const pennants = items.filter((p) => p.kind === 'pennant').length;
      expect(crowd.count).toBe(480 + pennants);
      // no check-only kind turns into instances
      expect(propInstances(items.filter((p) => CHECK_KINDS.has(p.kind) || p.kind === 'church')).length).toBe(0);
      // once the camera is known, each draw holds just the instances within the scenery distance
      const full = meshes.map((m) => m.count);
      Object.assign(madridView, { seen: true, sceneryDistance: 650 });
      madridView.pos.set(-2, 60, -1526);
      build.update(0, 0);
      const near = meshes.map((m) => m.count);
      near.forEach((n, i) => expect(n).toBeLessThanOrEqual(full[i]));
      expect(near.reduce((a, b) => a + b, 0)).toBeLessThan(full.reduce((a, b) => a + b, 0) * 0.7);
      expect(meshes.filter((m) => m.visible).length).toBeGreaterThan(3);
      madridView.pos.set(4000, 60, 4000);
      build.update(0, 0);
      expect(meshes.every((m) => !m.visible && m.count === 0)).toBe(true);
      madridView.seen = false;
      build.dispose();
    });

    it('stands nothing inside the fabric\'s buildings', () => {
      for (const p of fixed) if (p.kind !== 'church') expect(fabricOccupied(p.x, p.z, p.kind === 'crowd-deck' ? 0 : FURNITURE_SIZES[p.kind].radius), `${p.kind} at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`).toBe(false);
    });

    it('dresses the Paseo from the grid to La Caldera: level rows of planes, clear of the roads, R1\'s flight and the buildings', () => {
      const trees = fixed.filter((p) => p.kind === 'avenue-plane');
      const paseo = tracks[0];
      const zones = tracks.map((t) => rampFlightZones(t.def));
      let rowed = 0;
      for (const p of trees) {
        const where = `plane at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`;
        const r = FURNITURE_SIZES['avenue-plane'].radius * (p.scale ?? 1);
        // under 10 m (so the 12.6 m glide rule holds, not the tall props' 28.6 m), crowns 4 m off both corridors
        expect(FURNITURE_SIZES['avenue-plane'].height * (p.scale ?? 1), where).toBeLessThan(10);
        expect(edge(p.x, p.z) - r, where).toBeGreaterThanOrEqual(4.5);
        expect(glide(p.x, p.z) - r, where).toBeGreaterThanOrEqual(12.6);
        // never beside a ramp's flight (R1 flies s 255-375 under the sky-bridge, the Anillo's z -1531 to
        // -1411): 10 m spare along the road
        tracks.forEach((t, k) => {
          const i = t.nearestGlobal(p.x, p.z);
          if (Math.hypot(t.x[i] - p.x, t.z[i] - p.z) > 40) return;
          for (const zn of zones[k]) expect(i * t.ds > zn.from - 10 && i * t.ds < zn.to + 10, `${where} beside ${t.def.id}'s flight at ${zn.from}`).toBe(false);
        });
        // not in a building, a church or a landmark
        expect(fabricOccupied(p.x, p.z, r), where).toBe(false);
        for (const c of checkProps()) {
          if (c.arch || c.underGlide) continue;
          expect(Math.hypot(c.x - p.x, c.z - p.z), `${where} in ${c.kind}`).toBeGreaterThan((c.radius ?? CHECK_SIZES[c.kind].radius) + r);
        }
        // the trunks stand on the rows: 24 m out on the tower plazas, 18.6 m south of them
        const i = paseo.nearestGlobal(p.x, p.z);
        const d = Math.hypot(paseo.x[i] - p.x, paseo.z[i] - p.z);
        if (Math.abs(d - 24) < 0.6 || Math.abs(d - 18.6) < 0.6) rowed++;
      }
      expect(trees.length).toBeGreaterThan(50);
      expect(rowed).toBe(trees.length);
      // both sides of every stretch, from the tower plazas to the last 200 m before La Caldera's gate
      for (const [s0, s1, min] of [[60, 250, 9], [455, 490, 2], [690, 840, 10]]) {
        for (const side of [-1, 1]) {
          const n = trees.filter((p) => {
            const i = paseo.nearestGlobal(p.x, p.z);
            const s = i * paseo.ds, lat = (p.x - paseo.x[i]) * paseo.rx[i] + (p.z - paseo.z[i]) * paseo.rz[i];
            return s >= s0 && s <= s1 && Math.sign(lat) === side;
          }).length;
          expect(n, `s ${s0}-${s1} side ${side}`).toBeGreaterThanOrEqual(min);
        }
      }
      // two fountains' basins on the tower plazas, and their jets in the basins (visual only)
      const basins = fixed.filter((p) => p.kind === 'basin');
      expect(basins.length).toBe(2);
      const jets = jetList((x, z) => land.height(x, z), false).filter((j) => j.site === 'paseo');
      for (const j of jets) {
        const b = basins.find((q) => Math.hypot(q.x - j.x, q.z - j.z) < 4)!;
        expect(b, `jet at ${j.x.toFixed(1)}, ${j.z.toFixed(1)}`).toBeDefined();
        expect(Math.hypot(j.x + j.dx * j.reach - b.x, j.z + j.dz * j.reach - b.z)).toBeLessThan(3.9);
      }
    });

    it('letters nothing', () => {
      for (const f of ['src/cities/madrid/art/props.ts', 'src/cities/madrid/furniture.ts']) {
        const src = readFileSync(f, 'utf8');
        expect(src).not.toMatch(/fillText|strokeText/);
      }
    });
  });

  // Madrid's horizon ring and effects (P4 sky): the ring's size, draw and colours (CITY.md 10.3),
  // the jets and night billboards (10.6), kept out of every collision list and off the roads.
  //
  describe('P4 horizon ring and effects', () => {
    const tracks = Object.values(ROUTES).map((r) => new Track(r()));
    const calm = { t: 0, wet: 0, rain: 0, cloud: 0, fog: 0 };
    const keys = cityKeys(SKY_KEYS);

    function drawn(extras: CityExtra[]) {
      let draws = 0, tris = 0;
      for (const x of extras) x.object.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        draws++;
        const g = m.geometry as THREE.InstancedBufferGeometry;
        const t = (g.index ? g.index.count : g.attributes.position.count) / 3;
        tris += t * (g.isInstancedBufferGeometry ? g.instanceCount : 1);
      });
      return { draws, tris };
    }

    /** Lateral distance from (x, z) to a route's corridor edge (negative inside it). */
    function corridorGap(t: Track, x: number, z: number) {
      const i = t.nearestGlobal(x, z);
      const p = t.project(x, z, i);
      return Math.abs(p.lat) - (t.halfW[i] + t.shoulder);
    }

    it('builds the ring as 128 quads, 256 triangles, one draw on every preset', () => {
      const g = ringGeometry();
      expect(RING_QUADS).toBe(128);
      expect(g.index!.count / 3).toBe(256);
      for (const p of Object.values(PRESETS)) {
        const ex = horizon(tracks[1], { shadows: false, preset: p, renderer: null });
        expect(drawn(ex)).toEqual({ draws: 1, tris: 256 });
        const m = ex[0].object as THREE.Mesh;
        const mat = m.material as THREE.ShaderMaterial;
        expect(m.renderOrder).toBe(-8);
        expect(mat.depthTest).toBe(true);
        expect(mat.depthWrite).toBe(false);
        expect(mat.fog).toBe(false);
        ex.forEach((x) => x.dispose());
      }
    });

    it('puts each top at crest + 2.5 deg (at least) and the foot at -3 deg, round the camera at 0.94 far', () => {
      const g = ringGeometry();
      const pos = g.attributes.position;
      for (let j = 0; j <= RING_QUADS; j++) {
        const b = (j / RING_QUADS) * 360;
        const foot = Math.atan(pos.getY(j * 2)) * 180 / Math.PI, top = Math.atan(pos.getY(j * 2 + 1)) * 180 / Math.PI;
        expect(foot).toBeCloseTo(-3, 5);
        expect(top).toBeGreaterThanOrEqual(ringCrest(b) + RING_CREST.over - 1e-3);
        // no higher than the highest crest over the column's two quads
        let span = -90;
        for (let q = b - 360 / RING_QUADS; q <= b + 360 / RING_QUADS; q += 0.25) span = Math.max(span, ringCrest(q));
        expect(top).toBeLessThanOrEqual(span + RING_CREST.over + 1e-3);
        expect(Math.hypot(pos.getX(j * 2), pos.getZ(j * 2))).toBeCloseTo(1, 6);
      }
      const ex = horizon(tracks[1], { shadows: false, preset: PRESETS.medium, renderer: null });
      const cam = new THREE.PerspectiveCamera(60, 1.6, 0.5, 3600);
      cam.position.set(-280, 60, -1200);
      cam.updateMatrixWorld();
      const atm = evaluate(createAtmosphere(), 17.9, calm, GOLDEN_YAW, 0.2, keys);
      ex[0].update!(0, atm, cam);
      expect(ex[0].object.position.toArray()).toEqual([-280, 60, -1200]);
      expect(ex[0].object.scale.x).toBeCloseTo(RING_FAR * 3600, 6);
    });

    it('follows the crest table, with the Sierra at 5.5-9 deg from bearing 299 to 34', () => {
      expect(ringCrest(90)).toBeGreaterThan(1.2);
      expect(ringCrest(90)).toBeLessThan(2.2);
      expect(ringCrest(200)).toBeCloseTo(1.6, 0);
      expect(ringCrest(180)).toBeLessThan(1.2);
      expect(ringCrest(270)).toBeGreaterThan(1.5);
      expect(ringCrest(270)).toBeLessThan(3);
      let lo = 99, hi = -99;
      for (let b = 309; b <= 384; b += 0.5) { lo = Math.min(lo, ringCrest(b)); hi = Math.max(hi, ringCrest(b)); }
      expect(lo).toBeGreaterThanOrEqual(5.5 - 1e-9);
      expect(hi).toBeLessThanOrEqual(9 + 1e-9);
      expect(hi).toBeGreaterThan(8.3);
      expect(sierraMask(120)).toBe(0);
      expect(sierraMask(346)).toBe(1);
    });

    it('paints the strip: land under the crest, snow on the Sierra top only, nothing above', () => {
      const w = 512, h = 128;
      const d = paintStrip(w, h);
      const at = (b: number, r: number) => ((r * w + Math.floor((b / 360) * w)) * 4);
      expect(d[at(90, 2) + 3]).toBe(255); // land at the foot
      expect(d[at(90, h - 2) + 3]).toBe(0); // sky above
      let snowN = 0, snowS = 0;
      for (let r = 0; r < h; r++) { snowN += d[at(346, r)]; snowS += d[at(180, r)]; }
      expect(snowN).toBeGreaterThan(0);
      expect(snowS).toBe(0);
    });

    it('colours the ring per 10.3: #8a8070 at 0.25 by day, #4a3e5e at 0.35 at dusk, #141428 at 0.35 at night', () => {
      const c = new THREE.Color();
      const sunY = (h: number) => evaluate(createAtmosphere(), h, calm, GOLDEN_YAW, 0.2, keys).sunDir.y;
      expect(ringTone(sunY(12.5), c)).toBeCloseTo(0.25, 6);
      expect(c.getHexString()).toBe('8a8070');
      expect(ringTone(sunY(17.9), c)).toBeCloseTo(0.25, 6);
      expect(c.getHexString()).toBe('8a8070');
      expect(ringTone(Math.sin(-2 * Math.PI / 180), c)).toBeCloseTo(0.35, 6);
      expect(c.getHexString()).toBe('4a3e5e');
      expect(ringTone(sunY(22), c)).toBeCloseTo(0.35, 6);
      expect(c.getHexString()).toBe('141428');
    });

    it('builds about 170 jets of 48 triangles in one draw, fewer on Low, and the billboards in one', () => {
      const all = jetList((x, z) => land.height(x, z), false);
      expect(JET_TRIS).toBe(48);
      expect(all.length).toBe(169);
      expect(jetGeometry(all).index!.count / 3).toBe(169 * 48);
      const counts = (s: string) => all.filter((j) => j.site === s).length;
      expect([counts('curtain'), counts('beach'), counts('diosa'), counts('jinetes'), counts('glorieta'), counts('columna'), counts('paseo')]).toEqual([40, 84, 9, 6, 12, 4, 14]);
      expect(jetList((x, z) => land.height(x, z), true).length).toBe(139);
      for (const p of Object.values(PRESETS)) {
        const ex = fx(tracks[0], { shadows: false, preset: p, renderer: null });
        const meshes: THREE.Mesh[] = [];
        ex.forEach((x) => x.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); }));
        expect(meshes.length).toBe(2); // jets 1 + night billboards 1
        expect(ex.every((x) => !x.bands || x.bands.length === 0)).toBe(true);
        ex.forEach((x) => x.dispose());
      }
    });

    it('draws just the fountains within the scenery distance', () => {
      const all = jetList((x, z) => land.height(x, z), false);
      const runs = jetRuns(all);
      expect(runs.map((r) => r.site)).toEqual(['curtain', 'beach', 'diosa', 'jinetes', 'glorieta', 'columna', 'paseo']);
      expect(runs.reduce((n, r) => n + r.count, 0)).toBe(all.length * JET_TRIS * 3);
      const [jets] = fx(tracks[0], { shadows: false, preset: PRESETS.medium, renderer: null });
      const mesh = jets.object as THREE.Mesh;
      const cam = new THREE.PerspectiveCamera();
      const at = (x: number, z: number) => { cam.position.set(x, 60, z); cam.updateMatrixWorld(); jets.update!(0, createAtmosphere(), cam); };
      // at the grid: the Glorieta's and the boulevard's fountains, not the promenade's or the Diosa's
      at(-2, -1526);
      const paseo = runs[6];
      expect(mesh.visible).toBe(true);
      expect(mesh.geometry.drawRange.start).toBeGreaterThanOrEqual(runs[4].start);
      expect(mesh.geometry.drawRange.start + mesh.geometry.drawRange.count).toBe(paseo.start + paseo.count);
      // on the promenade: its curtain and beach
      at(-1420, 300);
      expect(mesh.geometry.drawRange.start).toBe(0);
      expect(mesh.geometry.drawRange.count).toBeLessThan(runs[2].start + runs[2].count);
      // out on the meseta: none
      at(3000, 3000);
      expect(mesh.visible).toBe(false);
      jets.dispose();
    });

    it('keeps the jets out of every collision list and off both roads', () => {
      const kinds = new Set<string>();
      for (const t of tracks) {
        for (const f of [...checkProps(), ...furnitureFixed(t)]) kinds.add(f.kind);
        for (const w of furnitureWants(t)) kinds.add(w.kind);
      }
      for (const k of kinds) expect(k).not.toMatch(/jet|fountain|surtidor/);
      for (const k of CHECK_KINDS) expect(k).not.toMatch(/jet|fountain|surtidor/);
      const jets = jetList((x, z) => land.height(x, z), false);
      for (const t of tracks) for (const j of jets) {
        // nozzle and landing at least 2 m beyond the corridor edge (the curtain stands beside the promenade)
        const gap = Math.min(corridorGap(t, j.x, j.z), corridorGap(t, j.x + j.dx * j.reach, j.z + j.dz * j.reach));
        const i = t.nearestGlobal(j.x, j.z);
        const near = Math.hypot(t.x[i] - j.x, t.z[i] - j.z);
        // the Columna's fountains stand on the lid, 8 m over the sprint's underpass
        if (near < 60 && j.y - t.y[i] < 5) expect(gap, `${j.site} at ${j.x.toFixed(0)}, ${j.z.toFixed(0)} on ${t.def.id}`).toBeGreaterThan(2);
      }
    });

    it('lights lamps, beacons and the Puente globes only at night, without allocating per frame', () => {
      const lamps = [
        { kind: 'lamp-villa', x: 0, z: 0, y: 44, rot: 0 }, { kind: 'lamp-baculo', x: 10, z: 0, y: 44, rot: Math.PI / 2 },
        { kind: 'lamp-baliza', x: 20, z: 0, y: 7, rot: 0 }, { kind: 'bench', x: 30, z: 0, rot: 0 },
      ];
      const g = glowList(lamps, () => 0);
      const lampGlows = g.filter((x) => x.colour !== '#ff2a1a' && x.colour !== '#e6ecff');
      expect(lampGlows.length).toBe(LAMP_HEADS['lamp-villa'].n + 1 + 1);
      expect(g.filter((x) => x.colour === '#e6ecff').length).toBe(18);
      expect(g.filter((x) => x.flash).length).toBe(8);
      const baculo = lampGlows[3];
      expect(baculo.x).toBeCloseTo(10.6, 6);
      expect(baculo.y).toBeCloseTo(44 + 8.8, 6);

      const ex = [...fx(tracks[1], { shadows: false, preset: PRESETS.medium, renderer: null }),
        ...horizon(tracks[1], { shadows: false, preset: PRESETS.medium, renderer: null })];
      const glows = ex[1].object;
      const cam = new THREE.PerspectiveCamera(60, 1.6, 0.5, 3600);
      cam.updateMatrixWorld();
      const day = evaluate(createAtmosphere(), 12.5, calm, GOLDEN_YAW, 0.2, keys);
      const night = evaluate(createAtmosphere(), 22, calm, -1.8, 0.2, keys);
      ex.forEach((x) => x.update!(1, day, cam));
      expect(glows.visible).toBe(false);
      ex.forEach((x) => x.update!(2, night, cam));
      expect(glows.visible).toBe(true);
      // the uniform objects stay the same ones frame after frame
      const before = ex.map((x) => Object.values(((x.object as THREE.Mesh).material as THREE.ShaderMaterial).uniforms).map((u) => u.value));
      for (let k = 0; k < 50; k++) ex.forEach((x) => x.update!(3 + k * 0.016, k % 2 ? day : night, cam));
      const after = ex.map((x) => Object.values(((x.object as THREE.Mesh).material as THREE.ShaderMaterial).uniforms).map((u) => u.value));
      after.forEach((vals, i) => vals.forEach((v, k) => { if (typeof v === 'object') expect(v).toBe(before[i][k]); }));
      ex.forEach((x) => x.dispose());
    });
  });
});

// ---------- P5: assembly ----------

describe('P5 assembly', () => {
  // The shared career tests count only the lead's cities, so Madrid pins its own (BUILD-BRIEF 6).
  const byId = Object.fromEntries(EVENTS.map((e) => [e.id, e]));

  it('runs the Copa del Ocaso in order, through the day after its golden-hour opener', () => {
    const cup = CHAMPIONSHIPS[0];
    expect(cup.events).toEqual(['madrid-hora-dorada', 'madrid-calima', 'madrid-tormenta', 'madrid-ultimo-sol', 'madrid-noche-caldera']);
    // the opener is the golden-hour showcase; from the second event on, no event ends before the one before it
    const ends = cup.events.slice(1).map((id) => byId[id].sweep.to);
    expect(ends).toEqual([...ends].sort((a, b) => a - b));
  });

  it('labels each event\'s weather as now', () => {
    expect(Object.fromEntries(EVENTS.map((e) => [e.id, weatherLabel(e)]))).toEqual({
      'madrid-hora-dorada': 'Clear',
      'madrid-calima': 'Low cloud',
      'madrid-tormenta': 'Storm',
      'madrid-ultimo-sol': 'Clear',
      'madrid-noche-caldera': 'Clear',
    });
  });

  it('keeps the drift zones on both routes', () => {
    const zones = (id: string) => new Track(ROUTES[id]()).zones.map((z) => [z.name, z.from, z.to]);
    expect(zones('madrid-paseo')).toEqual([
      ['Glorieta del Globo', 490, 690], ['Ronda de La Caldera', 865, 1210], ['Plaza de la Diosa', 2000, 2115],
    ]);
    expect(zones('madrid-anillo')).toEqual([
      ['Glorieta del Globo', 1195, 1390], ['Ronda de La Caldera', 1565, 1910], ['Las Esquinas del Coso', 1945, 2265],
    ]);
  });

  it('sets medal targets from the timed runs (loosely), Último Sol ending at its sunset', () => {
    for (const e of EVENTS) {
      if (e.rivals.length) {
        // a race: medals by place, the target Zenith's winning time, near the pilot's timed run
        expect(e.targets.slice(0, 3), e.id).toEqual([0, 0, 0]);
        const want = { 'madrid-hora-dorada': 95500, 'madrid-tormenta': 101500, 'madrid-noche-caldera': 217000 }[e.id]!;
        expect(Math.abs(e.targets[3] - want), e.id).toBeLessThanOrEqual(want * 0.05);
      } else {
        // bronze, silver, gold, Zenith: each better than the last (a drift's scores rise, a sunset's times fall)
        for (let k = 1; k < 4; k++) {
          if (e.type === 'drift') expect(e.targets[k], `${e.id} ${k}`).toBeGreaterThan(e.targets[k - 1]);
          else expect(e.targets[k], `${e.id} ${k}`).toBeLessThan(e.targets[k - 1]);
        }
        expect(e.targets[0]).toBeGreaterThan(0);
      }
    }
    const sol = byId['madrid-ultimo-sol'];
    expect(sol.deadline).toBe(sol.sweep.to);
    // [1.25, 1.125, 1.04, 0.97] times the pilot's 97.5 s, to the half second
    expect(sol.targets).toEqual([122000, 109500, 101500, 94500]);
  });
});
