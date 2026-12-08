// Sundown Mesas layout checks: builds both routes with the game's Track (copied, plus tunnels),
// prints their numbers next to the current routes', and tests the set pieces: the Sundown Leap,
// the tunnel's rock cover, the trestles, the arch, landmark clearances, sightlines and the sun.
// Run: ../../../../../../home/user/driftwing-gp/node_modules/.bin/tsx check-ww.ts [--maps]
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { Track, glideShape } from './track';
import { sundownRun, goldspurLoop, PORTALS, BENDS, BOOT_HILL, LEAP_Z } from './wwRoutes';
import { stats } from './stats-lib';
import { naturalHeight, RAILWAY, MESAS, GORGE, gorgeAt, gorgeCentreX } from './wwTerrain';
import { PLACES, RAMPS } from './wwPlaces';

const OUT = '/tmp/claude-0/s/739445758018/scratchpad/cities/wildwest';
const SCENERY_CLEARANCE = 4;
let fails = 0;
const fail = (msg: string) => { fails++; console.log('  FAIL ' + msg); };
const f1 = (v: number) => v.toFixed(1);

// ---------- build: first pass finds the tunnel and drift zone spans, second pass uses them
const sOf = (t: Track, p: [number, number]) => Math.round(t.nearestGlobal(p[0], p[1]) * t.ds);
const pre = new Track(sundownRun());
// the portals: from the tunnel's middle outwards while there is at least 9 m of rock over the road
const tunnel = (() => {
  const mid = Math.round((pre.nearestGlobal(PORTALS[0][0], PORTALS[0][1]) + pre.nearestGlobal(PORTALS[1][0], PORTALS[1][1])) / 2);
  const cover = (i: number) => naturalHeight(pre.x[i], pre.z[i]) - pre.y[i];
  let a = mid, b = mid;
  while (a > 0 && cover(a - 1) >= 9) a--;
  while (b < pre.n - 1 && cover(b + 1) >= 9) b++;
  console.log(`portals found at (${f1(pre.x[a])}, ${f1(pre.z[a])}) road ${f1(pre.y[a])} m and (${f1(pre.x[b])}, ${f1(pre.z[b])}) road ${f1(pre.y[b])} m`);
  return { from: Math.round(a * pre.ds), to: Math.round(b * pre.ds) };
})();
const bends = { from: sOf(pre, BENDS[0]), to: sOf(pre, BENDS[1]) };
const sprint = new Track(sundownRun(tunnel, bends));
const preC = new Track(goldspurLoop());
const boot = { from: sOf(preC, BOOT_HILL[0]), to: sOf(preC, BOOT_HILL[1]) };
const circuit = new Track(goldspurLoop(boot));
console.log(`tunnel span s ${tunnel.from}..${tunnel.to} (${tunnel.to - tunnel.from} m); Prospector's Bends s ${bends.from}..${bends.to}; Boot Hill Bends s ${boot.from}..${boot.to}`);

// ---------- route numbers
for (const t of [sprint, circuit]) {
  const s = stats(t as never);
  const { cornerList, ...rest } = s;
  console.log(JSON.stringify(rest));
  console.log('  corners (start m: min radius m / turn deg / AI min km/h):', cornerList.map((c) => `${c.at}:${c.r}/${c.turnDeg}/${c.vmin}`).join(' '));
  if (s.crossings.length) fail(`${t.def.id} crosses itself: ${JSON.stringify(s.crossings)}`);
  if (s.maxGradePct > 13.01) fail(`${t.def.id} grade ${s.maxGradePct}%`);
  console.log(`  start s ${f1(t.startIndex * t.ds)} finish s ${f1(t.finishIndex * t.ds)} checkpoints ${t.checkpoints.length} walls ${t.walls.length} raceEnd s ${f1(t.raceEnd * t.ds)} total with run-off ${f1((t.n - 1) * t.ds)}`);
}

