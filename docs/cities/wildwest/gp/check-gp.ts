// Sundown Mesas gameplay checks: builds both routes as ../scripts/check-ww.ts does, then runs the
// gameplay contract's own rules (placements.ts, copied unchanged) on the layout's ramps and on this
// file's proposals; resolves and checks the rings; tests ramp flight zones against overhead
// structures; and measures the speed profile around the places the AI may struggle.
// Run: /home/user/driftwing-gp/node_modules/.bin/tsx check-gp.ts
import { writeFileSync, readFileSync } from 'node:fs';
import { Track, glideShape } from '../scripts/track';
import { sundownRun, goldspurLoop, PORTALS, BENDS, BOOT_HILL } from '../scripts/wwRoutes';
import { naturalHeight } from '../scripts/wwTerrain';
import { PLACES } from '../scripts/wwPlaces';
import { rampSpots, validateRamps, validateRings, resolveRings, rampFlightZones, nominalFlight, RAMP, type RampSite, type RingSite } from './placements';

const lines: string[] = [];
const log = (...a: unknown[]) => { const s = a.map(String).join(' '); lines.push(s); console.log(s); };
const f1 = (v: number) => v.toFixed(1);
const kmh = (v: number) => Math.round(v * 3.6);
/** compass bearing (deg, 0 = north, 90 = east) from a Vehicle-style heading atan2(x, z) in radians */
const compass = (h: number) => (((180 - (h * 180) / Math.PI) % 360) + 360) % 360;

// ---------- build (same two passes as check-ww.ts)
const sOf = (t: Track, p: [number, number]) => Math.round(t.nearestGlobal(p[0], p[1]) * t.ds);
const pre = new Track(sundownRun());
const tunnel = (() => {
  const mid = Math.round((pre.nearestGlobal(PORTALS[0][0], PORTALS[0][1]) + pre.nearestGlobal(PORTALS[1][0], PORTALS[1][1])) / 2);
  const cover = (i: number) => naturalHeight(pre.x[i], pre.z[i]) - pre.y[i];
  let a = mid, b = mid;
  while (a > 0 && cover(a - 1) >= 9) a--;
  while (b < pre.n - 1 && cover(b + 1) >= 9) b++;
  return { from: Math.round(a * pre.ds), to: Math.round(b * pre.ds) };
})();
const bends = { from: sOf(pre, BENDS[0]), to: sOf(pre, BENDS[1]) };
const sprint = new Track(sundownRun(tunnel, bends));
const preC = new Track(goldspurLoop());
const boot = { from: sOf(preC, BOOT_HILL[0]), to: sOf(preC, BOOT_HILL[1]) };
const circuit = new Track(goldspurLoop(boot));
log(`built: sprint n ${sprint.n} ds ${sprint.ds} start s ${f1(sprint.sAt(sprint.startIndex))} finish s ${f1(sprint.sAt(sprint.finishIndex))} raceEnd s ${f1(sprint.sAt(sprint.raceEnd))}; tunnel ${tunnel.from}..${tunnel.to}; bends ${bends.from}..${bends.to}`);
log(`built: circuit n ${circuit.n} lap ${f1(circuit.n * circuit.ds)} m; Boot Hill Bends ${boot.from}..${boot.to}`);
for (const t of [sprint, circuit]) log(`  ${t.def.id} drift zones: ${JSON.stringify(t.zones.map((z) => ({ name: z.name, from: z.from, to: z.to })))}; gates: ${t.gates.map((g) => `kickFrom s ${f1(t.sAt(g.kickFrom))} lip s ${f1(t.sAt(g.launch))} land s ${f1(t.sAt(g.land))}`).join('; ')}`);

const at = (t: Track, s: number) => t.idx(Math.round(s / t.ds));
const spd = (t: Track, s: number) => t.speed[at(t, s)];

