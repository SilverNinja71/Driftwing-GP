// Scratch (GAMEPLAY.md): Venice's ramps and rings through the CONTRACT's own placements.ts (gameplay/cc),
// on Venice's sim tracks (gp/src). Prints validateRamps for candidates, rampSpots, and validateRings.
import { Track } from './src/world/track';
import { laguna, ponteLungo } from './src/world/vroutes';
import * as P from '../../../gameplay/cc/src/world/placements';

const mk = (def: any, ramps: any[], rings: any[]) => { def.ramps = ramps; def.rings = rings; def.crowds = []; return new Track(def) as any; };
const show = (name: string, t: any, ramps: any[]) => {
  const v = P.validateRamps(t, ramps);
  console.log(`${name}: ${v.length ? v.join(' | ') : 'ok'}`);
};
const runs = (t: any) => P.rampSpots(t).map((r) => `${Math.round(r.from)}-${Math.round(r.to)}`).join(', ');

const L = mk(laguna(), [], []), S = mk(ponteLungo(), [], []);
console.log('laguna length', L.length?.toFixed?.(0), 'n', L.n, 'closed', L.closed, 'gates', L.gates.map((g: any) => [L.sAt(g.kickFrom), L.sAt(g.launch), L.sAt(g.land)].map(Math.round).join('/')));
console.log('ponte start s', (S.startIndex * S.ds).toFixed(0), 'finish s', (S.finishIndex * S.ds).toFixed(0), 'raceEnd s', (S.raceEnd * S.ds).toFixed(0), 'gates', S.gates.map((g: any) => [S.sAt(g.kickFrom), S.sAt(g.launch), S.sAt(g.land)].map(Math.round).join('/')));
console.log('drift zones laguna', JSON.stringify(L.zones.map((z: any) => [z.name, z.from, z.to])), 'ponte', JSON.stringify(S.zones.map((z: any) => [z.name, z.from, z.to])));
console.log('kicker spots laguna (road s):', runs(L));
console.log('kicker spots ponte (road s):', runs(S));
show('laguna R1 crest 136', L, [{ s: 136, kind: 'crest', style: 'stone' }]);
show('laguna R2 crest 1261', L, [{ s: 1261, kind: 'crest', style: 'stone' }]);
show('laguna R2 crest 1261 flight 80', L, [{ s: 1261, kind: 'crest', flight: 80, style: 'stone' }]);
show('ponte R3 crest 2412', S, [{ s: 2412, kind: 'crest', style: 'stone' }]);
for (const s of [2396, 2400, 2404, 2408, 2416, 2420]) show(`ponte R3 crest ${s}`, S, [{ s, kind: 'crest', style: 'stone' }]);
// every crest top on both routes: where the road itself humps (top 0.3 m over +-20 m)
for (const [name, t] of [['laguna', L], ['ponte', S]] as const) {
  const tops: string[] = [];
  for (let i = 25; i < t.n - 25; i++) {
    const s = t.sAt(i), y = t.y[i];
    const a = t.y[t.idx(Math.round((s - 20) / t.ds))], b = t.y[t.idx(Math.round((s + 20) / t.ds))];
    const l = t.y[i - 1], r = t.y[i + 1];
    if (y >= l && y >= r && y > Math.max(a, b) + 0.3) tops.push(`${Math.round(s)} (y ${y.toFixed(1)}, ${P.validateRamps(t, [{ s: Math.round(s), kind: 'crest' }]).map((p: string) => p.replace(/^.*\): /, '')).join('; ') || 'ok'})`);
  }
  console.log(`${name} hump tops: ${tops.join(' || ')}`);
}
// rings with the candidate placements
const L2 = mk(laguna(), [{ s: 1261, kind: 'crest', style: 'stone' }], [{ gate: 0, t: 0.6, lat: -7, up: 0, r: 3.5 }, { ramp: 0, t: 0.4 }, { s: 1291 }]);
console.log('laguna rings:', P.validateRings(L2).join(' | ') || 'ok', JSON.stringify(P.resolveRings(L2).map((r: any) => r && [r.x, r.y, r.z, r.r].map((v: number) => +v.toFixed(1)))));
const S2 = mk(ponteLungo(), [{ s: 2412, kind: 'crest', style: 'stone' }], [{ gate: 0, t: 0.6, lat: -7, up: 0, r: 3.5 }, { s: 2436 }, { ramp: 0, t: 0.5 }]);
console.log('ponte rings:', P.validateRings(S2).join(' | ') || 'ok', JSON.stringify(P.resolveRings(S2).map((r: any) => r && [r.x, r.y, r.z, r.r].map((v: number) => +v.toFixed(1)))));
for (const [n, t, r] of [['laguna R2', L2, { s: 1261, kind: 'crest' }], ['ponte R3', S2, { s: 2412, kind: 'crest' }]] as const) {
  const f = P.nominalFlight(t, r as any); console.log(`${n} nominal flight`, JSON.stringify(f));
}
console.log('flight zones laguna', JSON.stringify(P.rampFlightZones(L2.def)), 'ponte', JSON.stringify(P.rampFlightZones(S2.def)));
