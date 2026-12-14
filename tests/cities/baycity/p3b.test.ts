// The bay city, P3b: the waterfront and the skyline (CITY.md 7.1-7.5, 13; P3's acceptance in 15).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Track } from '../../../src/world/track';
import { CITY_BY_ID } from '../../../src/cities';
import { LM, FLIGHT_ZONES, WATERFRONT } from '../../../src/cities/baycity/places';
import { bayHeight } from '../../../src/cities/baycity/region';
import { Kit } from '../../../src/cities/baycity/art/kit';
import { Glow } from '../../../src/cities/baycity/art/glow';
import {
  waterfrontKit, clockPier, slipBridge, canalBridge, turntable, harbourLights, CAMPANILE, SLIP, CANAL, OPERATORS, HARBOUR, TRAM,
} from '../../../src/cities/baycity/art/waterfront';
import { downtownKit, downtownSites, mastKit, MAST } from '../../../src/cities/baycity/art/skyline';

const city = CITY_BY_ID.baycity;
const tracks = { fogline: new Track(city.routes['baycity-fogline']()), lantern: new Track(city.routes['baycity-lantern']()) };

/** every vertex of a kit's geometry */
function verts(k: Kit): THREE.Vector3[] {
  const p = k.build().getAttribute('position');
  const o: THREE.Vector3[] = [];
  for (let i = 0; i < p.count; i++) o.push(new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)));
  return o;
}
const within = (v: number, target: number, tol = 0.1) => Math.abs(v - target) <= target * tol;

