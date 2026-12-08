// Sun and moon along both Venice routes for the proposed event recipes, with tod.ts's formulas.
// Run: cd /home/user/driftwing-gp && node_modules/.bin/tsx <this file>
import { Track } from '../sim/track';
import { laguna, ponteLungo } from '../sim/vroutes';

const deg = (r: number) => (r * 180) / Math.PI;
const wrap = (a: number) => ((a + 540) % 360) - 180;
const compassOf = (x: number, z: number) => (deg(Math.atan2(x, -z)) + 360) % 360; // 0 north, 90 east

function sun(hour: number, yaw: number) {
  const dayT = (hour - 6.2) / 12.9;
  const elev = Math.sin(dayT * Math.PI) * 0.95;
  const az = dayT * Math.PI + yaw;
  const ce = Math.cos(elev);
  const v = { x: Math.cos(az) * ce, y: Math.sin(elev), z: Math.sin(az) * ce };
  return { elev: deg(elev), comp: compassOf(v.x, v.z), v };
}
function moon(hour: number, yaw: number) {
  const h = ((hour % 24) + 24) % 24;
  const mt = (h + 12 - 6.2) / 12.9;
  const c = Math.min(1, Math.max(0, mt));
  const melev = Math.max(0.35, Math.sin(c * Math.PI) * 0.9);
  const maz = c * Math.PI + yaw + 0.4;
  return { elev: deg(melev), comp: compassOf(Math.cos(maz), Math.sin(maz)) };
}

const L = new Track(laguna()), S = new Track(ponteLungo());
function headingAt(t: Track, s: number) {
  const i = Math.max(1, Math.min(t.n - 2, Math.round(s / t.ds)));
  return compassOf(t.x[i + 1] - t.x[i - 1], t.z[i + 1] - t.z[i - 1]);
}
const posAt = (t: Track, s: number) => { const i = Math.round(s / t.ds); return [t.x[i].toFixed(0), t.z[i].toFixed(0)].join(', '); };

interface Spot { s: number; name: string; heading?: number }
const LSPOTS: Spot[] = [
  { s: 0, name: 'grid / line (Molo, east)' }, { s: 136, name: 'R1 crest (Fanali)' }, { s: 240, name: 'the Riva' },
  { s: 450, name: 'Fondamenta dei Greci (north)' }, { s: 700, name: 'Fond. di San Lorenzo (west)' },
  { s: 930, name: 'the Leoncini' }, { s: 1100, name: 'the Piazza (west, the arch)' }, { s: 1261, name: 'R2 crest (Ponte Grande)' },
  { s: 1400, name: 'the Pescheria (west)' }, { s: 1583, name: 'Campo dei Remi apex' }, { s: 1700, name: 'Dorsoduro (south)' },
  { s: 1950, name: 'the Zattere (east)' }, { s: 2025, name: 'the lip' }, { s: 2025.5, name: 'THE GLIDE', heading: 69 },
  { s: 2247, name: 'Ponte di Legno (detour)' }, { s: 2500, name: 'the Molo after landing' },
];
const SSPOTS: Spot[] = [
  { s: 36, name: 'grid (mainland quay)' }, { s: 600, name: 'the causeway' }, { s: 1060, name: 'Porta di Terra' },
  { s: 1600, name: 'Riva del Vin' }, { s: 2216, name: 'Campo San Polo' }, { s: 2412, name: 'R3 crest' },
  { s: 2860, name: 'the Zattere' }, { s: 2952, name: 'the lip' }, { s: 2952.5, name: 'THE GLIDE', heading: 69 },
  { s: 3444, name: 'finish (Molo)' },
];

interface Recipe { id: string; t: Track; laps: number; from: number; to: number; yaw: number; spots: Spot[]; lapsShown?: number[]; note: string }
const lapLen = (t: Track) => (t.closed ? t.length : (t.finishIndex - t.startIndex) * t.ds);
const RECIPES: Recipe[] = [
  { id: 'A sunset (Laguna, 3 laps, 18.6 -> 19.1, clock-driven ~ distance)', t: L, laps: 3, from: 18.6, to: 19.1, yaw: -0.35, spots: LSPOTS, lapsShown: [0, 2], note: 'LAYOUT 2.10' },
  { id: 'B golden sprint (Ponte Lungo, 17.6 -> 18.6)', t: S, laps: 1, from: 17.6, to: 18.6, yaw: -0.35, spots: SSPOTS, note: 'proposed opener' },
  { id: 'C golden circuit (Laguna, 2 laps, 17.9 -> 18.7)', t: L, laps: 2, from: 17.9, to: 18.7, yaw: -0.35, spots: LSPOTS, lapsShown: [0], note: 'proposed circuit' },
  { id: 'D dawn mist sprint (Ponte Lungo, 6.0 -> 7.0, yaw +0.30)', t: S, laps: 1, from: 6.0, to: 7.0, yaw: 0.30, spots: SSPOTS, note: 'proposed dawn' },
  { id: 'E storm clearing (Laguna, 3 laps, 15.4 -> 16.6)', t: L, laps: 3, from: 15.4, to: 16.6, yaw: -0.35, spots: LSPOTS, lapsShown: [2], note: 'rainbow lap 3' },
  { id: 'F day time attack / bora (Laguna, 2 laps, 11.6 -> 12.1)', t: L, laps: 2, from: 11.6, to: 12.1, yaw: -0.35, spots: LSPOTS, lapsShown: [0], note: 'noon' },
];