// ---------- 1. where a default kicker may go (the contract's rampSpots)
log('\n1. rampSpots (valid lips for a default, full-width kicker), road s:');
for (const t of [sprint, circuit]) {
  const runs = rampSpots(t);
  const s0 = t.closed ? 0 : t.sAt(t.startIndex);
  log(`  ${t.def.id}: ${runs.length ? runs.map((r) => `${f1(r.from)}..${f1(r.to)} (race m ${f1(r.from - s0)}..${f1(r.to - s0)})`).join(', ') : 'none'}`);
}

// ---------- 2. single ramps, each on its own
const show = (t: Track, name: string, r: RampSite) => {
  const p = validateRamps(t, [r]);
  const nf = nominalFlight(t, r);
  const s0 = t.closed ? 0 : t.sAt(t.startIndex);
  log(`  ${name} ${JSON.stringify(r)} race m ${f1(r.s - s0)}, profile ${kmh(spd(t, r.s))} km/h at the lip, min to +110 m ${kmh(Math.min(...Array.from({ length: 56 }, (_, k) => spd(t, r.s + k * 2))))} km/h; nominal flight (${nf.start.map(f1).join(', ')}) -> (${nf.target.map(f1).join(', ')}) apex ${f1(nf.apex)}: ${p.length ? 'FAILS: ' + p.map((q) => q.replace(/^[^:]*: /, '')).join('; ') : 'passes'}`);
  return p.length === 0;
};
log('\n2. the layout\'s ramps, as written and in lane form (lane centre 3.25 m off the middle, w 6 m):');
show(sprint, 'R1 Slickrock, both lanes', { s: 960, kind: 'kicker', style: 'stone' });
show(sprint, 'R1 Slickrock, left lane', { s: 960, kind: 'kicker', lat: -3.25, w: 6, style: 'stone' });
show(sprint, 'R2 Culvert, both lanes', { s: 3034, kind: 'kicker', style: 'planks' });
show(sprint, 'R2 Culvert as a crest', { s: 3034, kind: 'crest' });
show(sprint, 'R4 Ore-cart, right lane', { s: 1652, kind: 'kicker', lat: 3.25, w: 6, style: 'planks' });
show(circuit, 'R3 Cattle Chute, right lane', { s: 700.4, kind: 'kicker', lat: 3.25, w: 6, style: 'planks' });
show(circuit, 'R3 Cattle Chute, both lanes', { s: 700.4, kind: 'kicker', style: 'planks' });

// ---------- 3. scans: every 2 m, both lanes and each lane, for the places this plan needs
const scan = (t: Track, from: number, to: number, mk: (s: number) => RampSite) => {
  const ok: number[] = [];
  for (let s = from; s <= to; s += 2) if (validateRamps(t, [mk(s)]).length === 0) ok.push(s);
  const runs: [number, number][] = [];
  for (const s of ok) { const l = runs[runs.length - 1]; if (l && s - l[1] <= 2) l[1] = s; else runs.push([s, s]); }
  return runs.map(([a, b]) => `${a}..${b}`).join(', ') || 'none';
};
log('\n3. scans (valid lip s, every 2 m):');
log(`  sprint, race m 150..600 (s 186..636), both lanes: ${scan(sprint, 186, 636, (s) => ({ s, kind: 'kicker' }))}`);
log(`  sprint, race m 150..600, left lane:  ${scan(sprint, 186, 636, (s) => ({ s, kind: 'kicker', lat: -3.25, w: 6 }))}`);
log(`  sprint, race m 150..600, right lane: ${scan(sprint, 186, 636, (s) => ({ s, kind: 'kicker', lat: 3.25, w: 6 }))}`);
log(`  sprint, s 880..1060 (Long Wash), both lanes: ${scan(sprint, 880, 1060, (s) => ({ s, kind: 'kicker' }))}`);
log(`  sprint, s 880..1060, left lane: ${scan(sprint, 880, 1060, (s) => ({ s, kind: 'kicker', lat: -3.25, w: 6 }))}`);
log(`  sprint, s 880..1060, flight 40: ${scan(sprint, 880, 1060, (s) => ({ s, kind: 'kicker', flight: 40 }))}`);
log(`  sprint, s 2560..3700 (Sundown Grade), both lanes: ${scan(sprint, 2560, 3700, (s) => ({ s, kind: 'kicker' }))}`);
log(`  circuit, whole lap, right lane: ${scan(circuit, 0, circuit.n * circuit.ds - 2, (s) => ({ s, kind: 'kicker', lat: 3.25, w: 6 }))}`);
log(`  circuit, whole lap, left lane: ${scan(circuit, 0, circuit.n * circuit.ds - 2, (s) => ({ s, kind: 'kicker', lat: -3.25, w: 6 }))}`);
log(`  circuit, s 520..820, flight 50: ${scan(circuit, 520, 820, (s) => ({ s, kind: 'kicker', flight: 50 }))}`);
log(`  circuit, s 520..820, right lane flight 50: ${scan(circuit, 520, 820, (s) => ({ s, kind: 'kicker', lat: 3.25, w: 6, flight: 50 }))}`);

