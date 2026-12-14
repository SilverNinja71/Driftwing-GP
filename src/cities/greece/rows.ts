// The 78 cypress-row trees (CITY.md 9.3): the Theatre Straight avenue, the Lykeion garden, the
// Temple of Helios, the Skala chapels (`bench`) and Asprochori's cemetery. Copied verbatim from
// docs/cities/greece/city/rows-city.json (made by city/rowsx.ts). The same on both routes, drawn in
// the prop cells with the cypress's detailed shape (art/trees.ts TREE_SHAPES.cypress_row).
// Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import { hash2 } from '../../core/rng';

export const ROW_SIZES: Record<string, { radius: number; height: number }> = {
  cypress_row: { radius: 1.0, height: 12 },
};

export type RowName = 'avenue' | 'lykeion' | 'temple' | 'bench' | 'cemetery';

/** [x, z, y (the design's ground), scale, row] for every tree. */
export const ROW_TREES: readonly (readonly [number, number, number, number, RowName])[] = [
  // avenue
  [3.6, 282.9, 19.7, 1.05, 'avenue'], [-14.4, 282.5, 19.2, 1.05, 'avenue'], [-32.5, 281.9, 17.5, 1.05, 'avenue'], [-49.5, 250, 17.9, 1.05, 'avenue'],
  [-50.5, 281.3, 16.8, 1.05, 'avenue'], [-67.5, 249.5, 17.2, 1.05, 'avenue'], [-68.5, 280.7, 16.1, 1.05, 'avenue'], [-85.2, 248.7, 15.9, 1.05, 'avenue'],
  [-86.8, 280.1, 15.4, 1.05, 'avenue'], [-102.5, 247.5, 15.2, 1.05, 'avenue'], [-105.4, 278.9, 14.6, 1.05, 'avenue'], [-119.8, 245.6, 14.6, 1.05, 'avenue'],
  [-123.9, 276.7, 13.1, 1.05, 'avenue'], [-137.2, 243, 13.5, 1.05, 'avenue'], [406.6, 255.7, 36.5, 1.05, 'avenue'], [405.6, 287.1, 36.3, 1.05, 'avenue'],
  [388.3, 255.3, 35.9, 1.05, 'avenue'], [387.9, 286.6, 34.9, 1.05, 'avenue'], [370.2, 255.2, 34.9, 1.05, 'avenue'], [369.9, 286.4, 34.6, 1.05, 'avenue'],
  [352.2, 255, 34, 1.05, 'avenue'], [352, 286.2, 33.1, 1.05, 'avenue'], [190.1, 254, 25.2, 1.05, 'avenue'], [189.9, 285.2, 23.7, 1.05, 'avenue'],
  [172.1, 253.8, 24.1, 1.05, 'avenue'], [171.9, 285, 23.3, 1.05, 'avenue'], [154.1, 253.7, 22.9, 1.05, 'avenue'], [153.9, 284.9, 21.7, 1.05, 'avenue'],
  [136.2, 253.5, 23.3, 1.05, 'avenue'], [135.9, 284.7, 21.5, 1.05, 'avenue'], [118.2, 253.4, 22.1, 1.05, 'avenue'], [117.9, 284.6, 22.1, 1.05, 'avenue'],
  [100.2, 253.2, 22.7, 1.05, 'avenue'], [99.9, 284.4, 21.5, 1.05, 'avenue'], [82.2, 253, 22.2, 1.05, 'avenue'], [81.8, 284.2, 21.9, 1.05, 'avenue'],
  [63.8, 284, 21.7, 1.05, 'avenue'],
  // lykeion
  [499, 60, 37.9, 1.1, 'lykeion'], [511, 60, 38.1, 1.1, 'lykeion'], [499, 76, 37.5, 1.1, 'lykeion'], [511, 76, 37.5, 1.1, 'lykeion'],
  [499, 92, 37.1, 1.1, 'lykeion'], [511, 92, 37.5, 1.1, 'lykeion'], [499, 108, 37, 1.1, 'lykeion'], [511, 108, 37.2, 1.1, 'lykeion'],
  [499, 124, 37.9, 1.1, 'lykeion'], [511, 124, 38.4, 1.1, 'lykeion'], [499, 140, 38.8, 1.1, 'lykeion'], [511, 140, 39.2, 1.1, 'lykeion'],
  [499, 156, 39.7, 1.1, 'lykeion'], [511, 156, 39.6, 1.1, 'lykeion'], [499, 172, 39.4, 1.1, 'lykeion'], [511, 172, 40.3, 1.1, 'lykeion'],
  [499, 188, 40.6, 1.1, 'lykeion'], [511, 188, 41.8, 1.1, 'lykeion'],
  // temple
  [-1941.9, -237.9, 66, 1.1, 'temple'], [-1949.8, -235.2, 66, 1.1, 'temple'], [-1958.1, -231.1, 66, 1.1, 'temple'], [-1966.3, -232.8, 66, 1.1, 'temple'],
  [-1975.1, -235.6, 66, 1.1, 'temple'],
  // bench
  [-794.1, -357.2, 32.1, 1, 'bench'], [-794, -362.2, 32.7, 1, 'bench'], [-793.9, -367.2, 33.7, 1, 'bench'], [-437, -416.5, 64.3, 1, 'bench'],
  [-436.1, -411.5, 63.3, 1, 'bench'], [-435.3, -406.6, 62.4, 1, 'bench'],
  // cemetery
  [-1380, -400, 104.6, 1.1, 'cemetery'], [-1375, -400, 105, 1.1, 'cemetery'], [-1370, -400, 105.3, 1.1, 'cemetery'], [-1365, -400, 105.7, 1.1, 'cemetery'],
  [-1360, -400, 106, 1.1, 'cemetery'], [-1355, -400, 106.1, 1.1, 'cemetery'], [-1380, -391, 104.9, 1.1, 'cemetery'], [-1375, -391, 105.1, 1.1, 'cemetery'],
  [-1370, -391, 105.5, 1.1, 'cemetery'], [-1365, -391, 105.9, 1.1, 'cemetery'], [-1360, -391, 106.2, 1.1, 'cemetery'], [-1355, -391, 106.3, 1.1, 'cemetery'],
];

/** The cypress rows: one fixed prop per tree; the placer sets each base on the lowest ground under it. */
export function rowsFixed(_track: Track): FixedProp[] {
  return ROW_TREES.map(([x, z, , scale]) => ({
    kind: 'cypress_row', x, z, scale, rot: hash2(Math.round(x * 7), Math.round(z * 5)) * Math.PI * 2,
  }));
}
