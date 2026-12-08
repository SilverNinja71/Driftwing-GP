// Fog and colour at every New York event moment: New York's keys, the LAYOUT weather, and the
// shared height fog (and the proposed cloud base). Prints the evaluated colours (with the shared
// and with the proposed New York storm palette), the fog density, and the fog on each landmark
// from the LAYOUT sightline viewpoints.
import { NY_KEYS, SHARED, NY_STORM, SHARED_STORM, RAINLIGHT, RAIN_EASING, CLEARING, MORNING_MIST, sweepWeather, evaluate, hex, fogAt, cloudBase, cloudFog, type WeatherKey } from './nyKeys';
interface M { ev: string; hour: number; w: WeatherKey; yaw: number; base: number; label: string }
const ms: M[] = [];
const add = (ev: string, from: number, to: number, keys: WeatherKey[], yaw: number, base: number, ps: [string, number][]) => {
  for (const [label, p] of ps) ms.push({ ev, hour: from + (to - from) * p, w: sweepWeather(keys, p), yaw, base, label });
};
add('Rainlight Run', 19.3, 20.1, RAINLIGHT, 0, 0.3, [['grid', 0], ['bascule', 0.39], ['crown', 0.71], ['finish', 1]]);
add('Night Mail', 20.4, 20.9, RAIN_EASING, 0, 0.3, [['grid', 0], ['crown', 0.71], ['finish', 1]]);
add('Lumen Nights', 21.0, 22.4, RAIN_EASING, 0, 0.3, [['start', 0], ['lap 1 Leap', 0.41], ['lap 2 River Drive', 0.78], ['finish', 1]]);
add('Belgian Blocks', 22.4, 22.9, RAINLIGHT, 0, 0.3, [['start', 0], ['end', 1]]);
add('Arch Sunset', 18.3, 19.0, CLEARING, 0.07, 0.3, [['start', 0], ['crown 65 s', 0.714], ['finish 80 s', 0.877]]);
add('(dawn) Steam at Sunrise', 6.0, 6.9, MORNING_MIST, -0.05, 0.3, [['start', 0], ['Pier St', 0.45], ['end', 1]]);
add('(day) Silver Noon', 12.0, 13.0, [{ t: 0, wet: 0.35, rain: 0, cloud: 0.25, fog: 0.05 }], 0, 0.45, [['any', 0]]);