// why the near misses fail
const why = (t: Track, name: string, r: RampSite) => log(`  ${name}: ${validateRamps(t, [r]).map((q) => q.replace(/^[^:]*: /, '')).join('; ') || 'passes'}`);
log('\n   near misses explained:');
for (const s of [400, 450, 480, 500, 520, 560]) why(sprint, `sprint s ${s} both lanes`, { s, kind: 'kicker' });
for (const s of [900, 930, 960, 990]) why(sprint, `sprint s ${s} both lanes`, { s, kind: 'kicker' });
for (const s of [600, 640, 680, 700]) why(circuit, `circuit s ${s} right lane`, { s, kind: 'kicker', lat: 3.25, w: 6 });

// ---------- 4. the proposal
const PROPOSAL = {
  sprint: {
    ramps: [] as RampSite[],
    rings: [] as RingSite[],
  },
  circuit: {
    ramps: [] as RampSite[],
    rings: [] as RingSite[],
  },
};
export { PROPOSAL };
const proposalFile = process.argv[2];
if (proposalFile) {
  const p = JSON.parse(readFileSync(proposalFile, 'utf8'));
  Object.assign(PROPOSAL.sprint, p.sprint); Object.assign(PROPOSAL.circuit, p.circuit);
}
log('\n4. the proposal, validated with the contract (validateRamps + validateRings):');
for (const [t, p] of [[sprint, PROPOSAL.sprint], [circuit, PROPOSAL.circuit]] as const) {
  (t.def as unknown as Record<string, unknown>).ramps = p.ramps;
  (t.def as unknown as Record<string, unknown>).rings = p.rings;
  const rp = validateRamps(t), rg = validateRings(t);
  log(`  ${t.def.id}: ramps ${JSON.stringify(p.ramps)}`);
  log(`  ${t.def.id}: rings ${JSON.stringify(p.rings)}`);
  log(`  ${t.def.id}: ${rp.length + rg.length ? 'FAILS: ' + [...rp, ...rg].join('; ') : 'all pass'}`);
  const pts = resolveRings(t);
  pts.forEach((q, k) => {
    if (!q) return log(`    ring ${k}: unplaced`);
    const i = t.nearestGlobal(q.x, q.z);
    const ground = t.terrainHeight(q.x, q.z, i);
    log(`    ring ${k}: centre (${f1(q.x)}, ${f1(q.y)}, ${f1(q.z)}) facing ${f1(compass(q.yaw))} deg (compass), r ${q.r}; nearest road s ${f1(t.sAt(i))} (${f1(Math.hypot(t.x[i] - q.x, t.z[i] - q.z))} m off it, road y ${f1(t.y[i])}); ${f1(q.y - t.y[i])} m over that road, ${f1(q.y - ground)} m over the ground below`);
  });
  for (const r of p.ramps) {
    const nf = nominalFlight(t, r);
    const iA = at(t, r.s);
    const v0 = Math.min(spd(t, r.s), 55);
    // flight length at the arrival speed, before wingLift: clamp(flight * v / 35, 30, 90)
    const D = Math.max(RAMP.minFlight, Math.min(RAMP.maxFlight, (r.flight ?? RAMP.flight) * v0 / 35));
    log(`    ramp s ${r.s}: lip (${f1(t.x[iA])}, ${f1(t.y[iA])}, ${f1(t.z[iA])}) heading ${f1(compass(Math.atan2(t.tx[iA], t.tz[iA])))} deg (compass); profile ${kmh(spd(t, r.s))} km/h; expected arrival (capped 55 m/s) ${kmh(v0)} km/h -> a ${f1(D)} m flight (wingLift 1), ${f1(D / v0)} s; nominal apex ${f1(nf.apex)} m`);
  }
  for (const z of rampFlightZones(t.def as never)) log(`    flight zone s ${f1(z.from)}..${f1(z.to)} top ${z.top} m: overhead dressing there needs its underside at road + 16 m or more`);
}

