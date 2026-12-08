// Writes routes.json (every control point, the RouteDef fields and the framework additions) and prints
// the tables LAYOUT.md quotes: key points every 100 m, glide checks for gates and ramps, ring sites.
// Run from this folder: npx --prefix /home/user/driftwing-gp tsx export.ts
import { writeFileSync } from 'node:fs';
import { Track as TrackBay, TrackKnobs } from './trackBay.ts';
import { lanternCircuit, foglineSprint, BRIDGE, type BayRoute } from './bayRoutes.ts';
import { bayHeight, RESERVOIR } from './bayRegion.ts';
import { glideShape } from '/home/user/driftwing-gp/src/world/track.ts';

const OUT = '/tmp/claude-0/s/739445758018/scratchpad/cities/baycity/routes.json';
const f1 = (v: number) => Math.round(v * 10) / 10;
const deg = (r: number) => (r * 180) / Math.PI;
const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
// the game's yaw convention (physics, gate bearing): atan2(dx, dz), 0 = south (+z), +90 deg = east (+x)
const yawAt = (t: any, i: number) => Math.atan2(t.tx[i], t.tz[i]);
const ground = (x: number, z: number) => {
  let g = bayHeight(x, z);
  const re = Math.hypot((x - RESERVOIR.x) / RESERVOIR.rx, (z - RESERVOIR.z) / RESERVOIR.rz);
  if (re < 0.89) g = Math.max(g, RESERVOIR.pondY); // the pond's surface
  return Math.max(0, g); // the sea
};
function build(def: BayRoute, withRamps: boolean) {
  const d: BayRoute = { ...def, wingGates: [...(def.wingGates ?? []), ...(withRamps ? def.ramps ?? [] : [])] };
  TrackKnobs.on = true;
  const t: any = new TrackBay(d);
  TrackKnobs.on = false;
  return t;
}
const json: any[] = [];
for (const def of [foglineSprint(), lanternCircuit()]) {
  const t = build(def, false), tr = build(def, true);
  const nGates = (def.wingGates ?? []).length;
  const barrierAt = (s: number) => (def.barrierZones ?? []).find((z) => s >= z.from && s < z.to)?.kind ?? def.barrier;
  console.log(`\n=== ${def.name} (${def.id}), ${def.points.length} control points, race ${(t.closed ? t.length : (t.finishIndex - t.startIndex) * t.ds).toFixed(0)} m`);
  console.log('| s (m) | x | z | y | width (m) | grade | radius | barrier | note |');
  console.log('|---:|---:|---:|---:|---:|---:|---:|---|---|');
  const marksAt = new Map<number, string>();
  for (const [k, v] of Object.entries(def.marks)) marksAt.set(Math.round(v / t.ds), k);
  const rows = new Set<number>();
  for (let s = 0; s <= t.raceEnd * t.ds; s += 100) rows.add(Math.round(s / t.ds));
  for (const i of marksAt.keys()) rows.add(i);
  if (!t.closed) { rows.add(t.startIndex); rows.add(t.finishIndex); rows.add(t.raceEnd); }
  for (const i of [...rows].sort((a, b) => a - b)) {
    if (i < 0 || i > t.raceEnd) continue;
    const k = t.curv[i], r = Math.abs(k) < 1 / 2000 ? '' : `${(1 / Math.abs(k)).toFixed(0)} ${k > 0 ? 'R' : 'L'}`;
    const note = [marksAt.get(i), !t.closed && i === t.startIndex ? 'START' : '', !t.closed && i === t.finishIndex ? 'FINISH' : '', !t.closed && i === t.raceEnd ? 'road end' : '', t.bridge[i] ? 'bridge' : ''].filter(Boolean).join(', ');
    console.log(`| ${(i * t.ds).toFixed(0)} | ${t.x[i].toFixed(0)} | ${t.z[i].toFixed(0)} | ${t.y[i].toFixed(1)} | ${(2 * t.halfW[i]).toFixed(1)} | ${(t.grade[i] * 100).toFixed(1)} % | ${r} | ${barrierAt(i * t.ds)} | ${note} |`);
  }
  // glides: gates, then ramps (ramps stood in as gates)
  const glides: any[] = [];
  tr.gates.forEach((g: any, k: number) => {
    const isRamp = k >= nGates;
    const name = isRamp ? (def.ramps![k - nGates].name) : `wing gate ${k + 1}`;
    const sLip = g.launch * tr.ds, sLand = g.land * tr.ds;
    const road = (tr.closed ? ((g.land - g.launch + tr.n) % tr.n) : g.land - g.launch) * tr.ds;
    const lipErr = Math.abs(deg(wrap(yawAt(tr, g.launch) - g.bearing)));
    const landErr = Math.abs(deg(wrap(yawAt(tr, g.land) - g.bearing)));
    const line = (u: number) => {
      const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
      return { x, z, y: g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * glideShape(u) };
    };
    let cMin = 1e9, cAt = 0, cMinEarly = 1e9;
    for (let u = 0.05; u <= 0.951; u += 0.005) {
      const p = line(u), c = p.y - ground(p.x, p.z);
      if (c < cMin) { cMin = c; cAt = u; }
      if (u <= 0.3) cMinEarly = Math.min(cMinEarly, c);
    }
    const c = (u: number) => { const p = line(u); return `${(p.y - ground(p.x, p.z)).toFixed(1)}`; };
    console.log(`  ${name}: lip ${sLip.toFixed(0)} m (${g.start.map(f1).join(', ')}), landing ${sLand.toFixed(0)} m (${g.target.map(f1).join(', ')}), span ${g.span.toFixed(0)} m, apex ${g.apex.toFixed(1)} m, dy ${(g.target[1] - g.start[1]).toFixed(1)} m, road ${road.toFixed(0)} m = ${(road / g.span).toFixed(2)} x span, heading error lip ${lipErr.toFixed(1)} deg / landing ${landErr.toFixed(1)} deg, bearing (yaw) ${deg(g.bearing).toFixed(1)} deg, kicker on the ${g.side > 0 ? 'right' : 'left'}; clearance over ground/water: min ${cMin.toFixed(1)} m at u ${cAt.toFixed(2)}, min in u 0.05-0.3 ${cMinEarly.toFixed(1)} m; at u .25/.5/.75: ${c(0.25)} / ${c(0.5)} / ${c(0.75)} m`);
    glides.push({ name, ramp: isRamp, sLip, sLand, lip: g.start.map(f1), land: g.target.map(f1), span: f1(g.span), apex: f1(g.apex), yaw: f1(deg(g.bearing)), line: [0.25, 0.5, 0.75].map((u) => { const p = line(u); return { u, x: f1(p.x), y: f1(p.y), z: f1(p.z) }; }) });
  });
  json.push({
    id: `baycity-${def.id}`, name: def.name, area: def.area, closed: def.closed, width: def.width, shoulder: def.shoulder ?? 2.6, barrier: def.barrier,
    checkpointSpacing: def.checkpointSpacing, minY: def.minY, maxGrade: def.maxGrade, heightWindow: def.heightWindow,
    barrierZones: def.barrierZones?.map((z) => ({ ...z, from: f1(z.from), to: f1(z.to) })), driftZones: def.driftZones?.map((z) => ({ ...z, from: f1(z.from), to: f1(z.to) })),
    wingGates: def.wingGates, rampSites: def.ramps, runoff: def.runoff, marks: Object.fromEntries(Object.entries(def.marks).map(([k, v]) => [k, f1(v)])),
    glides,
    points: def.points.map((p) => {
      const i = t.nearestGlobal(p.x, p.z);
      return { x: p.x, z: p.z, y: p.y, w: f1(2 * t.halfW[i]) };
    }),
  });
}
writeFileSync(OUT, JSON.stringify(json, null, 1));
console.log(`\nwrote ${OUT}`);
