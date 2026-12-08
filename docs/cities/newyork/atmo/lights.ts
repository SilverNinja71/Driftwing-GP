// New York's night lights: lampZones per route (with their colours), lamp counts, the fixed light list
// (neon, signals, cabs, screens, marquees, the bridge necklaces), the steam emitters, and how many light
// sources the camera has within reach (sizes the wet-road and river reflection batch and the rain's light list).
import { Track } from '../scripts/nyTrack';
import { buildRainlight, buildLumen } from '../scripts/nycRoutes';
const R = new Track(buildRainlight().def), L = new Track(buildLumen().def);
type Zone = { from: number; to: number; spacing: number; side: 1 | -1 | 0; type: string; colour: string; note: string };
export const ZONES: Record<string, Zone[]> = {
  'ny-rainlight': [
    { from: 0, to: 252, spacing: 32, side: 0, type: 'crookneck', colour: '#ffab4f', note: 'Ropewalk Street' },
    { from: 252, to: 436, spacing: 30, side: -1, type: 'harbour-post', colour: '#ffab4f', note: 'Ferry Landing sweep, Wharf Road (land side)' },
    { from: 436, to: 842, spacing: 30, side: 0, type: 'crookneck', colour: '#ffab4f', note: 'Terminal Loop (detour)' },
    { from: 842, to: 1056, spacing: 24, side: -1, type: 'harbour-post', colour: '#ffd29a', note: 'the Quay (land side; river side dark)' },
    { from: 1056, to: 1384, spacing: 30, side: 0, type: 'crookneck', colour: '#ffab4f', note: 'Dock Street, the Jog' },
    { from: 1436, to: 1930, spacing: 32, side: 0, type: 'crookneck', colour: '#ffab4f', note: 'Dock Street east, Anchorage Road and Curve' },
    { from: 1930, to: 3078, spacing: 28, side: 0, type: 'twin-globe', colour: '#ffc98a', note: 'approach arches and the Granite Bridge' },
    { from: 3078, to: 3476, spacing: 30, side: 0, type: 'cobra', colour: '#e6ebff', note: 'detour: exit ramp, Cannon Street, Lumen Lane' },
  ],
  'ny-lumen': [
    { from: 136, to: 380, spacing: 36, side: 0, type: 'cobra', colour: '#e6ebff', note: 'Lantern Avenue (plus marquee wash)' },
    { from: 380, to: 728, spacing: 30, side: 0, type: 'crookneck', colour: '#ffc27a', note: 'Clock Street' },
    { from: 728, to: 1066, spacing: 30, side: 0, type: 'el-bracket', colour: '#ffa64a', note: 'Iron Avenue under the El (lamps on the El columns)' },
    { from: 1110, to: 1440, spacing: 34, side: -1, type: 'cobra', colour: '#e6ebff', note: 'Pier Street (north side; amber works lamps on the south)' },
    { from: 1440, to: 1675, spacing: 25, side: -1, type: 'harbour-post', colour: '#ffd29a', note: 'River Drive (land side; river side dark)' },
    { from: 1689, to: 2189, spacing: 30, side: 0, type: 'trestle', colour: '#ffa64a', note: 'the Flyover and the Big Left' },
    { from: 2189, to: 2277, spacing: 28, side: 0, type: 'twin-globe', colour: '#ffc98a', note: 'Manhattan approach' },
    { from: 2277, to: 2675, spacing: 30, side: 0, type: 'cobra', colour: '#e6ebff', note: 'detour' },
  ],
};
interface Lt { x: number; y: number; z: number; kind: string; colour: string; water?: boolean }
const lights: Lt[] = [];
for (const [id, t] of [['ny-rainlight', R], ['ny-lumen', L]] as const) {
  let n = 0;
  const per: string[] = [];
  for (const zn of ZONES[id]) {
    let k = 0;
    for (const side of zn.side === 0 ? [1, -1] : [zn.side]) {
      const off = zn.side === 0 && side < 0 ? zn.spacing / 2 : 0; // staggered, as the road shader's pools
      for (let s = zn.from + zn.spacing / 2 + off; s < zn.to; s += zn.spacing) {
        const i = Math.min(t.x.length - 1, Math.round(s / t.ds)), lat = side * (t.halfW[i] + 1.5);
        lights.push({ x: t.x[i] + t.rx[i] * lat, y: t.y[i] + 7, z: t.z[i] + t.rz[i] * lat, kind: 'lamp', colour: zn.colour }); k++;
      }
    }
    n += k; per.push(`${zn.note} ${k}`);
  }
  console.log(`${id}: ${n} road lamps: ${per.join('; ')}`);
}
// the fixed list (x, y, z): neon signs, marquees, screens, signals, cabs, the El station
const fixed: [string, number, number, number, string][] = [
  ['ORBELLA SUGAR (roof, red)', 296, 40, -580, '#ff3b30'], ['NIGHTJAR NOODLES (Jog corner)', 360, 12, 166, '#39f5e0'], ['LUME FERRIES (terminal)', 340, 14, -215, '#9fd4ff'],
  ['CORNICHE CRUISES (Wharf Rd)', 285, 9, -395, '#4aa8ff'], ['GREYWATER COFFEE (Clock St)', -760, 6, 278, '#ffb347'], ['HALVARD OUTFITTERS (Iron Av)', -618, 6, 520, '#5bff8a'],
  ['GELATERIA LUME (Lantern Av)', -985, 6, 220, '#ff9ad5'], ['GLIMMERWICK (Lantern Av)', -1018, 9, 300, '#ffcf5a'], ['RADIO SOLMARA 98.4 (roof)', -1040, 58, 160, '#ff6a3a'],
  ['THE TIN LIGHTHOUSE marquee', -1016, 6, 180, '#ffe2a0'], ['MOONLIGHT ON PIER 9 marquee', -982, 6, 250, '#ffe2a0'], ['SEVEN BELLS marquee', -1016, 6, 330, '#ffe2a0'],
  ['SOLMARA FIZZ screen (Lumen N)', -910, 40, -76, '#b6ff3a'], ['TIDEGRIP screen (Lumen S)', -900, 40, 76, '#ffd23a'], ['DRIFTWING GP screen (Gate N)', -690, 60, -24, '#33e1ff'],
  ['leaderboard screen (Gate S)', -690, 60, 24, '#ffffff'], ['Lumen NE screen', -800, 35, -80, '#ff5fa8'], ['Lumen SE screen', -790, 35, 80, '#7a8cff'],
  ['IRON AV LINE station sign', -640, 13, -240, '#ffd05a'], ['Courthouse floods', -440, 4, 125, '#ffe6c0'], ['Clockworks faces', -1035, 55, 335, '#fff4d6'],
  ['bascule warning (amber)', 536, 4, 200, '#ffb020'], ['steam works lamp (amber)', -505, 6, 660, '#ffb020'],
];
for (const [n, x, y, z, c] of fixed) lights.push({ x, y, z, kind: n, colour: c });
for (const [x, z] of [[-850, 290], [-830, 310], [-668, 290], [-612, 640], [-960, 140], [-1000, 285], [-282, 640], [312, -470], [420, 150], [560, 190]]) lights.push({ x, y: 5.5, z, kind: 'signal', colour: '#ff3326' });
for (let k = 0; k < 4; k++) { lights.push({ x: -840, y: 1.6, z: 268 + k * 5, kind: 'cab', colour: '#ff2a1a' }); lights.push({ x: -840, y: 1.6, z: 318 + k * 5, kind: 'cab', colour: '#ff2a1a' }); }
// the river: necklace bulbs (one streak per 4 bulbs), ORBELLA's red, the ferry, skyline clusters
for (const z of [-11, 11]) for (let x = -300; x <= 400; x += 24) lights.push({ x, y: 40, z, kind: 'necklace', colour: '#fff1c8', water: true });
for (const z of [-1665, -1635]) for (let x = -420; x <= 420; x += 30) lights.push({ x, y: 50, z, kind: 'riveter', colour: '#cfe0ff', water: true });
lights.push({ x: 296, y: 40, z: -560, kind: 'ORBELLA on the water', colour: '#ff3b30', water: true });
lights.push({ x: 303, y: 8, z: -215, kind: 'ferry', colour: '#ffe2b0', water: true });
for (let k = 0; k < 24; k++) lights.push({ x: -700 - (k % 6) * 60, y: 80, z: 600 + Math.floor(k / 6) * 120, kind: 'skyline cluster', colour: k % 3 ? '#ffd9a0' : '#cfe0ff', water: true });
console.log(`light list: ${lights.length} (${lights.filter(l => l.kind === 'lamp').length} road lamps, ${lights.filter(l => l.water).length} river sources)`);