// ---------- 5. overhead structures against the flight zones and glides
log('\n5. overhead structures (layout PLACES) and where they cross each route:');
for (const pl of PLACES.filter((q) => q.overhead)) {
  for (const t of [sprint, circuit]) {
    const i = t.nearestGlobal(pl.x, pl.z);
    const d = Math.hypot(t.x[i] - pl.x, t.z[i] - pl.z);
    if (d > Math.max(pl.hx, pl.hz) + 10) continue;
    const s = t.sAt(i);
    const zones = rampFlightZones(t.def as never).filter((z) => s > z.from - 1 && s < z.to + 1);
    log(`  ${pl.name} over ${t.def.id} at s ${f1(s)}, headroom ${pl.overhead!.clear} m${zones.length ? ` INSIDE a ramp flight zone (needs 16 m)` : ''}`);
  }
}

// ---------- 6. the AI's hard places: speed profile and braking
log('\n6. speed profile around the hard places (track.speed, base grip 1.0):');
const prof = (t: Track, name: string, from: number, to: number, step = 20) => {
  const a: string[] = [];
  for (let s = from; s <= to; s += step) a.push(`${s}:${kmh(spd(t, s))}`);
  log(`  ${name}: ${a.join(' ')}`);
};
prof(sprint, 'grid to Depot Corner', 0, 260);
prof(sprint, 'Rail Run to Wash Turn', 260, 840);
prof(sprint, 'Long Wash, R1, into the Bends', 860, 1140);
prof(sprint, 'mine yard and tunnel', 1600, 2000);
prof(sprint, 'east bench to the lip', 1980, 2100, 10);
prof(sprint, 'road round (Ledge, Narrows, landing corner)', 2100, 2500);
prof(sprint, 'landing straight, arch, Grade top', 2480, 2720);
prof(sprint, 'R2 and after', 2980, 3160);
prof(sprint, 'Lake Road to the line', 3700, 4000, 25);
prof(circuit, 'circuit lap', 0, Math.floor(circuit.n * circuit.ds) - 1, 40);
prof(circuit, 'gully gate lip to landing to Church Corner', 900, 1420, 20);

// where the gates' landings hand over to the profile: arrival vs profile and the corner after
for (const t of [sprint, circuit]) for (const g of t.gates) {
  const land = t.sAt(g.land);
  let minAhead = Infinity, minAt = 0;
  for (let s = land; s < land + 250; s += 2) { const v = spd(t, s); if (v < minAhead) { minAhead = v; minAt = s; } }
  log(`  ${t.def.id} gate landing s ${f1(land)}: profile ${kmh(spd(t, land))} km/h there; slowest point in the next 250 m: ${kmh(minAhead)} km/h at s ${minAt} (${f1(minAt - land)} m on); lip profile ${kmh(spd(t, t.sAt(g.launch)))} km/h`);
}

