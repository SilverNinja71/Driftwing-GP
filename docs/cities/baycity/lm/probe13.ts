import { paintedRow } from './houses.ts';
import { fortHillRows } from './city.ts';
const r = paintedRow(false); console.log('painted row L0', r.tris(), JSON.stringify(r.byMat()));
console.log('painted row with preview windows', paintedRow(true).tris());
