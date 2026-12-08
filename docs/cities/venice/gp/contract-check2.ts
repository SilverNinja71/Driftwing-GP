// Scratch (GAMEPLAY.md): the proposed placements through the contract's placements.ts: the causeway kicker K1,
// R3 with its hump moved along the rio, the Laguna's rings without R1.
import { Track } from './src/world/track';
import { laguna, ponteLungo, HUMPS } from './src/world/vroutes';
import * as P from '../../../gameplay/cc/src/world/placements';

const sprint = (ramps: any[], rings: any[], sfideAt?: [number, number]) => {
  const d: any = ponteLungo();
  if (sfideAt) d.humps = d.humps.map((h: any) => (h === HUMPS.sfide ? { ...h, at: sfideAt } : h));
  d.ramps = ramps; d.rings = rings; d.crowds = []; return new Track(d) as any;
};
const v = (t: any, r: any[]) => P.validateRamps(t, r).join(' | ') || 'ok';
for (const z of [-150, -146, -144, -142, -140]) {
  const t = sprint([], [], [-668, z]);
  // find the hump top near the rio
  let best = 0, by = -1e9; for (let s = 2380; s <= 2450; s += t.ds) { const y = t.y[t.idx(Math.round(s / t.ds))]; if (y > by) { by = y; best = s; } }
  console.log(`sfide at z ${z}: top s ${best} y ${by.toFixed(2)}: ${v(t, [{ s: best, kind: 'crest' }])}`);
}
const t0 = sprint([], []);
for (const s of [300, 380, 400, 430, 450, 500]) {
  const sp = t0.speed[t0.idx(Math.round(s / t0.ds))];
  console.log(`K1 kicker at s ${s} (race m ${s - 36}): ${v(t0, [{ s, kind: 'kicker', style: 'planks' }])}; profile ${sp.toFixed(1)} m/s, halfW ${t0.halfW[t0.idx(Math.round(s / t0.ds))].toFixed(1)}`);
}
const ramps = [{ s: 430, kind: 'kicker', style: 'planks' }, { s: 2420, kind: 'crest', style: 'stone' }];
const S = sprint(ramps, [{ ramp: 0, t: 0.5 }, { s: 2436 }, { gate: 0, t: 0.6, lat: -7, up: 0, r: 3.5 }]);
console.log('sprint with K1 + R3@2420:', v(S, ramps), '| rings', P.validateRings(S).join(' | ') || 'ok', JSON.stringify(P.resolveRings(S).map((r: any) => r && [r.x, r.y, r.z, r.yaw, r.r].map((q: number) => +q.toFixed(2)))));
console.log('  flights', JSON.stringify(ramps.map((r) => P.nominalFlight(S, r as any))), 'zones', JSON.stringify(P.rampFlightZones(S.def)));
const S2 = sprint([ramps[0], { s: 2420, kind: 'crest', style: 'stone' }], [], [-668, -142]);
const L: any = (() => { const d: any = laguna(); d.ramps = [{ s: 1261, kind: 'crest', style: 'stone' }]; d.rings = [{ gate: 0, t: 0.3 }, { gate: 0, t: 0.6, lat: -7, up: 0, r: 3.5 }, { s: 1291 }]; d.crowds = []; return new Track(d); })();
console.log('laguna R2 + rings E(gate t0.3), B, C:', P.validateRings(L).join(' | ') || 'ok', JSON.stringify(P.resolveRings(L).map((r: any) => r && [r.x, r.y, r.z, r.yaw, r.r].map((q: number) => +q.toFixed(2)))));
for (const tt of [0.25, 0.3, 0.35, 0.4]) { const d: any = laguna(); d.ramps = [{ s: 1261, kind: 'crest' }]; d.rings = [{ gate: 0, t: tt }]; d.crowds = []; const T: any = new Track(d); const r = P.resolveRings(T)[0]; console.log(`gate ring t ${tt}:`, r && [r.x, r.y, r.z].map((q: number) => +q.toFixed(1)), P.validateRings(T).join('|') || 'ok'); }
// a Laguna kicker on the Fondamenta di San Lorenzo, as an alternative second ramp
for (const s of [620, 650, 680, 710]) { const d: any = laguna(); d.crowds = []; const T: any = new Track(d); console.log(`laguna kicker at ${s}: ${v(T, [{ s: 1261, kind: 'crest' }, { s, kind: 'kicker', style: 'planks' }])}; profile ${T.speed[T.idx(Math.round(s / T.ds))].toFixed(1)}; pos`, [T.x[T.idx(Math.round(s / T.ds))], T.z[T.idx(Math.round(s / T.ds))]].map((q: number) => +q.toFixed(0))); }