// how many sources are within reach of the chase camera (220 m, +-75 deg ahead; the river ones within 900 m)
const HALF = (75 * Math.PI) / 180;
for (const [id, t] of [['ny-rainlight', R], ['ny-lumen', L]] as const) {
  const road: number[] = [], river: number[] = [], near: number[] = [];
  for (let s = 0; s < t.length; s += 20) {
    const i = Math.min(t.x.length - 1, Math.round(s / t.ds)), hx = t.tx[i], hz = t.tz[i];
    const px = t.x[i] - hx * 7, pz = t.z[i] - hz * 7;
    let a = 0, b = 0, c = 0;
    for (const l of lights) {
      const dx = l.x - px, dz = l.z - pz, d = Math.hypot(dx, dz);
      const ang = Math.acos(Math.max(-1, Math.min(1, (dx * hx + dz * hz) / Math.max(d, 1e-3))));
      if (l.water) { if (d < 900 && ang < HALF) b++; } else if (d < 220 && ang < HALF) a++;
      if (!l.water && d < 60) c++;
    }
    road.push(a); river.push(b); near.push(c);
  }
  const q = (arr: number[], p: number) => [...arr].sort((x, y) => x - y)[Math.floor(p * (arr.length - 1))];
  console.log(`${id}: road sources in reach median ${q(road, 0.5)} p95 ${q(road, 0.95)} max ${Math.max(...road)}; river sources median ${q(river, 0.5)} p95 ${q(river, 0.95)} max ${Math.max(...river)}; lights within 60 m (rain list) p95 ${q(near, 0.95)} max ${Math.max(...near)}`);
}
// steam emitters on the road (positions for the builder)
const steam: [string, Track, number, number][] = [
  ['grid, between rows 1 and 2', R, 31, -2.5], ['Ropewalk, past the line', R, 70, 3], ['Ropewalk', R, 190, -3],
  ['Dock Street', R, 1150, 2.5], ['the Jog', R, 1250, -2.5], ['end of the Jog', R, 1330, 3],
  ['Lantern Avenue', L, 260, 3], ['Clock Street (by Cedar Lane)', L, 610, -3], ['Iron Avenue', L, 860, 2.5], ['Iron Avenue', L, 990, -2.5],
  ['Lumen Square', L, 2740, 4], ['Lumen Square (finish side)', L, 30, -4],
];
for (const [n, t, s, lat] of steam) { const i = Math.round(s / t.ds); console.log(`steam ${n.padEnd(30)} s ${s} lat ${lat}: (${(t.x[i] + t.rx[i] * lat).toFixed(1)}, ${t.y[i].toFixed(1)}, ${(t.z[i] + t.rz[i] * lat).toFixed(1)})`); }
const i = Math.round(1176 / L.ds); console.log(`Steam-Main Plates lip s 1176: (${L.x[i].toFixed(1)}, ${L.y[i].toFixed(1)}, ${L.z[i].toFixed(1)}) halfW ${L.halfW[i]}; ring at (-521.9, 9.4, 646.6)`);
