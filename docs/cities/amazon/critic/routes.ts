// Critic's check of the Amazon routes against the REAL engine (Track and placements from the
// base branch at /home/user/driftwing-gp), with CITY.md's RouteDefs. Read-only on the repo.
// Run: /home/user/driftwing-gp/node_modules/.bin/tsx routes.ts
import { readFileSync } from 'node:fs';
import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track';
import { validateRamps, validateRings, resolveRings, rampFlightZones, nominalFlight, RAMP } from '/home/user/driftwing-gp/src/world/placements';
import { naturalHeight, zoneAt, plateauWaterAt } from '../sim/src/world/amazon';
import { CITIES } from '/home/user/driftwing-gp/src/cities/index';

const J = JSON.parse(readFileSync(new URL('../routes.json', import.meta.url), 'utf8'));
const land: any = {
  height: naturalHeight, biome: zoneAt, trees: () => 0.5, noise: () => 0, seaLevel: 0, waters: [],
  waterAt: plateauWaterAt, fine: () => false, ground: () => {},
};
const canopy: RouteDef = {
  id: 'amazon-canopy', city: 'amazon', land, name: 'Sumaúma Canopy Run', area: 'Sumaúma Falls', theme: 'canopy',
  closed: false, points: J.routes['amazon-canopy'].points, width: 12.5, barrier: 'wood', bridgeAbove: 3.5, minY: 1.5,
  wingGates: [{ launch: [56, -425], land: [254, -425] }],
  barrierZones: [
    { from: 765, to: 840, kind: 'none' }, { from: 1150, to: 1585, kind: 'none' }, { from: 2064, to: 2124, kind: 'wood' },
    { from: 2236, to: 2612, kind: 'stone' }, { from: 2612, to: 3058, kind: 'none' },
  ],
  driftZones: [{ from: 262, to: 612, name: 'Buttress Alley' }, { from: 1040, to: 1140, name: 'Turnstile Tree' }, { from: 3120, to: 3440, name: 'The Lianas' }],
  checkpointSpacing: 370,
  runoff: { stopAt: 380, legs: [{ len: 120, curv: 0, grade: 0 }, { len: 160, curv: -1.2, grade: 0 }, { len: 180, curv: 0, grade: 0.01 }] },
  closure: { style: 'trestle', extras: ['logs'] },
  ramps: [
    { s: 626, kind: 'kicker', len: 14, h: 1.2, style: 'earth' },
    { s: 886, kind: 'kicker', len: 14, h: 1.2, style: 'earth' },
    { s: 2680, kind: 'kicker', len: 20, h: 1.6, w: 7, style: 'stone' },
  ],
  rings: [{ ramp: 0, t: 0.6 }, { ramp: 1, t: 0.5 }, { gate: 0, t: 0.475, lat: -5 }, { ramp: 2, t: 0.55 }],
  crowds: [{ x: 230, z: -398, size: 1.2 }, { s: 2575, side: 1, size: 0.6 }],
};
const varzea: RouteDef = {
  id: 'amazon-varzea', city: 'amazon', land, name: 'Várzea Loop', area: 'Sumaúma Falls', theme: 'varzea',
  closed: true, points: J.routes['amazon-varzea'].points, width: 12.5, barrier: 'wood', bridgeAbove: 2, minY: 1.5,
  wingGates: [{ launch: [-344.3, 543], land: [-115.8, 543] }],
  barrierZones: [{ from: 1195, to: 1318, kind: 'none' }, { from: 1543, to: 1592, kind: 'none' }],
  driftZones: [{ from: 170, to: 520, name: 'Buttress Alley' }, { from: 1050, to: 1160, name: 'Caiman Corner' }],
  ramps: [{ s: 740, kind: 'kicker', len: 17, h: 1.2, w: 6, style: 'earth' }],
  rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.48, lat: 4, r: 4 }],
  crowds: [{ x: -235, z: 518, size: 1 }],
};

function stats(t: Track, label: string) {
  const end = t.closed ? t.n : t.raceEnd + 1;
  let minR = 1e9, minRat = 0, maxG = 0, maxGat = 0, time = 0, tight30 = 0, tight50 = 0;
  let inTight = false;
  let vmin = 1e9, vminAt = 0;
  for (let i = 0; i < end; i++) {
    const r = 1 / Math.max(Math.abs(t.curv[i]), 1e-6);
    if (r < minR) { minR = r; minRat = t.sAt(i); }
    if (r < 50 && !inTight) { tight50++; if (r < 30) tight30++; inTight = true; } else if (r >= 60) inTight = false;
    const g = Math.abs(t.grade[i]);
    if (g > maxG) { maxG = g; maxGat = t.sAt(i); }
    if (!t.closed && (i < t.startIndex || i > t.finishIndex)) continue;
    time += t.ds / Math.max(t.speed[i], 1);
    if (t.speed[i] < vmin) { vmin = t.speed[i]; vminAt = t.sAt(i); }
  }
  let bridge = 0; for (let i = 0; i < end; i++) if (t.bridge[i]) bridge += t.ds;
  const raceLen = t.closed ? t.length : t.sAt(t.finishIndex) - t.sAt(t.startIndex);
  console.log(`${label.padEnd(16)} road ${t.length.toFixed(0)} race ${raceLen.toFixed(0)} | minR ${minR.toFixed(1)} @${minRat.toFixed(0)} | r<50 ${tight50} (r<30 ${tight30}) | max grade ${(maxG * 100).toFixed(1)}% @${maxGat.toFixed(0)} | line-time ${time.toFixed(1)} s, avg ${(raceLen / time * 3.6).toFixed(0)} km/h, vmin ${(vmin * 3.6).toFixed(0)} km/h @${vminAt.toFixed(0)} | bridge ${bridge.toFixed(0)} m | gates ${t.gates.length}`);
  return { minR, maxG, time, raceLen };
}