const VIEW: Record<string, { x: number; z: number; y: number }> = {
  grid: { x: 536, z: -480, y: 6.7 }, wharf: { x: 256, z: -422, y: 6.2 }, curve: { x: 628, z: 0, y: 18.2 }, crown: { x: 0, z: 0, y: 31.2 },
  square: { x: -840, z: 0, y: 7.0 }, lantern: { x: -1000, z: 150, y: 7.5 }, river: { x: -254, z: 500, y: 6.2 },
};
const TGT: [string, number, number, number][] = [
  ['Granite tower E', 215, 0, 90], ['Granite tower W', -215, 0, 90], ['Lumen Gate', -690, 0, 150], ['Aurelian crown', -1500, -300, 380], ['Aurelian rings', -1500, -300, 330],
  ['Vela crown', -1100, 1000, 420], ['Clockworks', -1035, 335, 72], ['ORBELLA', 296, -580, 46], ['Riveter tower', -200, -1650, 110], ['Midtown top', -1500, -1900, 330],
  ['Downtown top', -800, 900, 300], ['Dt Brooklyn', 1300, -150, 220], ['cranes', 2400, 1180, 80], ['statue', -900, 3200, 93], ['Northgate', 0, -3600, 95], ['W cliffs', -3800, 0, 95],
];
const viewFor: Record<string, string[]> = { 'Rainlight Run': ['grid', 'crown'], 'Night Mail': ['grid', 'crown'], 'Lumen Nights': ['square', 'river'], 'Belgian Blocks': ['lantern', 'river'], 'Arch Sunset': ['crown'], '(dawn) Steam at Sunrise': ['river'], '(day) Silver Noon': ['crown'] };
const pct = (v: number) => `${Math.round(v * 100)}`.padStart(3);
let lastEv = '';
const COMPACT = process.argv.includes("--compact");
for (const m of ms) {
  const a = evaluate(NY_KEYS, m.hour, m.w, m.yaw, m.base, NY_STORM);
  const b = evaluate(NY_KEYS, m.hour, m.w, m.yaw, m.base, SHARED_STORM);
  const s = evaluate(SHARED, m.hour, m.w, m.yaw, m.base, SHARED_STORM);
  if (m.ev !== lastEv) { console.log(`\n=== ${m.ev}`); lastEv = m.ev; }
  const cb = cloudBase(m.w);
  console.log(`-- ${m.label}: hour ${m.hour.toFixed(2)} wet ${m.w.wet.toFixed(2)} rain ${m.w.rain.toFixed(2)} cloud ${m.w.cloud.toFixed(2)} fog ${m.w.fog.toFixed(2)} | storm k ${(a.k ?? 0).toFixed(2)} | fogD NY ${a.fogD.toFixed(5)} (shared keys ${s.fogD.toFixed(5)}) | cloud base ${cb.y.toFixed(0)} m k ${cb.k.toFixed(2)} | lights ${a.lights.toFixed(2)} sunI ${a.sunI.toFixed(2)} env ${a.env.toFixed(2)} sat ${a.sat.toFixed(2)}`);
  console.log(`   NY keys + NY storm:     zenith ${hex(a.zenith)} horizon ${hex(a.horizon)} away ${hex(a.away)} fog ${hex(a.fog)} fogSun ${hex(a.fogSun)} cloudLit ${hex(a.cloudLit)} cloudShade ${hex(a.cloudShade)} tint ${hex(a.tint)}`);
  if (!COMPACT) console.log(`   NY keys + shared storm: zenith ${hex(b.zenith)} horizon ${hex(b.horizon)} away ${hex(b.away)} fog ${hex(b.fog)} fogSun ${hex(b.fogSun)} cloudLit ${hex(b.cloudLit)} cloudShade ${hex(b.cloudShade)} tint ${hex(b.tint)}`);
  if (!COMPACT) console.log(`   shared keys (today):    zenith ${hex(s.zenith)} horizon ${hex(s.horizon)} away ${hex(s.away)} fog ${hex(s.fog)} fogSun ${hex(s.fogSun)} cloudLit ${hex(s.cloudLit)} cloudShade ${hex(s.cloudShade)} tint ${hex(s.tint)}`);
  for (const vn of viewFor[m.ev]) {
    const v = VIEW[vn];
    const row: string[] = [];
    for (const [n, x, z, top] of TGT) {
      const d = Math.hypot(x - v.x, z - v.z);
      const f = fogAt(a.fogD, d, top), c = cloudFog(cb, d, top), tot = 1 - (1 - f) * (1 - c);
      const fs = fogAt(s.fogD, d, top);
      row.push(`${n} ${(d / 1000).toFixed(1)}km ${pct(tot)}%${c > 0.01 ? `(cb ${pct(c)})` : ''}/${pct(fs)}`);
    }
    console.log(`   from ${vn}: ` + row.join(' | '));
  }
}
// street-level fog: distance where a 2 m-high object is 50 % and 90 % fogged
console.log('\nstreet level (y <= 2): d50 = sqrt(ln2/1.25)/rho, d90 = sqrt(ln10/1.25)/rho');
for (const rho of [0.00045, 0.0005, 0.00056, 0.00065, 0.00084, 0.0009, 0.00167]) console.log(`rho ${rho}: d50 ${(Math.sqrt(Math.LN2 / 1.25) / rho).toFixed(0)} m, d90 ${(Math.sqrt(Math.LN10 / 1.25) / rho).toFixed(0)} m`);
// far plane: rho for which ground-level geometry at the far plane is 90 % fogged
for (const far of [2600, 3600, 4200, 5200]) console.log(`far ${far}: ground 90% needs rho >= ${(Math.sqrt(Math.LN10 / 1.25) / far).toFixed(6)}; a 95 m cliff top 90% needs ${(Math.sqrt(Math.LN10 / (0.3 + 0.95 * Math.exp(-93 * 0.012))) / far).toFixed(6)}`);