// ---------- the Sundown Leap and the gully gate
const gateReport = (t: Track) => {
  for (const g of t.gates) {
    const sL = g.launch * t.ds, sT = g.land * t.ds;
    const detour = t.closed ? ((g.land - g.launch + t.n) % t.n) * t.ds : sT - sL;
    let minClear = Infinity, at = 0;
    for (let k = 1; k < 200; k++) {
      const u = k / 200;
      const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
      const y = g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * glideShape(u);
      const c = y - t.terrainHeight(x, z);
      if (c < minClear && u > 0.05 && u < 0.95) { minClear = c; at = u; }
    }
    const bearingDeg = ((g.bearing * 180) / Math.PI + 360) % 360;
    console.log(`  gate on ${t.def.id}: lip s ${f1(sL)} land s ${f1(sT)} side ${g.side} inSide ${g.inSide} span ${f1(g.span)} m apex ${f1(g.apex)} m`
      + ` lip (${g.start.map(f1).join(', ')}) target (${g.target.map(f1).join(', ')}) bearing(atan2 dx,dz) ${f1(bearingDeg)} deg;`
      + ` road detour ${f1(detour)} m, saves ${f1(detour - g.span)} m; least clearance over the ground ${f1(minClear)} m at ${f1(at * 100)} %;`
      + ` gaps ${JSON.stringify(g.gaps.map((q) => ({ from: Math.round(q.from * t.ds), to: Math.round(q.to * t.ds), side: q.side })))}`);
  }
};
console.log('\nwing gates');
gateReport(sprint); gateReport(circuit);

// the glide over the gorge against the Sundown Trestle: the train's track at z -510
{
  const g = sprint.gates[0];
  let best = Infinity, bu = 0, by = 0;
  for (let k = 0; k <= 400; k++) {
    const u = k / 400;
    const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
    const y = g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * glideShape(u);
    if (x > -1572 || x < -1742) continue;
    const d = Math.hypot(z - -510, y - (150.5 + 4.6)); // to the top of a locomotive's stack
    if (d < best) { best = d; bu = u; by = y; }
  }
  console.log(`  Sundown Trestle: nearest the glide comes to a locomotive's stack top (150.5 + 4.6 m) is ${f1(best)} m, at ${f1(bu * 100)} % (glide height ${f1(by)} m, ${f1(by - 155.1)} m above the stack)`);
  const gc = gorgeCentreX(LEAP_Z), gq = gorgeAt(gc, LEAP_Z)!;
  const ringY = g.start[1] + (g.target[1] - g.start[1]) * ((g.start[0] - gc) / (g.start[0] - g.target[0])) + g.apex * glideShape((g.start[0] - gc) / (g.start[0] - g.target[0]));
  console.log(`  gorge at the leap: centre x ${f1(gc)}, rim half width ${f1(gq.w * 1.02)} m, river ${f1(gq.water)} m; the glide over the centre is at ${f1(ringY)} m (Sundown Ring centre there), ${f1(ringY - gq.water)} m over the water`);
  if (g.span < 140 || g.span > 260) fail('leap span out of range');
}

