// Sun and moon positions for Greece's events at key places on the road, with tod.ts's own formula.
// The sky's clock follows the leader's race progress (race.ts line 301); the AI logs (simlog.ts) say
// where each place is in race metres and which way the car points there. Bearings are atan2(x, z) in
// degrees (0 south, 90 east, -90 west); "rel" is the sun's bearing minus the car's heading (+ = left).
import { readFileSync } from 'node:fs';

const D = 180 / Math.PI;
interface Row { t: number; race: number; s: number; x: number; y: number; z: number; hd: number; v: number }
const load = (f: string) => JSON.parse(readFileSync(f, 'utf8')) as { total: number; time: number; log: Row[] };

export function sun(hour: number, yaw: number) {
  const dayT = (hour - 6.2) / 12.9;
  const elev = Math.sin(dayT * Math.PI) * 0.95;
  const az = dayT * Math.PI + yaw;
  const ce = Math.cos(elev);
  const x = Math.cos(az) * ce, y = Math.sin(elev), z = Math.sin(az) * ce;
  return { bearing: Math.atan2(x, z) * D, elev: elev * D, y };
}
export function moon(hour: number, yaw: number) {
  const h = ((hour % 24) + 24) % 24;
  const mt = Math.min(1, Math.max(0, (h + 12 - 6.2) / 12.9));
  const me = Math.max(0.35, Math.sin(mt * Math.PI) * 0.9);
  const maz = mt * Math.PI + yaw + 0.4;
  return { bearing: Math.atan2(Math.cos(maz), Math.sin(maz)) * D, elev: me * D };
}
const wrap = (a: number) => ((a + 540) % 360) - 180;
const f1 = (n: number) => n.toFixed(1).padStart(6);

/** where a road metre is, from the log (nearest sample, interpolated) */
function at(log: Row[], s: number) {
  let i = log.findIndex((r) => r.s >= s);
  if (i <= 0) i = 1;
  const a = log[i - 1], b = log[i];
  const k = Math.min(1, Math.max(0, (s - a.s) / Math.max(1e-6, b.s - a.s)));
  const L = (p: number, q: number) => p + (q - p) * k;
  return { race: L(a.race, b.race), x: L(a.x, b.x), y: L(a.y, b.y), z: L(a.z, b.z), hd: b.hd, t: L(a.t, b.t) };
}

interface Sweep { name: string; from: number; to: number; yaw: number }
function table(route: string, sweeps: Sweep[], places: [string, number][], laps = 1, leadAhead = 0) {
  const lg = load(`simlog-${route}-albatross.json`);
  const total = lg.total * laps;
  for (const sw of sweeps) {
    console.log(`\n${route} | ${sw.name}: ${sw.from} -> ${sw.to}, sunYaw ${sw.yaw}${leadAhead ? `, leader ${leadAhead} m ahead` : ''}`);
    console.log('place                      s   race  prog  hour  | head | sun bear  elev   rel');
    for (const [name, s] of places) {
      const p = at(lg.log, s);
      const prog = Math.min(1, (p.race + leadAhead) / total);
      const hour = sw.from + (sw.to - sw.from) * prog;
      const su = sun(hour, sw.yaw);
      console.log(`${name.padEnd(24)} ${String(s).padStart(5)} ${f1(p.race)} ${prog.toFixed(3)} ${hour.toFixed(3)} |${f1(p.hd)}|${f1(su.bearing)} ${f1(su.elev)} ${f1(wrap(su.bearing - p.hd))}`);
    }
  }
}

/** Solve sunYaw so the sun's bearing is `bearing` at `hour`, and the hour where the elevation is `elev`. */
function solve(bearing: number, elevDeg: number) {
  const s = (elevDeg / D) / 0.95;
  const dayT = 1 - Math.asin(s) / Math.PI; // the evening branch
  const hour = 6.2 + 12.9 * dayT;
  const az = (90 - bearing) / D;
  return { hour, yaw: az - dayT * Math.PI };
}

