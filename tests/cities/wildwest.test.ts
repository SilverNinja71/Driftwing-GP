// Sundown Mesas' tests (CITY.md §15). One file, many owners: every package fills only its own
// src/cities/wildwest/selftest/<area>.ts, which exports
//   export const TESTS: [name: string, check: () => void][]
// (checks use vitest's expect). This file runs each area's list in its own describe block; an area
// with no checks yet registers one skipped test, since vitest fails an empty suite. Find the city
// with CITY_BY_ID['wildwest'], never by its index in CITIES.

import { describe, it } from 'vitest';
import { TESTS as land } from '../../src/cities/wildwest/selftest/land';
import { TESTS as routes } from '../../src/cities/wildwest/selftest/routes';
import { TESTS as events } from '../../src/cities/wildwest/selftest/events';
import { TESTS as props } from '../../src/cities/wildwest/selftest/props';
import { TESTS as scenery } from '../../src/cities/wildwest/selftest/scenery';
import { TESTS as art } from '../../src/cities/wildwest/selftest/art';
import { TESTS as town } from '../../src/cities/wildwest/selftest/town';
import { TESTS as rail } from '../../src/cities/wildwest/selftest/rail';
import { TESTS as mine } from '../../src/cities/wildwest/selftest/mine';
import { TESTS as gorge } from '../../src/cities/wildwest/selftest/gorge';
import { TESTS as ground } from '../../src/cities/wildwest/selftest/ground';
import { TESTS as life } from '../../src/cities/wildwest/selftest/life';
import { TESTS as gameplay } from '../../src/cities/wildwest/selftest/gameplay';
import { TESTS as engine } from '../../src/cities/wildwest/selftest/engine';

const AREAS: Record<string, [string, () => void][]> = { land, routes, events, props, scenery, art, town, rail, mine, gorge, ground, life, gameplay, engine };

for (const [area, tests] of Object.entries(AREAS)) {
  describe(`wildwest ${area}`, () => {
    if (!tests.length) it.skip('no checks yet', () => {});
    for (const [name, fn] of tests) it(name, fn, 20000);
  });
}