// ---------- tunnel rock cover, bridges, the Washout Trestle
console.log('\nstructures');
{
  const t = sprint;
  let minCover = Infinity, at = 0;
  for (let s = tunnel.from + 6; s <= tunnel.to - 6; s += 2) {
    const i = Math.round(s / t.ds);
    const c = naturalHeight(t.x[i], t.z[i]) - t.y[i];
    if (c < minCover) { minCover = c; at = s; }
  }
  const iA = Math.round(tunnel.from / t.ds), iB = Math.round(tunnel.to / t.ds);
  console.log(`  Last Chance Tunnel: ${tunnel.to - tunnel.from} m, road ${f1(t.y[iA])} -> ${f1(t.y[iB])} m; least rock over the road ${f1(minCover)} m at s ${at}; ground over the portals ${f1(naturalHeight(t.x[iA], t.z[iA]) - t.y[iA])} m (east) and ${f1(naturalHeight(t.x[iB], t.z[iB]) - t.y[iB])} m (west)`);
  if (minCover < 12) fail('tunnel cover under 12 m');
  for (const tr of [sprint, circuit]) {
    let run = -1;
    for (let i = 0; i <= tr.n; i++) {
      const on = i < tr.n && tr.bridge[i];
      if (on && run < 0) run = i;
      if (!on && run >= 0) {
        let lo = Infinity, ylo = 0;
        for (let k = run; k < i; k++) { const h = naturalHeight(tr.x[k], tr.z[k]); if (h < lo) { lo = h; ylo = tr.y[k]; } }
        console.log(`  bridge on ${tr.def.id}: s ${f1(run * tr.ds)}..${f1(i * tr.ds)} (${f1((i - run) * tr.ds)} m) at (${f1(tr.x[run])}, ${f1(tr.z[run])})..(${f1(tr.x[i - 1])}, ${f1(tr.z[i - 1])}), deck ${f1(tr.y[run])}..${f1(tr.y[i - 1])} m, ${f1(ylo - lo)} m over the lowest ground`);
        run = -1;
      }
    }
  }
  // where the road passes under the railway (the Washout Trestle)
  const segX = (ax: number, az: number, bx: number, bz: number, cx: number, cz: number, dx: number, dz: number) => {
    const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
    if (Math.abs(d) < 1e-9) return null;
    const u = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d;
    const v = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
    return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? { u, v } : null;
  };
  for (const tr of [sprint, circuit]) {
    for (let i = 0; i < tr.n - 1; i++) for (let k = 0; k < RAILWAY.length - 1; k++) {
      const a = RAILWAY[k], b = RAILWAY[k + 1];
      const hit = segX(tr.x[i], tr.z[i], tr.x[i + 1], tr.z[i + 1], a.x, a.z, b.x, b.z);
      if (!hit) continue;
      const railY = a.y + (b.y - a.y) * hit.v, roadY = tr.y[i];
      console.log(`  ${tr.def.id} meets the railway at (${f1(tr.x[i])}, ${f1(tr.z[i])}) s ${f1(i * tr.ds)}: rail ${f1(railY)} m (${a.kind}), road ${f1(roadY)} m, headroom under a 1.6 m deck ${f1(railY - 1.6 - roadY)} m`);
      if (a.kind !== 'trestle' || railY - 1.6 - roadY < 5.5) fail('road meets the railway without a trestle over it');
    }
  }
  // the railway's distance from the roads elsewhere
  for (const tr of [sprint, circuit]) {
    let best = Infinity, bx = 0, bz = 0;
    for (let k = 0; k < RAILWAY.length - 1; k++) {
      const a = RAILWAY[k], b = RAILWAY[k + 1];
      const L = Math.hypot(b.x - a.x, b.z - a.z);
      for (let d = 0; d < L; d += 4) {
        const x = a.x + ((b.x - a.x) * d) / L, z = a.z + ((b.z - a.z) * d) / L;
        if (x > 600 || x < -3700) continue;
        if (Math.hypot(x + 610, z + 237) < 70) continue; // the Washout Trestle itself
        const i = tr.nearestGlobal(x, z);
        const e = Math.hypot(tr.x[i] - x, tr.z[i] - z) - tr.halfW[i] - tr.shoulder;
        if (e < best) { best = e; bx = x; bz = z; }
      }
    }
    console.log(`  railway centre to ${tr.def.id}'s corridor edge: at least ${f1(best)} m (at ${f1(bx)}, ${f1(bz)})`);
    if (best < SCENERY_CLEARANCE + 3) fail('railway too close to a road');
  }
}