const t0 = performance.now();
const S = new Track(canopy);
const t1 = performance.now();
const C = new Track(varzea);
const t2 = performance.now();
console.log(`Track build: sprint ${(t1 - t0).toFixed(0)} ms, circuit ${(t2 - t1).toFixed(0)} ms`);
stats(S, 'amazon-canopy');
stats(C, 'amazon-varzea');
for (const city of CITIES) for (const [id, mk] of Object.entries(city.routes)) stats(new Track(mk()), id);

// ---- gates
for (const [T, name] of [[S, 'Leap'], [C, 'Lily']] as [Track, string][]) {
  for (const g of T.gates) {
    const sL = T.sAt(g.launch), sT = T.sAt(g.land);
    console.log(`${name}: lip s ${sL} land s ${sT} span ${g.span.toFixed(1)} apex ${g.apex.toFixed(2)} side ${g.side} start (${g.start.map((v) => v.toFixed(1)).join(', ')}) target (${g.target.map((v) => v.toFixed(1)).join(', ')}) bearing ${(g.bearing * 180 / Math.PI).toFixed(1)}° line speed at lip ${(T.speed[g.launch] * 3.6).toFixed(0)} km/h (min ${(g.minSpeed * 3.6).toFixed(0)}), 80 m before ${(T.speed[T.idx(g.launch - 40)] * 3.6).toFixed(0)}`);
  }
}
// ---- ramps and rings (the real contract)
for (const T of [S, C]) {
  console.log(T.def.id, 'validateRamps:', validateRamps(T).join(' | ') || 'OK', '| validateRings:', validateRings(T).join(' | ') || 'OK');
  console.log('  flight zones', JSON.stringify(rampFlightZones(T.def)));
  console.log('  rings', resolveRings(T).map((q) => q ? `(${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}) yaw ${q.yaw.toFixed(3)}` : 'null').join('; '));
  for (const r of T.def.ramps ?? []) {
    const i = T.idx(Math.round(r.s / T.ds));
    const f = nominalFlight(T, r);
    console.log(`  ramp s ${r.s}: race m ${T.closed ? r.s : r.s - 36}, line speed ${(T.speed[i] * 3.6).toFixed(0)} km/h (wing at ${(RAMP.wingSpeed * 3.6).toFixed(0)}), lip (${f.start.map((v) => v.toFixed(1)).join(', ')}), land (${f.target.map((v) => v.toFixed(1)).join(', ')}), apex ${f.apex.toFixed(1)}, heading ${(T.pointAt(i).heading * 180 / Math.PI).toFixed(0)}°`);
  }
  console.log('  checkpoints', T.checkpoints.map((k) => T.sAt(k)).join(', '));
}

// ---- open edges: lengths, drop beside the road, width, grade, speed
function openEdges(T: Track) {
  const end = T.closed ? T.n : T.raceEnd + 1;
  let run: number[] = [];
  const out: string[] = [];
  const flush = () => {
    if (!run.length) return;
    const a = run[0], b = run[run.length - 1];
    let maxDrop = 0, minHalf = 99, maxG = 0, vmax = 0, vmin = 999, maxK = 0;
    for (const i of run) {
      for (const side of [1, -1]) {
        const p = T.pointAt(i, side * (T.halfW[i] + T.shoulder + 3));
        const below = T.y[i] - Math.max(naturalHeight(p.x, p.z), 0);
        maxDrop = Math.max(maxDrop, below);
      }
      minHalf = Math.min(minHalf, T.halfW[i]);
      maxG = Math.max(maxG, Math.abs(T.grade[i]));
      vmax = Math.max(vmax, T.speed[i]); vmin = Math.min(vmin, T.speed[i]);
      maxK = Math.max(maxK, Math.abs(T.curv[i]));
    }
    out.push(`  open ${T.sAt(a)}-${T.sAt(b)} (${(T.sAt(b) - T.sAt(a)).toFixed(0)} m): drop beside up to ${maxDrop.toFixed(1)} m, halfW >= ${minHalf.toFixed(2)}, max grade ${(maxG * 100).toFixed(1)}%, tightest r ${(1 / Math.max(maxK, 1e-6)).toFixed(0)} m, line speed ${(vmin * 3.6).toFixed(0)}-${(vmax * 3.6).toFixed(0)} km/h`);
    run = [];
  };
  for (let i = 0; i < end; i++) { if (T.barrierAt(i) === 'none') run.push(i); else flush(); }
  flush();
  console.log(T.def.id, 'open edges:'); out.forEach((l) => console.log(l));
}
openEdges(S); openEdges(C);

