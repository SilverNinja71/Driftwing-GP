import { fog, lan, nearest } from './tracks.ts';
let a = 1e9, b = -1e9;
for (let i = 0; i < fog.x.length; i++) { const s = i * fog.ds; if (s >= 857 && s <= 1897) { a = Math.min(a, fog.halfW[i]); b = Math.max(b, fog.halfW[i]); } }
console.log('fog bridge halfW', a.toFixed(2), b.toFixed(2));
for (const s of [0, 30, 60]) { const i = Math.round(s / fog.ds); console.log('fog s', s, fog.x[i].toFixed(1), fog.z[i].toFixed(1), fog.halfW[i].toFixed(2), 'tx', fog.tx[i].toFixed(3), fog.tz[i].toFixed(3)); }
const i = Math.round(1900 / lan.ds); console.log('lan s 1900', lan.x[i].toFixed(1), lan.z[i].toFixed(1), lan.halfW[i].toFixed(2));
for (const s of [329, 340, 351, 487, 495, 503]) { const j = Math.round(s / lan.ds); console.log('lan s', s, lan.x[j].toFixed(1), lan.y[j].toFixed(2), lan.z[j].toFixed(1), lan.halfW[j].toFixed(2)); }
