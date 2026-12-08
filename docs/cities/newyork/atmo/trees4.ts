// trees.ts with four kinds (pear drawn as a tinted, stretched maple; ailanthus as a tinted locust): the per-cell call count only.
// New York's trees: a planting mask (street rows, parks, the Heights, wharf lots, the canal bank),
// checked against both road corridors, both glide lines and the LAYOUT footprints, then costed with the
// game's scenery scheme (160 m near cells / 400 m far cells, one call per kind per visible cell,
// simple LOD past 0.6 x sceneryDistance, density keep-fraction per preset). Approximate, for the doc.
import { Track } from '../scripts/nyTrack';
import { buildRainlight, buildLumen } from '../scripts/nycRoutes';
import { PLACES } from '../scripts/nycPlaces';
import { nyNaturalHeight } from '../scripts/nycLand';
const tracks = [new Track(buildRainlight().def), new Track(buildLumen().def)];
const TRI: Record<string, [number, number]> = { plane: [340, 64], locust: [300, 48], maple: [320, 56], pear: [220, 40], ailanthus: [260, 44], planter: [96, 28] };
const RAD: Record<string, number> = { plane: 4.2, locust: 3.6, maple: 3.4, pear: 2.2, ailanthus: 2.8, planter: 1.1 };
let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const glides = [[[256, -326], [256, -100]], [[-520, 0], [-760, 0]]] as const;
function segD(px: number, pz: number, a: readonly number[], b: readonly number[]) {
  const vx = b[0] - a[0], vz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * vx + (pz - a[1]) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(px - a[0] - vx * t, pz - a[1] - vz * t);
}
function clearance(x: number, z: number) {
  let best = 1e9;
  for (const t of tracks) for (let i = 0; i < t.x.length; i += 2) {
    if (Math.abs(t.y[i] - nyNaturalHeight(x, z)) > 6) continue; // a road on the viaducts/bridge passes overhead
    best = Math.min(best, Math.hypot(x - t.x[i], z - t.z[i]) - t.halfW[i] - 2.0);
  }
  return best;
}
const footprint = (x: number, z: number) => PLACES.some(p => ['district', 'landmark', 'hero', 'rail', 'bridge'].includes(p.kind) && !['heights', 'lamplighter-park'].includes(p.id) && Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2);
interface It { x: number; z: number; kind: string; zone: string; keep: number }
const items: It[] = []; const rej = { corridor: 0, glide: 0, footprint: 0, water: 0 };
// street trees (proposal: scenery clearance by height, LAYOUT 6.9): below 3.5 m only the trunk (r 0.35)
// keeps the 4 m clearance; the crown, from 3.5 m up, keeps 0.5 m outside the corridor edge
let STREET = false;
function add(x: number, z: number, kind: string, zone: string, keep = rnd()) {
  if (nyNaturalHeight(x, z) < 1.0) { rej.water++; return; }
  const c = clearance(x, z);
  if (STREET ? (c < 4 + 0.35 || c < 0.5 + RAD[kind]) : c < 4 + RAD[kind]) { rej.corridor++; return; }
  if (glides.some(([a, b]) => segD(x, z, a, b) < 8.6 + RAD[kind])) { rej.glide++; return; }
  if (zone !== 'heights' && zone !== 'park' && footprint(x, z)) { rej.footprint++; return; }
  items.push({ x, z, kind, zone, keep });
}
// along-road rows: route ti, s range, lateral offset (+ right), spacing, kinds
function row(ti: number, s0: number, s1: number, lat: number, step: number, pick: () => string, zone: string, stagger = 0) {
  const t = tracks[ti];
  for (let s = s0 + stagger; s < s1; s += step) { const i = Math.min(t.x.length - 1, Math.round(s / t.ds)); add(t.x[i] + t.rx[i] * lat, t.z[i] + t.rz[i] * lat, pick(), zone); }
}
const L = 1, R = 0;
// A) River Drive: London planes on the land side (left, heading north), 10 m apart
STREET = true;
row(L, 1484, 1675, -14, 10, () => 'plane', 'river-drive');
// B) Clock Street: honey locusts both sides, staggered, skipping the Cedar Lane crossing
row(L, 450, 728, 13.5, 10, () => 'locust', 'clock-street'); row(L, 450, 728, -13.5, 10, () => 'locust', 'clock-street', 5);
// C) Pier Street north side: a short row of pears outside the works
row(L, 1300, 1430, -13.5, 11, () => 'pear', 'pier-street');
STREET = false;
// D) Lamplighter Park (-415, 65), 40 x 30: maples and planes round a lawn, shrubs in beds
for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; add(-415 + Math.cos(a) * 15, 65 + Math.sin(a) * 10.5, k % 3 === 0 ? 'plane' : 'maple', 'park'); }
for (let k = 0; k < 6; k++) add(-415 + (rnd() - 0.5) * 30, 65 + (rnd() - 0.5) * 20, 'planter', 'park');
// E) the Courthouse plaza: four planes in granite planters
for (const [dx, dz] of [[-12, -31], [12, -31], [-24, -31], [24, -31]]) add(-440 + dx, 150 + dz, 'plane', 'courthouse');
// F) the Heights: street trees along five east-west streets and the promenade on the bluff edge
for (const z of [430, 520, 610, 700, 790, 880]) for (let x = 318; x < 520; x += 9) add(x + (rnd() - 0.5) * 2, z + (x % 18 < 9 ? 6 : -6), rnd() < 0.45 ? 'locust' : rnd() < 0.6 ? 'plane' : 'maple', 'heights');
for (let z = 390; z < 900; z += 12) add(306, z, rnd() < 0.5 ? 'maple' : 'locust', 'heights');
// G) wharf lots and the canal: ailanthus along fences and banks
for (let z = -440; z < -330; z += 7) add(340 + (rnd() - 0.5) * 3, z, 'ailanthus', 'wharf');
for (let z = 110; z < 175; z += 8) { add(532 + (rnd() - 0.5) * 2, z, 'ailanthus', 'canal'); add(588 + (rnd() - 0.5) * 2, z, 'ailanthus', 'canal'); }
for (let z = 232; z < 330; z += 8) { add(532 + (rnd() - 0.5) * 2, z, 'ailanthus', 'canal'); add(588 + (rnd() - 0.5) * 2, z, 'ailanthus', 'canal'); }
// H) Lumen Square: planters on the corners (no trees in the square)
for (const [x, z] of [[-820, -26], [-860, -26], [-900, -26], [-940, -26], [-820, 26], [-860, 26], [-900, 26], [-940, 26]]) add(x, z, 'planter', 'square');