// ---------- the gorge rim beside the Ledge and the west rim road
{
  const t = sprint;
  let eMin = Infinity, wMin = Infinity, eAt = 0, wAt = 0;
  for (let i = 0; i < t.raceEnd; i++) {
    const g = gorgeAt(t.x[i], t.z[i]);
    let nearBridge = false;
    for (let k = -8; k <= 8; k++) if (t.bridge[t.idx(i + k)]) nearBridge = true;
    if (!g || nearBridge) continue;
    const toRim = g.d - g.w * 1.02 - t.halfW[i] - t.shoulder;
    if (t.x[i] > gorgeCentreX(t.z[i])) { if (toRim < eMin) { eMin = toRim; eAt = i; } } else if (toRim < wMin) { wMin = toRim; wAt = i; }
  }
  console.log(`  gorge rim from the corridor edge: east side ${f1(eMin)} m at s ${f1(eAt * t.ds)} (${f1(t.x[eAt])}, ${f1(t.z[eAt])}); west side ${f1(wMin)} m at s ${f1(wAt * t.ds)} (${f1(t.x[wAt])}, ${f1(t.z[wAt])})`);
}

// ---------- landmark clearances against both roads
console.log('\nplacement clearances (from the corridor: asphalt + shoulder; 4 m needed)');
const rectDist = (p: (typeof PLACES)[number], x: number, z: number) => {
  const c = Math.cos(-(p.rot ?? 0)), s = Math.sin(-(p.rot ?? 0));
  const dx = x - p.x, dz = z - p.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return Math.hypot(Math.max(0, Math.abs(lx) - p.hx), Math.max(0, Math.abs(lz) - p.hz));
};
for (const p of PLACES) {
  // dust devils wander inside their box: keep the whole box 10 m off the road
  const need = p.name.startsWith('Dust devil') ? 10 : SCENERY_CLEARANCE;
  const res: string[] = [];
  for (const t of [sprint, circuit]) {
    let best = Infinity, bi = 0;
    const end = t.closed ? t.n : t.n;
    for (let i = 0; i < end; i++) {
      const d = rectDist(p, t.x[i], t.z[i]) - t.halfW[i] - t.shoulder;
      if (d < best) { best = d; bi = i; }
    }
    res.push(`${t.def.id} ${f1(best)} m (s ${Math.round(bi * t.ds)}, road ${f1(t.y[bi])} m)`);
    if (!p.overhead && best < need && !p.name.startsWith('Cattle Chute') && !p.name.startsWith('Culvert Jump')) fail(`${p.name} is ${f1(best)} m from ${t.def.id}`);
  }
  console.log(`  ${p.name.padEnd(34)} ${res.join('; ')}${p.overhead ? `  [overhead: ${p.overhead.over}, headroom ${p.overhead.clear} m]` : ''}`);
}