// ---------- 7. camera spots: ground under them and line of sight to their subjects
interface Cam { name: string; route: Track; x: number; y: number; z: number; look: [number, number, number][] }
const CAMS: Cam[] = [];
const g0 = sprint.gates[0];
const glidePt = (g: typeof g0, u: number): [number, number, number] => [
  g.start[0] + (g.target[0] - g.start[0]) * u,
  g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * glideShape(u),
  g.start[2] + (g.target[2] - g.start[2]) * u,
];
const roadPt = (t: Track, s: number, up = 0.75): [number, number, number] => { const i = at(t, s); return [t.x[i], t.y[i] + up, t.z[i]]; };
const camFile = process.argv[3];
if (camFile) {
  const list = JSON.parse(readFileSync(camFile, 'utf8')) as { name: string; route: string; x: number; y: number; z: number; look: (number[] | string)[] }[];
  for (const c of list) {
    const t = c.route === 'circuit' ? circuit : sprint;
    const look = c.look.map((q) => {
      if (typeof q !== 'string') return q as [number, number, number];
      const [kind, v] = q.split(':');
      if (kind === 'glide') return glidePt((t.gates[0]), Number(v));
      if (kind === 'road') return roadPt(t, Number(v));
      throw new Error(q);
    });
    CAMS.push({ name: c.name, route: t, x: c.x, y: c.y, z: c.z, look });
  }
}
const sees = (t: Track, a: [number, number, number], b: [number, number, number]) => {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const n = Math.max(2, Math.ceil(L / 3));
  let hint = t.nearestGlobal(a[0], a[2]);
  for (let k = 1; k < n; k++) {
    const u = k / n;
    if (L * (1 - u) < 3) break;
    const x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, y = a[1] + (b[1] - a[1]) * u;
    hint = t.nearestLocal(x, z, hint, 30);
    if (t.terrainHeight(x, z, hint) > y - 0.1) return false;
  }
  return true;
};
if (CAMS.length) log('\n7. camera spots (ground under the camera, and line of sight to each subject point):');
for (const c of CAMS) {
  const t = c.route;
  const i = t.nearestGlobal(c.x, c.z);
  const ground = t.terrainHeight(c.x, c.z, i);
  const res = c.look.map((p) => `${sees(t, [c.x, c.y, c.z], p) ? 'sees' : 'BLOCKED'} (${p.map((v) => Math.round(v)).join(', ')}) at ${Math.round(Math.hypot(p[0] - c.x, p[2] - c.z))} m`);
  log(`  ${c.name}: (${c.x}, ${c.y}, ${c.z}) ${f1(c.y - ground)} m over the ground (${f1(ground)}), nearest road s ${f1(t.sAt(i))} ${f1(Math.hypot(t.x[i] - c.x, t.z[i] - c.z))} m away: ${res.join('; ')}`);
}