// ---- the Leap: what is under the glide, and is the falls in the chase camera's frame?
{
  const g = S.gates[0];
  const [x0, y0, z0] = g.start, [x1, y1, z1] = g.target;
  const fx = (x1 - x0) / g.span, fz = (z1 - z0) / g.span;
  const v = 40; // m/s through the glide (fast car)
  const camBack = 5.4 * 1.75 + Math.min(v, 80) * 0.012; // camera.ts: gliding dist
  const camUp = 1.75 + 1.6;
  const vfov = 60 + Math.min(v, 90) * 0.15 + 9; // camera.ts near view while gliding
  const hHalf = Math.atan(Math.tan((vfov / 2) * Math.PI / 180) * 16 / 9) * 180 / Math.PI;
  console.log(`\nLeap glide: span ${g.span.toFixed(0)} m, apex ${g.apex.toFixed(1)}, ~${(g.span / v).toFixed(1)} s at ${v} m/s; chase cam ${camBack.toFixed(1)} m back, vfov ${vfov.toFixed(0)}°, horizontal half-fov ${hHalf.toFixed(1)}° (16:9)`);
  const FALLS = [{ name: 'falls centre', x: 150, y: 24, z: -472 }, { name: 'falls lip W', x: 130, y: 47, z: -472 }, { name: 'falls lip E', x: 170, y: 47, z: -472 }, { name: 'spray (rainbow)', x: 150, y: 3, z: -460 }, { name: 'Mother crown', x: 78, y: 130, z: -508 }];
  let inFrame = FALLS.map(() => 0); let n = 0;
  for (let k = 0; k <= 20; k++) {
    const t = k / 20;
    const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    const y = y0 + (y1 - y0) * t + g.apex * 16 * t * t * (1 - t) * (1 - t);
    const cx = x - fx * camBack, cz = z - fz * camBack, cy = y + camUp;
    const ground = naturalHeight(x, z);
    const parts = FALLS.map((f, j) => {
      const dx = f.x - cx, dz = f.z - cz, dy = f.y - cy;
      const fwd = dx * fx + dz * fz, lat = dx * -fz + dz * fx; // + = right
      const yaw = Math.atan2(lat, fwd) * 180 / Math.PI;
      const pitch = Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI;
      const ok = Math.abs(yaw) < hHalf - 3 && Math.abs(pitch + 8) < vfov / 2;
      if (ok) inFrame[j]++;
      return `${f.name} ${yaw.toFixed(0)}°/${pitch.toFixed(0)}°${ok ? '' : ' OUT'}`;
    });
    n++;
    if (k % 2 === 0) console.log(`  t ${t.toFixed(2)} (${x.toFixed(0)}, ${y.toFixed(1)}, ${z.toFixed(0)}) ground ${ground.toFixed(1)} (${zoneAt(x, z)}), ${(y - Math.max(ground, 0)).toFixed(0)} m up | ${parts.join(' | ')}`);
  }
  console.log('  share of the glide in frame:', FALLS.map((f, j) => `${f.name} ${(100 * inFrame[j] / n).toFixed(0)}%`).join(', '));
  // the approach: the last 200 m before the lip
  for (const back of [200, 150, 100, 60, 30, 0]) {
    const i = g.launch - Math.round(back / S.ds);
    const p = S.pointAt(i);
    const f = FALLS[0];
    const dx = f.x - p.x, dz = f.z - p.z;
    const hx = Math.sin(p.heading), hz = Math.cos(p.heading);
    const yaw = Math.atan2(dx * -hz + dz * hx, dx * hx + dz * hz) * 180 / Math.PI;
    const m = FALLS[4];
    const myaw = Math.atan2((m.x - p.x) * -hz + (m.z - p.z) * hx, (m.x - p.x) * hx + (m.z - p.z) * hz) * 180 / Math.PI;
    console.log(`  approach ${back} m before the lip: road (${p.x.toFixed(0)}, ${p.y.toFixed(1)}, ${p.z.toFixed(0)}) heading ${(p.heading * 180 / Math.PI).toFixed(0)}°, falls at ${yaw.toFixed(0)}° (${Math.hypot(dx, dz).toFixed(0)} m), Mother Tree at ${myaw.toFixed(0)}°, line speed ${(S.speed[i] * 3.6).toFixed(0)} km/h`);
  }
}
