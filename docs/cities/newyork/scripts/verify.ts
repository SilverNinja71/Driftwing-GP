// Verify the New York layout with the game's own route builder (a copy of track.ts with the
// New York land plugged in). Run:
//   cd /tmp/claude-0/s/739445758018/scratchpad/cities/newyork && TMPDIR=$PWD/.tmp \
//     /home/user/driftwing-gp/node_modules/.bin/tsx scripts/verify.ts
import { writeFileSync } from 'node:fs';
import { Track, glideShape, GLIDE } from './nyTrack';
import { buildRainlight, buildLumen, type Built, type RampDef, type RingDef, type SideBarrierZone, type StructureZone } from './nycRoutes';
import { nyNaturalHeight, GRANITE, EL, nyZoneAt } from './nycLand';
import { trackStats } from './stats';
import { PLACES } from './nycPlaces';
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { Track as SolTrack } from '/home/user/driftwing-gp/src/world/track';

const OUT = '/tmp/claude-0/s/739445758018/scratchpad/cities/newyork/out';
const f1 = (v: number) => v.toFixed(1);
const f0 = (v: number) => v.toFixed(0);

/** metres along the road of every tagged control point (searched near its control-polyline distance) */
function tagMetres(t: Track, b: Built) {
  const pts = b.path.pts;
  const out: Record<string, { s: number; i: number; x: number; y: number; z: number }> = {};
  let sp = 0;
  for (let k = 0; k < pts.length; k++) {
    if (k > 0) sp += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z);
    const tag = pts[k].tag;
    if (!tag) continue;
    const est = Math.round(sp / t.ds);
    let best = -1, bd = Infinity;
    for (let i = Math.max(0, est - 120); i <= Math.min(t.n - 1, est + 120); i++) {
      const d = (t.x[i] - pts[k].x) ** 2 + (t.z[i] - pts[k].z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    out[tag] = { s: Math.round(best * t.ds), i: best, x: +f1(t.x[best]), y: +f1(t.y[best]), z: +f1(t.z[best]) };
  }
  return out;
}

function bridgeRuns(t: Track) {
  const runs: [number, number][] = [];
  let st = -1;
  for (let i = 0; i <= t.raceEnd; i++) {
    if (t.bridge[i] && st < 0) st = i;
    if ((!t.bridge[i] || i === t.raceEnd) && st >= 0) { runs.push([Math.round(st * t.ds), Math.round(i * t.ds)]); st = -1; }
  }
  return runs;
}

/** the glide line of gate g: lip -> target with the apex shape, sampled */
function glideLine(g: Track['gates'][number], apex = g.apex, steps = 120) {
  const [x0, y0, z0] = g.start, [x1, y1, z1] = g.target;
  const pts: { t: number; x: number; y: number; z: number }[] = [];
  for (let k = 0; k <= steps; k++) {
    const u = k / steps;
    pts.push({ t: u, x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u, y: y0 + (y1 - y0) * u + apex * glideShape(u) });
  }
  return pts;
}

/** where a glide line crosses x = X (linear search) */
function atX(line: ReturnType<typeof glideLine>, X: number) {
  for (let k = 1; k < line.length; k++) {
    const a = line[k - 1], b = line[k];
    if ((a.x - X) * (b.x - X) <= 0) { const f = (X - a.x) / (b.x - a.x || 1); return { t: a.t + (b.t - a.t) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f }; }
  }
  return null;
}
function atZ(line: ReturnType<typeof glideLine>, Z: number) {
  for (let k = 1; k < line.length; k++) {
    const a = line[k - 1], b = line[k];
    if ((a.z - Z) * (b.z - Z) <= 0) { const f = (Z - a.z) / (b.z - a.z || 1); return { t: a.t + (b.t - a.t) * f, y: a.y + (b.y - a.y) * f, x: a.x + (b.x - a.x) * f }; }
  }
  return null;
}

/** shortest horizontal distance from a box (centre, half sizes, rotation 0) to the road corridor
 *  edge (halfW + shoulder), counting only samples whose height lies within [yLo, yHi] */
function boxClear(t: Track, cx: number, cz: number, hx: number, hz: number, yLo: number, yHi: number) {
  let best = Infinity, at = -1;
  for (let i = 0; i < t.n; i++) {
    if (t.y[i] < yLo || t.y[i] > yHi) continue;
    const dx = Math.max(Math.abs(t.x[i] - cx) - hx, 0), dz = Math.max(Math.abs(t.z[i] - cz) - hz, 0);
    const d = Math.hypot(dx, dz) - (t.halfW[i] + t.shoulder);
    if (d < best) { best = d; at = i; }
  }
  return { clear: +f1(best), at: Math.round(at * t.ds) };
}

/** distance to the next corner tighter than rMin after sample i (m) */
function straightAhead(t: Track, i: number, rMin = 150) {
  for (let k = i + 1; k <= t.raceEnd; k++) if (Math.abs(t.curv[k]) > 1 / rMin) return Math.round((k - i) * t.ds);
  return Math.round((t.raceEnd - i) * t.ds);
}

const report: string[] = [];
const log = (s = '') => { report.push(s); console.log(s); };

// ---------------------------------------------------------------------------------------------
const built = { 'ny-rainlight': buildRainlight(), 'ny-lumen': buildLumen() };
const tracks: Record<string, Track> = {};
const tags: Record<string, ReturnType<typeof tagMetres>> = {};
for (const [id, b] of Object.entries(built)) { tracks[id] = new Track(b.def); tags[id] = tagMetres(tracks[id], b); }
const tR = tracks['ny-rainlight'], tL = tracks['ny-lumen'];
const TR = tags['ny-rainlight'], TL = tags['ny-lumen'];
const m = (T: typeof TR, k: string) => { if (!T[k]) throw new Error('no tag ' + k); return T[k].s; };

// ---------- zones (metres along the road) ----------
const zones = {
  'ny-rainlight': {
    barrierZones: [
      // today's barrierZones apply to both sides
      { from: m(TR, 'Ferry Slip landing') + 30, to: m(TR, 'end of the Quay') + 10, kind: 'guardrail' as const }, // per-side below: river side none
      { from: m(TR, 'canal bascule: leaf hinge') - 6, to: m(TR, 'BASCULE: lip (east bank)') + 6, kind: 'guardrail' as const },
      { from: m(TR, 'the Anchorage Curve') + 30, to: m(TR, 'E anchorage'), kind: 'stone' as const },
      { from: m(TR, 'E anchorage'), to: m(TR, 'W anchorage'), kind: 'guardrail' as const },
      { from: m(TR, 'W anchorage'), to: m(TR, 'Cannon Street: under the El (street level)') - 20, kind: 'stone' as const },
    ],
    sideBarriers: [
      { from: m(TR, 'Ferry Slip landing') + 30, to: m(TR, 'end of the Quay') + 10, kind: 'none' as const, side: 1 as const, note: 'river side of the Quay: no rail, no wall, a 7.5 m granite apron then the drop' },
      { from: m(TR, 'Ferry Slip landing') + 30, to: m(TR, 'end of the Quay') + 10, kind: 'concrete' as const, side: -1 as const, note: 'land side: Jersey barriers in front of the warehouses' },
    ] as SideBarrierZone[],
    driftZones: [
      { from: m(TR, 'end of the Quay') - 30, to: m(TR, 'end of the Jog') + 40, name: 'Belgian Block Bends' },
      { from: m(TR, 'the Anchorage Curve') - 20, to: m(TR, 'Granite approach (stone arches), heading west') + 30, name: 'Anchorage Curve' },
    ],
    structures: [
      { from: m(TR, 'canal bascule: leaf hinge'), to: m(TR, 'BASCULE: lip (east bank)'), kind: 'bascule' as const, note: 'single-leaf bascule over the canal, 40 m leaf hinged on the west bank' },
      { from: m(TR, 'the Anchorage Curve'), to: m(TR, 'E anchorage') - 22, kind: 'stone-arches' as const, note: 'Brooklyn approach on granite arches, 24 m bays' },
      { from: m(TR, 'E anchorage') - 22, to: m(TR, 'W anchorage') + 22, kind: 'suspended' as const, note: 'the Granite Bridge: anchorage to anchorage, no pillars (the towers carry it)' },
      { from: m(TR, 'W anchorage') + 22, to: m(TR, 'LUMEN LEAP: lip'), kind: 'stone-arches' as const, note: 'Manhattan approach on granite arches' },
      { from: m(TR, 'exit ramp: north off the viaduct'), to: m(TR, 'Cannon Street: under the El (street level)') - 30, kind: 'stone-arches' as const, note: 'the exit ramp down to Iron Avenue' },
    ] as StructureZone[],
  },
  'ny-lumen': {
    barrierZones: [
      { from: m(TL, 'River Drive, north (river on the right, no rail)') - 10, to: m(TL, 'the Flyover leaves the quay') + 20, kind: 'guardrail' as const },
      { from: m(TL, 'the Flyover leaves the quay') + 20, to: m(TL, 'on the Granite approach, heading west'), kind: 'concrete' as const },
      { from: m(TL, 'on the Granite approach, heading west'), to: m(TL, 'Cannon Street: under the El (street level)') - 20, kind: 'stone' as const },
    ],
    sideBarriers: [
      { from: m(TL, 'River Drive, north (river on the right, no rail)') - 10, to: m(TL, 'the Flyover leaves the quay') + 20, kind: 'none' as const, side: 1 as const, note: 'river side of River Drive: no rail, 5 m of quay then the drop' },
    ] as SideBarrierZone[],
    driftZones: [
      { from: m(TL, 'end of Lantern Avenue') - 30, to: m(TL, 'Iron Avenue, south (under the El)') + 30, name: 'Iron Corners' },
      { from: m(TL, 'the Flyover S') - 60, to: m(TL, 'on the Granite approach, heading west') + 10, name: 'The Flyover' },
    ],
    structures: [
      { from: m(TL, 'the Flyover S') - 40, to: m(TL, 'on the Granite approach, heading west') - 30, kind: 'steel-viaduct' as const, note: 'the Flyover: riveted steel trestle off the quay, blue-grey, lamp standards every 30 m' },
      { from: m(TL, 'on the Granite approach, heading west') - 30, to: m(TL, 'LUMEN LEAP: lip'), kind: 'stone-arches' as const, note: 'joins the Manhattan approach' },
      { from: m(TL, 'exit ramp: north off the viaduct'), to: m(TL, 'Cannon Street: under the El (street level)') - 30, kind: 'stone-arches' as const, note: 'the exit ramp down to Iron Avenue' },
    ] as StructureZone[],
  },
};
for (const [id, b] of Object.entries(built)) {
  const z = zones[id as keyof typeof zones];
  b.def.barrierZones = z.barrierZones;
  b.def.driftZones = z.driftZones;
  tracks[id] = new Track(b.def); // rebuild with the zones (geometry is unchanged)
}

// ---------- stats ----------
log('## Route stats (the game\'s own Track builder; NY uses a copy with the NY land plugged in)');
for (const id of Object.keys(built)) log(JSON.stringify(trackStats(tracks[id] as never, id)));
log('');
log('## Current routes, same script');
for (const id of Object.keys(ROUTES)) log(JSON.stringify(trackStats(new SolTrack(ROUTES[id]()), id)));
log('');

// ---------- tags ----------
for (const [id, T] of Object.entries(tags)) {
  log(`## ${id}: tagged points (metres along the road)`);
  const t = tracks[id];
  for (const [k, v] of Object.entries(T)) {
    const r = 1 / Math.max(1e-6, Math.abs(t.curv[v.i]));
    log(`${String(v.s).padStart(5)} m  (${f0(v.x)}, ${f0(v.z)}) y ${f1(t.y[v.i])} nat ${f1(nyNaturalHeight(v.x, v.z))} r ${r > 999 ? 'str' : f0(r)} grade ${f1(t.grade[v.i] * 100)}%  ${k}`);
  }
  log('');
}

// ---------- bridges, profile ----------
for (const [id, t] of Object.entries(tracks)) {
  log(`## ${id}: bridge-flag runs today (y - ground > bridgeAbove 6): ${bridgeRuns(t).map(([a, b]) => `${a}-${b} m`).join(', ')}`);
  const prof: string[] = [];
  for (let s = 0; s <= t.raceEnd * t.ds; s += 100) {
    const i = Math.round(s / t.ds);
    prof.push(`${String(s).padStart(5)}: (${f0(t.x[i])},${f0(t.z[i])}) y${f1(t.y[i])} nat${f1(nyNaturalHeight(t.x[i], t.z[i]))} g${f1(t.grade[i] * 100)}% r${f0(1 / Math.max(1e-6, Math.abs(t.curv[i])))} v${f0(t.speed[i] * 3.6)} ${nyZoneAt(t.x[i], t.z[i])}`);
  }
  log(prof.join('\n'));
  log('');
}

// ---------- gates ----------
const APEX_MIN_LUMEN = 9;
const gateOut: Record<string, unknown[]> = {};
for (const [id, t] of Object.entries(tracks)) {
  gateOut[id] = [];
  t.gates.forEach((g, gi) => {
    const line = glideLine(g);
    let minClr = Infinity, minAt = 0;
    for (const p of line) { if (p.t < 0.05 || p.t > 0.95) continue; const c = p.y - Math.max(0, t.terrainHeight(p.x, p.z)); if (c < minClr) { minClr = c; minAt = p.t; } }
    const maxY = Math.max(...line.map((p) => p.y));
    log(`## ${id} gate ${gi}: lip (${f1(g.start[0])}, ${f1(g.start[1])}, ${f1(g.start[2])}) -> target (${f1(g.target[0])}, ${f1(g.target[1])}, ${f1(g.target[2])}), span ${f0(g.span)} m, apex ${f1(g.apex)} m, top of flight y ${f1(maxY)}, bearing ${f1(g.bearing * 180 / Math.PI)} deg, side ${g.side}, inSide ${g.inSide}, launch ${f0(g.launch * t.ds)} m, land ${f0(g.land * t.ds)} m, road between ${f0(t.forward(g.launch, g.land) * t.ds)} m, min ground clearance ${f1(minClr)} m at t ${minAt.toFixed(2)}, minSpeed ${g.minSpeed}`);
    const entry: Record<string, unknown> = { gi, start: g.start, target: g.target, span: g.span, apex: g.apex, bearing: g.bearing, side: g.side, launch: g.launch * t.ds, land: g.land * t.ds };
    // the Lumen Leap: the El under it
    const el = atX(line, EL.x);
    if (el && g.start[0] < -400) {
      log(`   over the El (x ${EL.x}) at t ${el.t.toFixed(2)}: flight y ${f1(el.y)} (train roof ${EL.trainRoof}, clearance ${f1(el.y - EL.trainRoof)} m) with the game's own apex ${f1(g.apex)}`);
      const line2 = glideLine(g, Math.max(g.apex, APEX_MIN_LUMEN));
      const el2 = atX(line2, EL.x)!;
      log(`   with apexMin ${APEX_MIN_LUMEN}: flight y ${f1(el2.y)} over the El (clearance ${f1(el2.y - EL.trainRoof)} m), top of flight ${f1(Math.max(...line2.map((p) => p.y)))}`);
      entry.el = { t: el2.t, y: el2.y, z: el2.z, apexMin: APEX_MIN_LUMEN };
      // the Lumen Gate towers (screen towers) either side of the glide at x -690
      const gt = atX(line2, -690)!;
      log(`   at the Lumen Gate towers (x -690): flight y ${f1(gt.y)}, z ${f1(gt.z)}`);
    }
    const slip = atZ(line, -215);
    if (slip && g.start[2] < -200) {
      log(`   over the Ferry Slip (z -215) at t ${slip.t.toFixed(2)}: flight y ${f1(slip.y)}, x ${f1(slip.x)} (the ferry's stern is at x 270, ${f1(270 - slip.x)} m east of the line)`);
      entry.slip = slip;
    }
    gateOut[id].push(entry);
  });
  log('');
}

// ---------- ramps ----------
function rampAt(t: Track, T: typeof TR, tag: string, def: Omit<RampDef, 'at' | 'lip' | 'heading' | 'landFrom' | 'landTo'>, landFromM: number, landToM: number): RampDef {
  const s = m(T, tag), i = Math.round(s / t.ds);
  const p = t.pointAt(i, def.lat);
  const room = straightAhead(t, i);
  log(`ramp ${def.id}: lip at ${s} m (${f1(p.x)}, ${f1(p.y + def.height)}, ${f1(p.z)}) heading ${f1(p.heading * 180 / Math.PI)} deg, ${room} m of straight road after the lip (to the next corner under r 150)`);
  return { ...def, at: s, lip: [+f1(p.x), +f1(p.y + def.height), +f1(p.z)], heading: +p.heading.toFixed(3), landFrom: s + landFromM, landTo: s + Math.min(landToM, room - 30) };
}
log('## ramps');
const ramps = {
  'ny-rainlight': [rampAt(tR, TR, 'BASCULE: lip (east bank)', { id: 'canal-bascule', name: 'Gowan Canal Bascule', kind: 'bascule', length: 40, height: 2.6, width: 17, lat: 0, over: 'the east bank of the canal and the cobbles of Dock Street; a red tug waits in the canal under the raised leaf' }, 45, 170)],
  'ny-lumen': [
    rampAt(tL, TL, 'TOW RAMP: lip', { id: 'tow-flatbed', name: 'Tow-Truck Flatbed', kind: 'tow-flatbed', length: 8.5, height: 1.4, width: 3.0, lat: 3.6, over: 'a queue of yellow cabs at the Cedar Lane crossing' }, 40, 160),
    rampAt(tL, TL, 'PLATE RAMP: lip', { id: 'steam-plates', name: 'Steam-Main Plates', kind: 'plate-ramp', length: 10, height: 1.6, width: 4.5, lat: -3.4, over: 'an open steam-main trench with a striped steam stack (the Steam Ring)' }, 40, 170),
  ],
};
log('');

// ---------- rings ----------
log('## rings');
const rings: Record<string, RingDef[]> = { 'ny-rainlight': [], 'ny-lumen': [] };
{
  const g0 = tR.gates[0];
  const s0 = atZ(glideLine(g0), -215)!;
  rings['ny-rainlight'].push({ id: 'slip-ring', name: 'Slip Ring', centre: [+f1(s0.x), +f1(s0.y), -215], heading: +g0.bearing.toFixed(3), radius: 6, on: 'Ferry Slip gate (sprint), over the ferry' });
  for (const [id, t] of [['ny-rainlight', tR], ['ny-lumen', tL]] as const) {
    const g = t.gates[t.gates.length - 1];
    const e = atX(glideLine(g, Math.max(g.apex, APEX_MIN_LUMEN)), EL.x)!;
    rings[id].push({ id: 'lumen-ring', name: 'Lumen Ring', centre: [EL.x, +f1(e.y), +f1(e.z)], heading: +g.bearing.toFixed(3), radius: 6, on: 'Lumen Leap gate, over the El' });
  }
  const pr = ramps['ny-lumen'][1];
  // 25 m past the lip, centre 4 m over the road, radius 2.5: its bottom is 1.5 m up, so a car on the
  // road passes under it; a ballistic hop off the 1.6 m plates is 2.7 m up there (wing lift adds to it)
  const ip = Math.round((pr.at + 25) / tL.ds);
  const q = tL.pointAt(ip, pr.lat);
  rings['ny-lumen'].push({ id: 'steam-ring', name: 'Steam Ring', centre: [+f1(q.x), +f1(q.y + 4.0), +f1(q.z)], heading: +q.heading.toFixed(3), radius: 2.5, on: 'Steam-Main Plates ramp (circuit), 25 m past the lip, in the steam column' });
  for (const [id, rs] of Object.entries(rings)) for (const r of rs) log(`${id}: ${r.name} centre (${r.centre.join(', ')}) heading ${f1(r.heading * 180 / Math.PI)} deg r ${r.radius}`);
}
log('');

// ---------- clearances: structures vs the road corridors ----------
log('## clearances (horizontal, from the corridor edge = halfW + shoulder; >= 4 m needed; only road samples within the y band count)');
const G = GRANITE;
const boxes: { name: string; cx: number; cz: number; hx: number; hz: number; yLo: number; yHi: number }[] = [
  { name: 'W anchorage block', cx: G.anchorX[0], cz: 0, hx: G.anchorage.alongX / 2, hz: G.anchorage.acrossZ / 2, yLo: -50, yHi: 23.5 },
  { name: 'E anchorage block', cx: G.anchorX[1], cz: 0, hx: G.anchorage.alongX / 2, hz: G.anchorage.acrossZ / 2, yLo: -50, yHi: 23.0 },
  { name: 'E tower foot (in the river)', cx: G.towerX[1], cz: 0, hx: G.towerFoot.alongX / 2, hz: G.towerFoot.acrossZ / 2, yLo: -50, yHi: 20 },
  { name: 'W tower foot (in the river)', cx: G.towerX[0], cz: 0, hx: G.towerFoot.alongX / 2, hz: G.towerFoot.acrossZ / 2, yLo: -50, yHi: 20 },
  { name: 'E tower legs either side of the arch (deck level)', cx: G.towerX[1], cz: 16.5, hx: 9, hz: 3.5, yLo: 20, yHi: 40 },
  { name: 'W tower legs either side of the arch (deck level)', cx: G.towerX[0], cz: -16.5, hx: 9, hz: 3.5, yLo: 20, yHi: 40 },
  { name: 'Lumen Gate tower N (x -690, z -38)', cx: -690, cz: -38, hx: 14, hz: 14, yLo: -50, yHi: 400 },
  { name: 'Lumen Gate tower S (x -690, z 38)', cx: -690, cz: 38, hx: 14, hz: 14, yLo: -50, yHi: 400 },
  { name: 'El deck over Bridge Street (glide corridor, no road)', cx: EL.x, cz: 0, hx: EL.deckW / 2, hz: 15, yLo: -50, yHi: 9 },
  { name: 'Ferry terminal shed (slip head, x 342-354)', cx: 348, cz: -215, hx: 6, hz: 28, yLo: -50, yHi: 60 },
  { name: 'Ferry (in the slip, x 270-336)', cx: 303, cz: -215, hx: 33, hz: 8, yLo: -50, yHi: 60 },
];
for (const b of boxes) log(`${b.name}: sprint ${JSON.stringify(boxClear(tR, b.cx, b.cz, b.hx, b.hz, b.yLo, b.yHi))}, circuit ${JSON.stringify(boxClear(tL, b.cx, b.cz, b.hx, b.hz, b.yLo, b.yHi))}`);
// every place in the placement map: >= 4 m from both road corridors, and clear of both glide corridors
{
  const bad: string[] = [];
  for (const pl of PLACES) {
    if (pl.overRoad) continue;
    for (const [id, t] of [['sprint', tR], ['circuit', tL]] as const) {
      const c = boxClear(t, pl.x, pl.z, pl.w / 2, pl.d / 2, -50, pl.top + 4); // road decks more than 4 m above it pass over it
      if (c.clear < 4) bad.push(`${pl.id} vs ${id} road: ${c.clear} m at ${c.at} m`);
      for (const g of t.gates) {
        const line = glideLine(g, g.start[0] < -400 ? Math.max(g.apex, APEX_MIN_LUMEN) : g.apex);
        for (const p of line) {
          const dx = Math.max(Math.abs(p.x - pl.x) - pl.w / 2, 0), dz = Math.max(Math.abs(p.z - pl.z) - pl.d / 2, 0);
          const dh = Math.hypot(dx, dz) - 4.6;
          if (dh < 4 && pl.top > p.y - 3) { bad.push(`${pl.id} vs ${id} glide at t ${p.t.toFixed(2)}: ${dh.toFixed(1)} m, top ${pl.top} vs flight ${p.y.toFixed(1)}`); break; }
        }
      }
    }
  }
  log(`placement map: ${PLACES.length} places, ${bad.length} clearance problems${bad.length ? ': ' + bad.join('; ') : ''}`);
}
// the El's columns: every 15 m along both kerb rows; a column is dropped (a long girder span) where it would stand within 4 m of a road corridor below the girders
const dropped: string[] = [];
let kept = 0;
for (let z = EL.z0; z <= EL.z1; z += EL.colStep) for (const cx of EL.colX) {
  let bad = false;
  for (const t of [tR, tL]) {
    const c = boxClear(t, cx, z, 0.6, 0.6, -50, EL.underside - 1);
    if (c.clear < 4) bad = true;
  }
  if (bad) dropped.push(`${cx}/${z}`); else kept++;
}
log(`El columns: ${kept} kept, ${dropped.length} dropped for road crossings: ${dropped.join(' ')}`);
// the Quay under the Granite side span
{
  let worst = Infinity;
  for (let i = 0; i <= tR.raceEnd; i++) {
    if (Math.abs(tR.z[i]) < 16 && tR.y[i] < 10) {
      const deckY = 24.5 + (27 - 24.5) * (G.anchorX[1] - tR.x[i]) / (G.anchorX[1] - G.towerX[1]) - 2.2; // deck underside
      worst = Math.min(worst, deckY - tR.y[i]);
    }
  }
  log(`the Quay under the Granite E side span: headroom under the deck girders ${f1(worst)} m`);
}
log('');

// ---------- write the zones and geometry for the map and the doc ----------
const geo: Record<string, unknown> = {};
for (const [id, t] of Object.entries(tracks)) {
  const s: number[][] = [];
  for (let i = 0; i < t.n; i += 2) s.push([+f1(t.x[i]), +f1(t.z[i]), +f1(t.y[i]), +f1(t.halfW[i]), t.bridge[i], i <= t.raceEnd ? 1 : 0]);
  geo[id] = {
    samples: s, closed: t.closed, startIndex: t.startIndex * t.ds, finishIndex: t.finishIndex * t.ds, raceEnd: t.raceEnd * t.ds,
    checkpoints: t.checkpoints.map((c) => c * t.ds), gates: gateOut[id], ramps: ramps[id as keyof typeof ramps], rings: rings[id],
    zones: zones[id as keyof typeof zones], tags: tags[id], points: built[id as keyof typeof built].def.points,
  };
}
writeFileSync(`${OUT}/ny-geo.json`, JSON.stringify(geo));
writeFileSync(`${OUT}/verify-report.txt`, report.join('\n') + '\n');
log(`wrote ${OUT}/ny-geo.json and verify-report.txt`);
