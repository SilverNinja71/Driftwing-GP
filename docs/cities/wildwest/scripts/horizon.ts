// The horizon ring: one closed ridge line all the way round, beyond the camera's far plane, drawn by
// the sky pass. West: the Ember Range and the Sundown Gap (ember.ts, set from the lip). North, east
// and south: low ranges set from Goldspur's Main Street (0, 121.3, 0) at 7.5 km.
import { EMBER_POINTS } from './ember';
const R = Math.PI / 180;
const TOWN = { x: 0, y: 121.3, z: 0 }, D = 7500;
const fromTown = (prof: [number, number][]) => prof.map(([b, e]) => ({ x: TOWN.x + D * Math.sin(b * R), z: TOWN.z - D * Math.cos(b * R), y: TOWN.y + D * Math.tan(e * R) }));
// clockwise from the north-west end of the Ember Range: the Far Tables (north), the Copper Hills (east),
// the Painted Hills (south)
const FAR_TABLES: [number, number][] = [[330, 0.8], [338, 1.3], [345, 1.3], [348, 0.7], [356, 0.9], [5, 1.4], [14, 1.4], [18, 0.8], [30, 0.6]];
const COPPER_HILLS: [number, number][] = [[42, 0.9], [55, 0.6], [68, 1.0], [80, 0.7], [92, 0.5], [104, 0.8], [118, 0.6], [130, 0.9], [142, 0.6]];
const PAINTED_HILLS: [number, number][] = [[152, 0.5], [162, 0.7], [174, 0.5], [186, 0.8], [198, 0.6], [207, 0.4]];
// the Ember Range runs 215 -> 325 deg; join it after the Painted Hills
export const HORIZON_RIDGE = [...fromTown(FAR_TABLES), ...fromTown(COPPER_HILLS), ...fromTown(PAINTED_HILLS), ...EMBER_POINTS];
console.log(`export const HORIZON_RIDGE: [number, number, number][] = [ // x, z, ridge height (m); closed loop, clockwise from north-north-west`);
for (let k = 0; k < HORIZON_RIDGE.length; k += 6) console.log('  ' + HORIZON_RIDGE.slice(k, k + 6).map((p) => `[${p.x.toFixed(0)}, ${p.z.toFixed(0)}, ${p.y.toFixed(0)}]`).join(', ') + ',');
console.log('];');
