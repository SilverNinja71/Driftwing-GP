// The land checks (CITY.md §15.3, P1's rows), run by tests/cities/wildwest.test.ts.

import { expect } from 'vitest';
import type { GroundSample } from '../../types';
import { CITY_BY_ID } from '../../index';
import { land, biome, waterAt, ground, precompensate, shaderMix, STRATA, ROCK_MIX } from '../land';
import { naturalHeight, railDist, gorgeAt, HORIZON_RIDGE, RAILWAY } from '../terrain';

const sample = (): GroundSample => ({ r: 0, g: 0, b: 0, veg: 0, rock: 0, tone: 0 });

export const TESTS: [string, () => void][] = [
  ['the city uses this land, with no sea', () => {
    expect(CITY_BY_ID.wildwest.land).toBe(land);
    expect(land.seaLevel).toBeNull();
    expect(land.waters.map((w) => [w.id, w.kind, w.level])).toEqual([['sundown-river', 'river', 78]]);
  }],
  ['heights are finite and deterministic, the town level at 120 m', () => {
    for (let k = 0; k < 400; k++) {
      const x = -6000 + ((k * 7919) % 12000), z = -6000 + ((k * 104729) % 12000);
      const h = land.height(x, z);
      expect(Number.isFinite(h)).toBe(true);
      expect(land.height(x, z)).toBe(h);
    }
    expect(Math.abs(naturalHeight(0, 0) - 120)).toBeLessThan(0.5);
  }],
  ['the river: waterAt is 78 in the gorge and null in town', () => {
    expect(waterAt(-1650, -600)).toBe(78);
    expect(waterAt(0, 0)).toBeNull();
    expect(waterAt(-200, 200)).toBeNull();
    // the floor under the water is below it
    expect(naturalHeight(-1650, -600)).toBeLessThan(78);
  }],
  ['the biomes at six named spots', () => {
    expect(biome(0, 0)).toBe('town');
    expect(biome(-607, -260)).toBe('wash');
    expect(biome(-1650, -600)).toBe('riparian');
    expect(biome(-1150, -600)).toBe('mine');
    expect(biome(-4300, -520)).toBe('playa');
    expect(biome(150, 1050)).toBe('badlands');
  }],
  ['ground() is pure and gives tone 0', () => {
    for (let k = 0; k < 200; k++) {
      const x = -4000 + ((k * 7919) % 6000), z = -1500 + ((k * 104729) % 3000);
      const h = naturalHeight(x, z), ny = 0.3 + 0.7 * ((k * 37) % 100) / 100;
      const a = sample(), b = sample();
      land.ground(x, z, h, ny, k % 20, 'mesas', a);
      land.ground(x, z, h, ny, k % 20, 'mesas', b);
      expect(b).toEqual(a);
      expect(a.tone).toBe(0);
      for (const v of [a.r, a.g, a.b, a.veg, a.rock]) expect(v >= 0 && v <= 1, `${x}, ${z}`).toBe(true);
    }
    // steep red rock reads as rock, flat town ground as none
    const wall = sample();
    ground(-1640, -600, 150, 0.2, 99, 'mesas', wall);
    expect(wall.rock).toBe(1);
    const street = sample();
    ground(0, 0, 120, 1, 0, 'goldspur', street);
    expect(street.rock).toBe(0);
  }],
  ['pre-compensation brings every stratum at least as close through the shader, and exact where it can', () => {
    expect(ROCK_MIX).toBe(CITY_BY_ID.wildwest.terrain?.rockMix ?? 0.45);
    const own: [number, number, number] = [0, 0, 0], seen: [number, number, number] = [0, 0, 0], raw: [number, number, number] = [0, 0, 0];
    const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    for (const r of [0.3, 0.6, 1]) {
      for (const [, target] of STRATA) {
        precompensate(target, r, own, 0.45);
        shaderMix(own, r, seen, 0.45);
        shaderMix(target, r, raw, 0.45);
        expect(dist(seen, target)).toBeLessThanOrEqual(dist(raw, target) + 1e-9);
        if (own.every((v) => v > 0 && v < 1)) expect(dist(seen, target)).toBeLessThan(1e-6);
      }
    }
    // the cream band's red still falls short at rock 1 (about 0.095 in linear)
    const cream = STRATA[2][1];
    precompensate(cream, 1, own, 0.45);
    shaderMix(own, 1, seen, 0.45);
    expect(Math.abs(seen[0] - cream[0] - -0.095)).toBeLessThan(0.03);
    // with E1's 0.9 every stratum comes back within 0.02 at rock 1
    for (const [, target] of STRATA) {
      precompensate(target, 1, own, 0.9);
      shaderMix(own, 1, seen, 0.9);
      expect(dist(seen, target)).toBeLessThan(0.02);
    }
  }],
  ['fine terrain covers the gorge, the wash, the gully, the gallery, the arch and Boot Hill, and not the playa', () => {
    expect(land.fine(-1660, -700, -1640, -680)).toBe(true);
    expect(land.fine(-620, -300, -600, -280)).toBe(true);
    expect(land.fine(-200, 200, -180, 220)).toBe(true);
    expect(land.fine(-1250, -580, -1230, -560)).toBe(true);
    expect(land.fine(-1870, -580, -1850, -560)).toBe(true);
    expect(land.fine(-40, 190, -20, 210)).toBe(true);
    expect(land.fine(-4300, -520, -4280, -500)).toBe(false);
  }],
  ['trees: cottonwoods by the river, a little at the windmill, none in the desert', () => {
    expect(land.trees(-1650, -600)).toBe(0.6);
    expect(land.trees(-120, 60)).toBe(0.3);
    expect(land.trees(-900, 300)).toBe(0);
  }],
  ['railDist matches a brute-force distance to the railway', () => {
    const brute = (x: number, z: number) => {
      let best = Infinity;
      for (let i = 1; i < RAILWAY.length; i++) {
        const a = RAILWAY[i - 1], b = RAILWAY[i];
        const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
        const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2));
        best = Math.min(best, Math.hypot(x - a.x - dx * u, z - a.z - dz * u));
      }
      return best;
    };
    for (let k = 0; k < 300; k++) {
      const x = -6000 + ((k * 7919) % 10000), z = -1200 + ((k * 104729) % 2000);
      expect(railDist(x, z)).toBeCloseTo(brute(x, z), 6);
    }
    expect(railDist(92, -233)).toBeLessThan(1);
  }],
  ['the Sundown Trestle runs rim to rim, and the horizon ring has its 45 points', () => {
    const i = RAILWAY.findIndex((p) => p.kind === 'trestle' && p.x === -1596);
    expect(i).toBeGreaterThan(0);
    expect(RAILWAY[i + 1]).toMatchObject({ x: -1708, kind: 'grade' });
    expect(RAILWAY.find((p) => p.x === -1572)?.kind).toBe('grade');
    expect(HORIZON_RIDGE.length).toBe(45);
    for (const [x, z] of HORIZON_RIDGE) expect(Math.hypot(x, z)).toBeGreaterThan(6900);
    const g = gorgeAt(-1650, -600);
    expect(g && g.d < g.w).toBe(true);
  }],
];