// ---------- sun and sightlines
console.log('\nsun and sightlines');
const SWEEP = [18.55, 19.15];
const total = sprint.raceEnd * sprint.ds;
const g0 = sprint.gates[0];
const pLeap = (g0.launch * sprint.ds) / total;
const hourAt = (p: number) => SWEEP[0] + (SWEEP[1] - SWEEP[0]) * p;
const dayT = (h: number) => (h - 6.2) / 12.9;
const bearingAz = Math.atan2(g0.target[2] - g0.start[2], g0.target[0] - g0.start[0]); // az of the glide in the sun's formula (x = cos, z = sin)
const sunYaw = bearingAz - dayT(hourAt(pLeap)) * Math.PI;
const sunDir = (h: number) => {
  const e = Math.sin(dayT(h) * Math.PI) * 0.95, az = dayT(h) * Math.PI + sunYaw;
  return { e, az, d: [Math.cos(az) * Math.cos(e), Math.sin(e), Math.sin(az) * Math.cos(e)] };
};
const deg = (r: number) => (r * 180) / Math.PI;
const compass = (dx: number, dz: number) => ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
const yawN = ((sunYaw % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
console.log(`  hero event sweep ${SWEEP[0]} -> ${SWEEP[1]} h on Sundown Run; the lip is at progress ${f1(pLeap * 100)} % -> ${hourAt(pLeap).toFixed(3)} h; sunYaw ${yawN.toFixed(4)} rad puts the sun on the glide's bearing`);
for (const [label, p] of [['start', 0], ['Depot Corner', 150 / total], ['east bench', 2000 / total], ['the lip', pLeap], ['landing', (g0.land * sprint.ds) / total], ['finish', 1]] as [string, number][]) {
  const s = sunDir(hourAt(p));
  console.log(`  ${label.padEnd(13)} p ${f1(p * 100).padStart(5)} %  ${hourAt(p).toFixed(2)} h  sun elevation ${f1(deg(s.e))} deg, compass ${f1(compass(s.d[0], s.d[2]))} deg`);
}
// the sun's height down Sundown Grade and the Lake Road: where it meets the Ember Range's ridge
// (1.6-2.2 deg) and sinks into the Sundown Notch (0.6 deg)
console.log('  sun down the west bench: ' + [2556, 2700, 2876, 3036, 3200, 3365, 3500, 3665, 3800, 3976].map((s) => {
  const sd = sunDir(hourAt(s / total));
  return `s ${s} ${f1(deg(sd.e))} deg @ ${f1(compass(sd.d[0], sd.d[2]))}`;
}).join(', '));
const ground = (x: number, z: number) => Math.max(sprint.terrainHeight(x, z), circuit.terrainHeight(x, z) === naturalHeight(x, z) ? -1e9 : circuit.terrainHeight(x, z));
const sight = (label: string, from: number[], to: number[] | null, dir?: number[], range = 4200) => {
  const d = to ? [to[0] - from[0], to[1] - from[1], to[2] - from[2]] : dir!;
  const L = to ? Math.hypot(d[0], d[1], d[2]) : range;
  const u = d.map((v) => v / Math.hypot(d[0], d[1], d[2]));
  for (let s = 8; s < L - 4; s += 4) {
    const x = from[0] + u[0] * s, y = from[1] + u[1] * s, z = from[2] + u[2] * s;
    const h = ground(x, z);
    if (h > y && to && L - s < 20) { console.log(`  ${label}: reaches the face itself (${f1(L - s)} m short of the aim point)`); return true; }
    if (h > y) { console.log(`  ${label}: BLOCKED by ground at (${f1(x)}, ${f1(z)}) ${f1(h)} m vs the line at ${f1(y)} m, ${f1(s)} m out`); return false; }
  }
  console.log(`  ${label}: clear over ${f1(L)} m`);
  return true;
};
const lip = g0.start;
const eye = (x: number, z: number, t: Track) => { const i = t.nearestGlobal(x, z); return [t.x[i], t.y[i] + 1.3, t.z[i]]; };
const sLeap = sunDir(hourAt(pLeap));
sight('lip -> sun (4.2 km)', [lip[0], lip[1] + 1.2, lip[2]], null, sLeap.d);
const archFrom = (p: number[]) => {
  // the opening: from the road under the arch (149.7 m) to 34 m above it
  const top = Math.atan2(149.7 + 34 - p[1], Math.hypot(-1862 - p[0], -560 - p[2])), bot = Math.atan2(149.7 - p[1], Math.hypot(-1862 - p[0], -560 - p[2]));
  return `${f1(deg(bot))}..${f1(deg(top))} deg`;
};
console.log(`  arch opening seen from the lip spans elevation ${archFrom([lip[0], lip[1] + 1.2, lip[2]])}; mid-glide ${(() => { const u = 0.5; const x = lip[0] + (g0.target[0] - lip[0]) * u, z = lip[2] + (g0.target[2] - lip[2]) * u, y = lip[1] + (g0.target[1] - lip[1]) * u + g0.apex; return archFrom([x, y, z]); })()}; the sun is at ${f1(deg(sLeap.e))} deg`);
sight('west portal -> Sundown Arch top', eye(-1468, -560, sprint), [-1862, 175, -560]);
sight('west portal -> sun', eye(-1468, -560, sprint), null, sLeap.d);
sight('grid -> water tower top', [2.6, 121.3, 52], [8, 140, -221]);
// a cliff face: walking from (x, z) towards (x, z + dz) until the ground falls below `level`
const face = (x: number, z: number, dz: number, level: number) => { let zz = z; while (naturalHeight(x, zz) > level && Math.abs(zz - z) < 2000) zz += Math.sign(dz) * 2; return [x, level, zz - Math.sign(dz) * 3]; };
sight('grid -> Broken Bow Mesa south face', [2.6, 121.3, 52], face(-650, -1650, 1, 240));
sight('Rail Run -> Broken Bow Mesa south face', eye(-300, -165, sprint), face(-700, -1650, 1, 240));
sight('Bends -> Last Chance Reef east face', eye(-870, -478, sprint), (() => { let x = -1352; while (naturalHeight(x, -640) > 190) x += 2; return [x - 3, 190, -640]; })());
sight('lip -> Redhorse Mesa east face', [lip[0], lip[1] + 1.2, lip[2]], (() => { let x = -2050; while (naturalHeight(x, -1150) > 195) x += 2; return [x - 3, 195, -1150]; })());
sight('mine yard -> headframe top', eye(-1150, -575, sprint), [-1162, 158 + 22, -618]);
sight('lip -> Sundown Trestle middle', [lip[0], lip[1] + 1.2, lip[2]], [-1657, 152, -510]);
sight('landing -> flats horizon (due west)', eye(-1790, -560, sprint), null, [-1, -0.004, 0]);
sight('finish -> horizon (due west)', eye(-3230, -552, sprint), null, [-1, 0.002, 0], 4000);
sight('gully lip -> landing', eye(-262, 216, circuit), eye(-102, 216, circuit));

// ---------- ramps and rings: where they sit on the built roads
console.log('\nramps and rings');
const at = (t: Track, x: number, z: number) => {
  const i = t.nearestGlobal(x, z), n = t.idx(i + 1);
  const hdg = compass(t.x[n] - t.x[i], t.z[n] - t.z[i]);
  return { i, s: i * t.ds, x: t.x[i], y: t.y[i], z: t.z[i], hdg, r: 1 / Math.max(1e-6, Math.abs(t.curv[i])) };
};
for (const r of RAMPS) {
  const t = r.route === 'sundown' ? sprint : circuit;
  const p = at(t, r.at[0], r.at[1]);
  const land = at(t, t.x[t.idx(p.i + 18)], t.z[t.idx(p.i + 18)]);
  console.log(`  ${r.id} ${r.name} (${r.route}, ${r.lane} lane): s ${f1(p.s)} at (${f1(p.x)}, ${f1(p.z)}) road ${f1(p.y)} m, heading ${f1(p.hdg)} deg (compass), road radius ${p.r > 2000 ? 'straight' : f1(p.r) + ' m'}, grade ${f1(t.grade[p.i] * 100)} %; landing zone s ${f1(land.s)}..${f1(land.s + 30)}`);
  // a straight hop from the lane's middle: how far along the launch line the road stays under the car
  // (the car's middle within the wall line less 1 m), and how far the road falls below the line
  const n = t.idx(p.i + 1);
  const hx0 = t.x[n] - t.x[p.i], hz0 = t.z[n] - t.z[p.i], hl = Math.hypot(hx0, hz0), hx = hx0 / hl, hz = hz0 / hl;
  const lane = r.lane === 'left' ? -3.25 : r.lane === 'right' ? 3.25 : 0; // lat > 0 is the right
  const sx = p.x + t.rx[p.i] * lane, sz = p.z + t.rz[p.i] * lane;
  let hint = p.i, reach = 0;
  const drops: string[] = [];
  for (let d = 2; d <= 240; d += 2) {
    const x = sx + hx * d, z = sz + hz * d;
    hint = t.nearestLocal(x, z, hint, 12);
    const q = t.project(x, z, hint);
    if (Math.abs(q.lat) > t.wallOffset(q.a) - 1) break;
    reach = d;
    if (d % 30 === 0) drops.push(`${d} m: ${f1(p.y + t.grade[p.i] * d - t.y[q.a])}`);
  }
  console.log(`     a straight hop from the lane's middle stays over the road for ${reach} m; the road below the launch line's grade (m): ${drops.join(', ')}`);
}
{
  const g = sprint.gates[0];
  const u = (g.start[0] - gorgeCentreX(LEAP_Z)) / (g.start[0] - g.target[0]);
  const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
  const y = g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * glideShape(u);
  console.log(`  Ring A Sundown Ring: on the glide line at ${f1(u * 100)} % of the span, (${f1(x)}, ${f1(y)}, ${f1(z)}), facing compass ${f1(compass(g.target[0] - g.start[0], g.target[2] - g.start[2]))} deg`);
  for (const [id, name, rid, ahead, up] of [['B', 'Culvert Ring', 'R2', 30, 5.5], ['C', 'Chute Ring', 'R3', 28, 4.5]] as [string, string, string, number, number][]) {
    const r = RAMPS.find((q) => q.id === rid)!;
    const t = r.route === 'sundown' ? sprint : circuit;
    const p = at(t, r.at[0], r.at[1]);
    const k = t.idx(p.i + Math.round(ahead / t.ds));
    console.log(`  Ring ${id} ${name}: ${ahead} m past ${rid}, (${f1(t.x[k])}, ${f1(t.y[k] + up)}, ${f1(t.z[k])}), ${up} m over the road, facing compass ${f1(compass(t.x[t.idx(k + 1)] - t.x[k], t.z[t.idx(k + 1)] - t.z[k]))} deg`);
  }
  const gc = circuit.gates[0];
  console.log(`  grid: sprint rows at s ${f1(sprint.startIndex * sprint.ds - 2)}, ${f1(sprint.startIndex * sprint.ds - 12)}, ${f1(sprint.startIndex * sprint.ds - 22)} (lateral +-2.6 m); line at (${f1(sprint.x[sprint.startIndex])}, ${f1(sprint.z[sprint.startIndex])}); finish at (${f1(sprint.x[sprint.finishIndex])}, ${f1(sprint.y[sprint.finishIndex])}, ${f1(sprint.z[sprint.finishIndex])}); run-off end (${f1(sprint.x[sprint.n - 1])}, ${f1(sprint.z[sprint.n - 1])})`);
  console.log(`  circuit grid rows at idx -3, -8, -13 (s ${[3, 8, 13].map((k) => f1((circuit.n - k) * circuit.ds)).join(', ')}); gully gate lip (${f1(gc.start[0])}, ${f1(gc.start[2])})`);
}

// ---------- summary
console.log(`\n${fails} check(s) failed`);

// ---------- maps
if (process.argv.includes('--maps')) {
  const png = (W: number, H: number, rgb: Uint8Array) => {
    const raw = Buffer.alloc((W * 3 + 1) * H);
    for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; Buffer.from(rgb.subarray(y * W * 3, (y + 1) * W * 3)).copy(raw, y * (W * 3 + 1) + 1); }
    const crcT = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
    const crc = (b: Buffer) => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
    const chunk = (type: string, data: Buffer) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'ascii'); data.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
  };
  const render = (file: string, x0: number, z0: number, x1: number, z1: number, mpp: number) => {
    const W = Math.ceil((x1 - x0) / mpp), H = Math.ceil((z1 - z0) / mpp);
    const img = new Uint8Array(W * H * 3);
    const hs = new Float32Array((W + 1) * (H + 1));
    for (let py = 0; py <= H; py++) for (let px = 0; px <= W; px++) hs[py * (W + 1) + px] = sprint.terrainHeight(x0 + px * mpp, z0 + py * mpp);
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const h = hs[py * (W + 1) + px], hx = hs[py * (W + 1) + px + 1] - h, hz = hs[(py + 1) * (W + 1) + px] - h;
      const slope = Math.hypot(hx, hz) / mpp;
      const shade = Math.max(0.35, Math.min(1.25, 1 + (hx * 0.7 + hz * 0.3) / mpp * 0.9)); // light from the west, low
      const t = Math.max(0, Math.min(1, (h - 70) / 200));
      let r = 225 - 40 * t, gg = 196 - 90 * t, b = 150 - 80 * t; // pale sand -> red rock
      if (slope > 1.2) { r = 170; gg = 80; b = 55; } // cliffs
      const x = x0 + px * mpp, z = z0 + py * mpp;
      const gq = gorgeAt(x, z);
      if (gq && h < gq.water + 0.2) { r = 60; gg = 120; b = 150; }
      if (Math.round(h) % 10 === 0 && slope < 1.2) { r *= 0.9; gg *= 0.9; b *= 0.9; }
      const o = (py * W + px) * 3; img[o] = Math.min(255, r * shade); img[o + 1] = Math.min(255, gg * shade); img[o + 2] = Math.min(255, b * shade);
    }
    const dot = (x: number, z: number, c: number[], rad = 0) => {
      const px = Math.round((x - x0) / mpp), py = Math.round((z - z0) / mpp);
      for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
        const X = px + dx, Y = py + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const o = (Y * W + X) * 3; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2];
      }
    };
    const line = (ax: number, az: number, bx: number, bz: number, c: number[], rad = 0, dash = 0) => {
      const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / (mpp * 0.5)));
      for (let k = 0; k <= n; k++) { if (dash && Math.floor((k * L) / n / dash) % 2) continue; dot(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, c, rad); }
    };
    // places
    for (const p of PLACES) {
      const c = Math.cos(p.rot ?? 0), s = Math.sin(p.rot ?? 0);
      const corner = (sx: number, sz: number) => [p.x + sx * p.hx * c - sz * p.hz * s, p.z + sx * p.hx * s + sz * p.hz * c];
      const k = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
      const col = p.group === 'gameplay' ? [255, 0, 200] : p.overhead ? [255, 140, 0] : [255, 255, 255];
      for (let q = 0; q < 4; q++) line(k[q][0], k[q][1], k[(q + 1) % 4][0], k[(q + 1) % 4][1], col, 0);
    }
    // railway
    for (let k = 0; k < RAILWAY.length - 1; k++) {
      const a = RAILWAY[k], b = RAILWAY[k + 1];
      line(a.x, a.z, b.x, b.z, a.kind === 'trestle' ? [140, 70, 20] : a.kind === 'notch' ? [90, 40, 90] : [30, 30, 30], a.kind === 'grade' ? 0 : 1, a.kind === 'grade' ? 6 : 0);
    }
    // roads
    for (const t of [circuit, sprint]) {
      for (let i = 0; i < t.n; i++) {
        const inTun = t === sprint && i * t.ds > tunnel.from && i * t.ds < tunnel.to;
        const c = inTun ? [70, 0, 110] : t.bridge[i] ? [255, 120, 0] : i > t.raceEnd ? [150, 150, 150] : t === sprint ? [40, 40, 50] : [0, 70, 160];
        const r = Math.max(0, Math.round(t.halfW[i] / mpp) - 1);
        dot(t.x[i], t.z[i], c, Math.min(r, 6));
      }
      for (const g of t.gates) line(g.start[0], g.start[2], g.target[0], g.target[2], [0, 230, 255], 0, 4);
      for (const ci of t.checkpoints) dot(t.x[ci], t.z[ci], [255, 255, 0], 2);
      dot(t.x[t.startIndex], t.z[t.startIndex], [0, 255, 0], 4);
      if (!t.closed) dot(t.x[t.finishIndex], t.z[t.finishIndex], [255, 0, 0], 4);
    }
    for (const r of RAMPS) dot(r.at[0], r.at[1], [255, 0, 200], 3);
    writeFileSync(file, png(W, H, img));
    console.log(`map ${file} ${W}x${H}`);
  };
  render(`${OUT}/map-region.png`, -3500, -1400, 600, 900, 2.6);
  render(`${OUT}/map-gorge.png`, -1950, -820, -1450, -440, 0.5);
  render(`${OUT}/map-town.png`, -420, -270, 140, 290, 0.5);
  render(`${OUT}/map-mine.png`, -1320, -720, -560, -150, 0.8);
}