const byZone = new Map<string, Map<string, number>>();
for (const it of items) { const m = byZone.get(it.zone) ?? new Map(); m.set(it.kind, (m.get(it.kind) ?? 0) + 1); byZone.set(it.zone, m); }
console.log('placed:', items.length, 'rejected', JSON.stringify(rej));
for (const [z, m] of byZone) console.log(' ', z.padEnd(14), [...m].map(([k, n]) => `${k} ${n}`).join(', '));
const kinds = new Map<string, number>(); for (const it of items) kinds.set(it.kind, (kinds.get(it.kind) ?? 0) + 1);
console.log('by kind:', [...kinds].map(([k, n]) => `${k} ${n}`).join(', '));

const MERGE: Record<string, string> = { pear: 'maple', ailanthus: 'locust' }; // 4 kinds: pear and ailanthus become tinted, stretched maples and locusts
const Q = { Low: [0.45, 380], Medium: [0.75, 650], High: [1, 850], Ultra: [1.25, 1100] } as const;
const HALF = (91.5 / 2) * Math.PI / 180;
for (const [q, [dens, dist]] of Object.entries(Q)) {
  const kept = items.filter(it => it.keep <= dens || it.zone === 'square' || it.zone === 'courthouse');
  let worstCalls = 0, worstTris = 0, sumC = 0, sumT = 0, n = 0, where = '';
  for (const [ti, t] of tracks.entries()) for (let s = 0; s < t.length; s += 25) {
    const i = Math.min(t.x.length - 1, Math.round(s / t.ds)), hx = t.tx[i], hz = t.tz[i];
    const px = t.x[i] - hx * 7, pz = t.z[i] - hz * 7;
    const cells = new Map<string, { kind: string; n: number; simple: boolean; vis: boolean }>();
    for (const it of kept) {
      const dx = it.x - px, dz = it.z - pz, d = Math.hypot(dx, dz);
      if (d > dist) continue;
      const far = d > 150, size = far ? 400 : 160;
      const key = `${far ? 'f' : 'n'}${Math.floor(it.x / size)},${Math.floor(it.z / size)}|${MERGE[it.kind] ?? it.kind}`;
      const ang = Math.acos(Math.max(-1, Math.min(1, (dx * hx + dz * hz) / Math.max(d, 1e-3))));
      const vis = d < 40 || ang < HALF + 0.35;
      let c = cells.get(key); if (!c) cells.set(key, (c = { kind: it.kind, n: 0, simple: far || d > 0.6 * dist, vis: false }));
      c.n++; c.vis ||= vis;
    }
    let calls = 0, tris = 0;
    for (const c of cells.values()) if (c.vis) { calls++; tris += c.n * TRI[c.kind][c.simple ? 1 : 0]; }
    sumC += calls; sumT += tris; n++;
    if (calls > worstCalls) { worstCalls = calls; where = `${ti ? 'lumen' : 'rainlight'} s${s}`; }
    worstTris = Math.max(worstTris, tris);
  }
  console.log(`${q.padEnd(6)} kept ${kept.length}: calls mean ${(sumC / n).toFixed(1)} max ${worstCalls} (${where}); tris mean ${(sumT / n / 1000).toFixed(1)}k max ${(worstTris / 1000).toFixed(1)}k (shadow pass: the same cells within the shadow box)`);
}