if (process.argv[1]?.endsWith('sun.ts')) {
  const HELIOS: [string, number][] = [
    ['grid', 36], ['theatre', 120], ['Agora corner', 330], ['waterfront', 470], ['Quay Steps lip', 572],
    ['beach', 650], ['old port', 790], ['Skala leg A', 1000], ['hairpin 1', 1154], ['Skala leg B', 1300],
    ['hairpin 2', 1438], ['Skala leg C', 1600], ['Mill Ridge', 1800], ['Asprochori', 2200], ['Balcony', 2340],
    ['Icarus lip', 2664], ['finish (by road)', 3250],
  ];
  // the lip's race progress, and what the glide does to it when the player leads
  const lg = load('simlog-greece-helios-albatross.json');
  const lip = at(lg.log, 2664), land = at(lg.log, 3052);
  console.log(`lip race ${lip.race.toFixed(0)} (${(lip.race / lg.total).toFixed(3)}), landing race ${land.race.toFixed(0)} (${(land.race / lg.total).toFixed(3)})`);
  const target = solve(-80, 1.0);
  console.log(`sun at bearing -80, 1.0 deg up: hour ${target.hour.toFixed(3)}, sunYaw ${target.yaw.toFixed(4)}`);
  const t4 = solve(-80, 4.05);
  console.log(`sun at bearing -80, 4.05 deg up: hour ${t4.hour.toFixed(3)}, sunYaw ${t4.yaw.toFixed(4)}`);
  table('greece-helios', [
    { name: 'LAYOUT (fixed clock)', from: 18.717, to: 18.717, yaw: -0.10 },
    { name: 'proposed', from: 18.68, to: 19.08, yaw: -0.156 },
  ], HELIOS);
  table('greece-helios', [{ name: 'proposed', from: 18.68, to: 19.08, yaw: -0.156 }], [['Icarus lip', 2664], ['finish', 3250]], 1, 150);

  // the glide: the temple's apparent height against the sun, lip -> landing (proposed sweep)
  console.log('\nIcarus glide (proposed sweep, player leading; eye 1.5 m above the car):');
  console.log('  t    x       y(car)  prog   hour   sun bear elev | temple bear  base   top | sun - top');
  const L0 = [-1541, 96, -333], L1 = [-1764, 74, -339];
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    const x = L0[0] + (L1[0] - L0[0]) * t, z = L0[2] + (L1[2] - L0[2]) * t;
    const y = L0[1] + (L1[1] - L0[1]) * t + 32 * t * (1 - t);
    const race = 2628 + (3016 - 2628) * t; // the glide skips the road round the cove
    const prog = race / 3214, hour = 18.68 + 0.4 * prog, su = sun(hour, -0.156);
    const dx = -1960 - x, dz = -258 - z, d = Math.hypot(dx, dz), eye = y + 1.5;
    const base = Math.atan2(67.5 - eye, d) * D, top = Math.atan2(78 - eye, d) * D;
    console.log(`${t.toFixed(2)} ${f1(x)} ${f1(y)}  ${prog.toFixed(3)} ${hour.toFixed(3)} ${f1(su.bearing)} ${f1(su.elev)} | ${f1(Math.atan2(dx, dz) * D)} ${f1(base)} ${f1(top)} | ${f1(su.elev - top)}   (${d.toFixed(0)} m)`);
  }

  const AKRO: [string, number][] = [
    ['grid (straight W)', 22], ['Agora corner', 280], ['Propylaia climb', 600], ['Propylaia gate', 672],
    ['Sacred Way', 820], ['Lion Leap lip', 930], ['Lion Arches', 1030], ['Lykeion sweep', 1500], ['Lykeion straight', 1900],
  ];
  table('greece-akropolis', [
    { name: 'Akropolis Ring 10:00 (lap 1 of 3)', from: 10.0, to: 10.9, yaw: 0 },
    { name: 'Akropolis Drift (LAYOUT 17:00)', from: 17.0, to: 17.0, yaw: 0 },
    { name: 'Akropolis Drift (proposed)', from: 17.55, to: 18.15, yaw: -0.35 },
    { name: 'Time attack 12:00', from: 12.0, to: 12.4, yaw: 0 },
  ], AKRO);
  console.log('\nSkala Sprint 08:30 (LAYOUT), yaw 0:');
  table('greece-helios', [{ name: 'Skala Sprint', from: 8.3, to: 8.9, yaw: 0 }], HELIOS.filter(([n]) => /grid|Skala|hairpin|Asprochori|lip/.test(n)));
  console.log('\nDawn proposal (Skala at first light):');
  table('greece-helios', [{ name: 'Helios Dawn (proposal)', from: 5.55, to: 6.75, yaw: 0.25 }], HELIOS.filter(([n]) => /grid|waterfront|old port|Skala|hairpin|Mill|Asprochori|lip/.test(n)));

  // the moon for a night event: tod.ts parks it at mt = 1 from 19.1 h to midnight
  for (const yaw of [0, 0.131, -0.156]) {
    const m = moon(21.5, yaw);
    console.log(`moon at 21.5 h, sunYaw ${yaw}: bearing ${m.bearing.toFixed(1)}, ${m.elev.toFixed(1)} deg up`);
  }
  // the Parthenon from the Lykeion straight and from the grid
  const look = (from: [number, number, number], to: [number, number, number], name: string) => {
    const dx = to[0] - from[0], dz = to[2] - from[2], d = Math.hypot(dx, dz);
    console.log(`${name}: bearing ${(Math.atan2(dx, dz) * D).toFixed(1)}, ${(Math.atan2(to[1] - from[1], d) * D).toFixed(1)} deg up, ${d.toFixed(0)} m`);
  };
  look([450, 36, 271], [62, 64.5, 44], 'Parthenon top from the Lykeion straight (450, 271)');
  look([34, 24, 268], [62, 64.5, 44], 'Parthenon top from the grid');
  look([34, 24, 268], [-1960, 76, -258], 'Temple of Helios from the grid');
  look([34, 24, 268], [-2560, 42, 300], 'Kameni from the grid');
  look([-1541, 97.5, -333], [-2560, 42, 300], 'Kameni from the lip');
  look([-1541, 97.5, -333], [-4700, 190, -900], 'NW far island from the lip');
  look([-1541, 97.5, -333], [-5200, 70, 1200], 'SW far island from the lip');
  look([-1541, 97.5, -333], [-2110, 65, -295], 'lighthouse from the lip');
}
