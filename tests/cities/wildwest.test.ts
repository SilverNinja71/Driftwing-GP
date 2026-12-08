// Sundown Mesas' tests (CITY.md §15). One file, many owners: every package fills only its own
// src/cities/wildwest/selftest/<area>.ts, which exports
//   export const TESTS: [name: string, check: () => void][]
// (checks use vitest's expect). A module may instead export `selftest(): void` (throwing on failure),
// which runs as one test. This file runs each area's list in its own describe block; an area with
// no checks yet registers one skipped test, since vitest fails an empty suite. Find the city
// with CITY_BY_ID['wildwest'], never by its index in CITIES.

import { describe, it, beforeAll, afterAll, vi } from 'vitest';
import * as land from '../../src/cities/wildwest/selftest/land';
import * as routes from '../../src/cities/wildwest/selftest/routes';
import * as events from '../../src/cities/wildwest/selftest/events';
import * as props from '../../src/cities/wildwest/selftest/props';
import * as scenery from '../../src/cities/wildwest/selftest/scenery';
import * as art from '../../src/cities/wildwest/selftest/art';
import * as town from '../../src/cities/wildwest/selftest/town';
import * as rail from '../../src/cities/wildwest/selftest/rail';
import * as mine from '../../src/cities/wildwest/selftest/mine';
import * as gorge from '../../src/cities/wildwest/selftest/gorge';
import * as ground from '../../src/cities/wildwest/selftest/ground';
import * as life from '../../src/cities/wildwest/selftest/life';
import * as gameplay from '../../src/cities/wildwest/selftest/gameplay';
import * as engine from '../../src/cities/wildwest/selftest/engine';

/** Areas whose checks build engine materials that paint canvas textures: they run with a stand-in
 *  canvas that takes every call and draws nothing (as tests/roadMesh.test.ts does). Every other area
 *  runs with no document at all, so art that paints at import time fails. */
const CANVAS_AREAS = new Set(['engine']);
const paint: unknown = new Proxy({}, {
  get: (_o, key) => key === 'measureText' ? () => ({ width: 0 })
    : key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
    : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
    : () => {},
  set: () => true,
});

type Checks = [string, () => void][];
type Area = { TESTS?: Checks; selftest?: () => void };
const MODULES: Record<string, Area> = { land, routes, events, props, scenery, art, town, rail, mine, gorge, ground, life, gameplay, engine };

for (const [area, m] of Object.entries(MODULES)) {
  const tests: Checks = m.TESTS ?? (m.selftest ? [[`${area} selftest`, m.selftest]] : []);
  describe(`wildwest ${area}`, () => {
    if (CANVAS_AREAS.has(area)) {
      beforeAll(() => { vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }); });
      afterAll(() => { vi.unstubAllGlobals(); });
    }
    if (!tests.length) it.skip('no checks yet', () => {});
    for (const [name, fn] of tests) it(name, fn, 20000);
  });
}