describe('P3b waterfront and skyline', () => {
  it('holds the district triangle budgets (7.1, within 10 %)', () => {
    for (const t of [tracks.fogline, tracks.lantern]) {
      expect(within(waterfrontKit(0, t).triangles, 4400)).toBe(true);
      expect(within(waterfrontKit(1, t).triangles, 1300)).toBe(true);
    }
    const m = mastKit().triangles;
    expect(within(downtownKit(0).k.triangles + m, 2464)).toBe(true);
    expect(within(downtownKit(1).k.triangles + m, 1996)).toBe(true);
  });

  it('stands the campanile at its centre with its top at y 65.2', () => {
    const k = new Kit(); clockPier(k, 0, null);
    const tower = verts(k).filter((v) => Math.hypot(v.x - LM.campanile.x, v.z - LM.campanile.z) < 8);
    expect(Math.max(...tower.map((v) => v.y))).toBeCloseTo(65.2, 1);
    const xs = tower.filter((v) => v.y > 20 && v.y < 40).map((v) => v.x);
    expect((Math.max(...xs) + Math.min(...xs)) / 2).toBeCloseTo(CAMPANILE.x, 1);
  });

  it('puts the lights where 7.4 says, blinking as it says', () => {
    const g = new Glow();
    const k = new Kit(); clockPier(k, 0, g); harbourLights(k, 0, g);
    const lights: { x: number; y: number; z: number; period: number; on: number }[] = [];
    for (let i = 0; i < g.count; i++) lights.push({ x: g.a[i * 4], y: g.a[i * 4 + 1], z: g.a[i * 4 + 2], period: g.c[i * 4], on: g.c[i * 4 + 1] });
    const near = (x: number, z: number) => lights.find((l) => Math.hypot(l.x - x, l.z - z) < 0.5)!;
    expect(near(-600, -805)).toMatchObject({ period: 4, on: 0.5 });
    expect(near(-470, -805)).toMatchObject({ period: 6, on: 0.5 });
    expect(HARBOUR.red.x).toBe(-600);
    expect(near(CAMPANILE.x, CAMPANILE.z)).toMatchObject({ period: 2, on: 1 });
  });

  it('builds the slip drawbridge flush and level, booms raised, houses 9.0 m, nothing on the road', () => {
    for (const t of [tracks.fogline, tracks.lantern]) {
      const span = t.def.dressedSpans!.find((d) => d.dress === 'slip-bascule')!;
      const i = Math.round(((span.from + span.to) / 2) / t.ds);
      const roadY = t.y[i], hw = t.halfW[i] + t.shoulder;
      const k = new Kit(); slipBridge(k, 0, t, null);
      const v = verts(k);
      // the leaves' decks: top flush with the road (1 cm)
      const deck = v.filter((p) => p.x >= SLIP.x0 && p.x <= SLIP.x1 && Math.abs(Math.abs(p.z - t.z[i]) - 9.0) < 0.01 && p.y > roadY - 0.5 && p.y < roadY + 0.3);
      expect(deck.length).toBeGreaterThan(0);
      for (const p of deck) expect(Math.abs(p.y - roadY)).toBeLessThanOrEqual(0.01);
      // nothing inside the corridor over the road
      expect(v.filter((p) => Math.abs(p.z - t.z[i]) < hw && p.y > roadY + 0.01).length).toBe(0);
      // the girders level at +-9.3
      const gird = v.filter((p) => Math.abs(Math.abs(p.z - t.z[i]) - SLIP.girder) < 0.302 && p.x > SLIP.x0 && p.x < SLIP.x1);
      const tops = new Set(gird.filter((p) => p.y > roadY).map((p) => p.y.toFixed(3)));
      expect(tops.size).toBe(1);
      // booms raised: a vertical arm of 5.5 m at +-12.9
      const arms = v.filter((p) => Math.abs(Math.abs(p.z - t.z[i]) - SLIP.boom) < 0.1 && p.y > roadY + 6.9);
      expect(arms.length).toBeGreaterThan(0);
      expect(Math.max(...arms.map((p) => p.y))).toBeCloseTo(roadY + 1.5 + SLIP.armLen, 2);
      // operator houses: top 9.0 m over their ground, centred on LM
      for (const o of OPERATORS) {
        const h = v.filter((p) => Math.abs(p.x - o.x) < 3.6 && Math.abs(p.z - o.z) < 3.6);
        expect(Math.max(...h.map((p) => p.y))).toBeCloseTo(o.y + 9.0, 3);
      }
    }
  });

  it('builds the canal bridge as a fixed span: parapets beside the road, nothing over it', () => {
    for (const t of [tracks.fogline, tracks.lantern]) {
      const span = t.def.dressedSpans!.find((d) => d.dress === 'canal-bridge')!;
      expect(span).toBeDefined();
      const k = new Kit(); canalBridge(k, 0, t);
      const v = verts(k);
      const roadY = 5.0, z = WATERFRONT.roadZ;
      const i = t.nearestGlobal(-455, z);
      // nothing above the road surface inside the barriers; the parapets stand outside them
      const over = v.filter((p) => p.y > t.y[i] + 0.05 && Math.abs(p.z - t.z[i]) < CANAL.girder - 0.3);
      expect(over.length).toBe(0);
      expect(CANAL.girder - 0.3).toBeGreaterThan(t.halfW[i]);
      expect(Math.max(...v.map((p) => p.y))).toBeLessThan(roadY + 2);
      expect(Math.max(...v.map((p) => p.y))).toBeGreaterThan(roadY + 1); // the parapets
    }
  });

  it('parks a cream and bottle-green tram on the turntable', () => {
    expect(TRAM).toEqual({ cream: '#efe3c2', green: '#2f5d46' });
    const k = new Kit(); turntable(k, 0);
    const v = verts(k);
    const xs = v.map((p) => p.x), zs = v.map((p) => p.z);
    expect((Math.max(...xs) + Math.min(...xs)) / 2).toBeCloseTo(LM.turntable.x, 1);
    expect((Math.max(...zs) + Math.min(...zs)) / 2).toBeCloseTo(LM.turntable.z, 1);
  });

  it('keeps tall waterfront parts 20 m from the flight zones and nothing over 10 m within reach of them', () => {
    const t = tracks.lantern;
    const v = verts(waterfrontKit(0, t));
    for (const zone of FLIGHT_ZONES.lantern) {
      for (let i = Math.round(zone.from / t.ds); i <= Math.round(zone.to / t.ds); i++) {
        const reach = t.halfW[i] + t.shoulder + 20;
        for (const p of v) {
          const d = Math.hypot(p.x - t.x[i], p.z - t.z[i]);
          if (d < reach) expect(p.y - Math.max(0, bayHeight(p.x, p.z))).toBeLessThanOrEqual(10);
          if (d < t.halfW[i] + t.shoulder) expect(p.y).toBeLessThan(t.y[i]);
        }
      }
    }
  });

  it('raises 39 generic towers in downtown and the mast to y 371.7', () => {
    const { towers } = downtownKit(0);
    expect(towers).toBe(39);
    for (const s of downtownSites()) {
      expect(s.x - s.w / 2).toBeGreaterThanOrEqual(760);
      expect(s.x + s.w / 2).toBeLessThanOrEqual(1150);
      expect(Math.abs(s.z) + s.d / 2).toBeLessThanOrEqual(300);
      expect(s.h).toBeLessThanOrEqual(180);
    }
    const mv = verts(mastKit());
    expect(Math.max(...mv.map((p) => p.y))).toBeCloseTo(371.7, 1);
    expect(Math.min(...mv.map((p) => p.y))).toBeCloseTo(259.1 - 0.25, 0);
    // a square lattice: every leg vertex on a square section about the centre
    const xs = mv.map((p) => p.x - MAST.x), zs = mv.map((p) => p.z - MAST.z);
    expect(Math.max(...xs.map(Math.abs))).toBeLessThan(5.5);
    expect(Math.max(...zs.map(Math.abs))).toBeLessThan(5.5);
    expect(MAST.lamps).toEqual([296, 332, 369]);
  });
});