// ---------- 8. the sun against the rings (tod.ts: dayT = (h - 6.2) / 12.9, elevation 0.95 sin(dayT pi) rad,
// bearing 90 + 180 dayT deg + sunYaw); the sky follows the leader's distance in races, time in sunset events
const sunAt = (h: number, sunYaw: number) => {
  const d = (h - 6.2) / 12.9;
  return { el: (0.95 * Math.sin(d * Math.PI) * 180) / Math.PI, brg: 90 + 180 * d + (sunYaw * 180) / Math.PI };
};
const angTo = (p: [number, number, number], c: { x: number; y: number; z: number }) => {
  const dx = c.x - p[0], dz = c.z - p[2], hd = Math.hypot(dx, dz);
  return { el: (Math.atan2(c.y - p[1], hd) * 180) / Math.PI, brg: ((((Math.atan2(dx, -dz) * 180) / Math.PI) % 360) + 360) % 360, dist: hd };
};
interface Ev { name: string; t: Track; from: number; to: number; sunYaw: number; laps: number; frac: (s: number, lap: number) => number }
const lapLen = circuit.n * circuit.ds;
const EVS: Ev[] = [
  { name: 'Sundown Run', t: sprint, from: 18.55, to: 19.15, sunYaw: 0.0816, laps: 1, frac: (s) => (s - 36) / 3940 },
  { name: 'First Light', t: circuit, from: 5.6, to: 6.67, sunYaw: -0.0905, laps: 3, frac: (s, lap) => ((lap - 1) * lapLen + s) / (3 * lapLen) },
  // Beat the Sundown runs on time; at the bronze pace (about 3:00 for 3 laps) distance and time are close enough
  { name: 'Beat the Sundown', t: circuit, from: 18.6, to: 18.97, sunYaw: 0.0816, laps: 3, frac: (s, lap) => ((lap - 1) * lapLen + s) / (3 * lapLen) },
];
log('\n8. the sun against each ring, seen from the car (eye 1.1 m over the road, centred) on the approach:');
for (const ev of EVS) {
  const t = ev.t;
  const rings = resolveRings(t);
  const ramps = ((t.def as unknown as Record<string, unknown>).ramps ?? []) as RampSite[];
  const ringDefs = ((t.def as unknown as Record<string, unknown>).rings ?? []) as RingSite[];
  rings.forEach((q, k) => {
    if (!q) return;
    const rd = ringDefs[k];
    const lipS = rd.ramp !== undefined ? ramps[rd.ramp].s : t.sAt(t.gates[rd.gate ?? 0].launch);
    for (let lap = 1; lap <= ev.laps; lap++) {
      const parts: string[] = [];
      for (const back of [80, 40, 10]) {
        const i = at(t, lipS - back);
        let eye: [number, number, number] = [t.x[i], t.y[i] + 1.1, t.z[i]];
        if (rd.gate !== undefined) {
          // a gate's run-up is its kicker lane: back along the glide's own line from the lip
          const g = t.gates[rd.gate];
          const dx = g.target[0] - g.start[0], dz = g.target[2] - g.start[2], L = Math.hypot(dx, dz);
          const ex = g.start[0] - (dx / L) * back, ez = g.start[2] - (dz / L) * back;
          eye = [ex, t.y[t.nearestLocal(ex, ez, i, 30)] + 1.1, ez];
        }
        const a = angTo(eye, q);
        const sun = sunAt(ev.from + (ev.to - ev.from) * ev.frac(lipS - back, lap), ev.sunYaw);
        const rad = (Math.atan2(q.r, a.dist) * 180) / Math.PI;
        let dB = sun.brg - a.brg; dB = ((dB + 540) % 360) - 180;
        const sep = Math.hypot(dB * Math.cos((a.el * Math.PI) / 180), sun.el - a.el);
        parts.push(`${back} m before the lip: ring at ${f1(a.el)} deg up, ${f1(a.brg)}; sun ${f1(sun.el)} deg at ${f1(sun.brg)}; off-centre ${f1(sep)} deg against a ring radius of ${f1(rad)} deg (${sep < rad ? 'IN the ring' : sep < rad * 2 ? 'beside it' : 'away'}; sun ${dB > 0 ? 'right' : 'left'} by ${f1(Math.abs(dB))} deg, ${sun.el - a.el > 0 ? 'above' : 'below'} by ${f1(Math.abs(sun.el - a.el))})`);
      }
      if (ev.laps > 1 && lap < ev.laps && !/Gully|gate/.test(String(rd.gate))) { /* print every lap */ }
      log(`  ${ev.name}, lap ${lap}, ring ${k} (${rd.ramp !== undefined ? 'ramp ' + rd.ramp : 'gate ' + rd.gate}): ${parts.join(' | ')}`);
    }
  });
}

writeFileSync('/tmp/claude-0/s/739445758018/scratchpad/cities/wildwest/gp/check-gp-output.txt', lines.join('\n') + '\n');