for (const r of RECIPES) {
  const total = lapLen(r.t) * r.laps;
  console.log(`\n== ${r.id}  [${r.note}]  race ${total.toFixed(0)} m`);
  console.log('lap | s | spot | x, z | heading | hour | sun elev | sun compass | sun rel (0 ahead, 180 behind)');
  for (const lap of r.lapsShown ?? [0]) for (const sp of r.spots) {
    const hd = sp.heading ?? headingAt(r.t, sp.s);
    const raceS = lap * lapLen(r.t) + (r.t.closed ? sp.s : sp.s - r.t.startIndex * r.t.ds);
    const hour = r.from + (r.to - r.from) * Math.min(1, Math.max(0, raceS / total));
    const su = sun(hour, r.yaw);
    console.log(`${lap + 1} | ${sp.s.toFixed(0)} | ${sp.name} | ${posAt(r.t, sp.s)} | ${hd.toFixed(0)} | ${hour.toFixed(2)} | ${su.elev.toFixed(1)} | ${su.comp.toFixed(0)} | ${wrap(su.comp - hd).toFixed(0)}`);
  }
}

console.log('\n== sun elevation by hour (any yaw)');
const hs = [5.6, 6.0, 6.2, 6.4, 6.8, 7.0, 8.5, 11.6, 12.5, 15.4, 16.0, 16.6, 17.6, 17.9, 18.3, 18.6, 18.9, 19.0, 19.1, 19.3, 19.6, 20.0, 20.6];
console.log(hs.map((h) => `${h}: ${sun(h, 0).elev.toFixed(1)}`).join(' | '));
for (const yaw of [-0.35, 0.3]) console.log(`compass at yaw ${yaw}: ` + hs.map((h) => `${h}: ${sun(h, yaw).comp.toFixed(0)}`).join(' | '));

console.log('\n== the moon (tod.ts: fixed at 20 deg after sunset until midnight)');
for (const yaw of [-0.35, -2.0, -2.33, -2.6]) console.log(`yaw ${yaw}: 21 h ${moon(21, yaw).elev.toFixed(0)} deg at ${moon(21, yaw).comp.toFixed(0)}; 23.9 h ${moon(23.9, yaw).comp.toFixed(0)}`);
const sg = { x: 155, z: 450 }, ct = { x: -2, z: -28 };
for (const [nm, p] of [['Molo grid (10,121)', { x: 10, z: 121 }], ['Piazzetta (25,56)', { x: 25, z: 56 }], ['Riva (240,121)', { x: 240, z: 121 }], ['Zattere (-500,190)', { x: -500, z: 190 }]] as const) {
  console.log(`${nm}: San Giorgio's campanile at compass ${compassOf(sg.x - p.x, sg.z - p.z).toFixed(0)}, dist ${Math.hypot(sg.x - p.x, sg.z - p.z).toFixed(0)} m; Campanile d'Oro at ${compassOf(ct.x - p.x, ct.z - p.z).toFixed(0)}`);
}
// rainbow: centred on the antisolar point, radius 42 deg; visible top = 42 - sun elev
console.log('\n== rainbow (recipe E): antisolar compass and arc top');
for (const h of [16.0, 16.3, 16.6]) { const su = sun(h, -0.35); console.log(`${h} h: antisolar compass ${((su.comp + 180) % 360).toFixed(0)}, arc top ${(42 - su.elev).toFixed(1)} deg up, glide heading 69 -> arc centre ${wrap((su.comp + 180) % 360 - 69).toFixed(0)} deg off the nose`); }
// dawn: where the skyline sits from the causeway, and when the sun clears it
console.log('\n== dawn (recipe D): Campanile d\'Oro bearing from the causeway and the sun behind it');
for (const s of [300, 500, 700, 900]) {
  const i = Math.round(s / S.ds); const p = { x: S.x[i], z: S.z[i] };
  const b = compassOf(ct.x - p.x, ct.z - p.z), d = Math.hypot(ct.x - p.x, ct.z - p.z), top = deg(Math.atan2(98 - 3.5, d));
  console.log(`s ${s}: campanile compass ${b.toFixed(1)}, ${d.toFixed(0)} m, top ${top.toFixed(2)} deg up`);
}
for (const h of [6.2, 6.25, 6.3, 6.35, 6.4, 6.5]) { const su = sun(h, 0.3); console.log(`yaw 0.30, ${h} h: sun ${su.elev.toFixed(2)} deg at ${su.comp.toFixed(1)}`); }
