import * as L from './landmarks.ts';
const rows: [string, (l: 0 | 1) => any][] = [['clock pier', L.clockPier], ['island', L.island], ['brick fort', L.brickFort], ['rotunda', L.rotunda], ['lookout', L.lookout], ['hotels', L.hotels], ['mast', L.mast], ['downtown', (l) => L.downtown(l).k], ['drawbridge', L.drawbridge], ['canal bridge', L.canalBridge], ['turntable', L.turntable], ['lantern', L.lantern], ['reservoir', L.reservoir], ['viewpoint', L.viewpoint], ['boats (60)', (l) => L.boats(l).k], ['finger piers (5)', L.piers]];
for (const [n, f] of rows) { const a = f(0), b = f(1); console.log(n.padEnd(18), String(a.tris()).padStart(6), JSON.stringify(a.byMat()).padEnd(28), String(b.tris()).padStart(6), JSON.stringify(b.byMat())); }
console.log('downtown towers', L.downtown(0).towers);
