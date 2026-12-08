// Rome: build the route with the city's height function, print its stats and run the checks,
// and draw a top-down map (out/map-<id>.png). Usage: npx tsx check.ts [routeId] [scale m/px]
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { Track } from './romeTrack';
import { naturalHeight, inRiver, TIBER } from './romeRegion';
import { ROME_ROUTES, ROME_RAMPS, ROME_RINGS } from './romeRoutes';
import { LANDMARKS, footprintDist, type Landmark } from './romeLandmarks';
import { stats, row, HEADER } from './stats';

const OUT = '/tmp/claude-0/s/739445758018/scratchpad/cities/rome/out';
const id = process.argv[2] ?? 'rome-anello';
const scale = Number(process.argv[3] ?? 1.5);
const t0 = Date.now();
const def = ROME_ROUTES[id]();
const track = new Track(def);
console.log(`${id}: ${track.n} samples, ${track.length.toFixed(0)} m, gates ${track.gates.length}, checkpoints ${track.checkpoints.join(',')}, built in ${Date.now() - t0} ms`);
console.log(HEADER);
const st = stats(id, track);
console.log(row(st));
for (const c of st.crossings) console.log(`  CROSSING at s ${c.s1.toFixed(0)} / ${c.s2.toFixed(0)}, height gap ${c.dy.toFixed(1)} m`);
console.log(`  nearest other stretch ${st.nearest.d.toFixed(1)} m at s ${st.nearest.s1.toFixed(0)}/${st.nearest.s2.toFixed(0)}; corridor gap ${st.corridorGap.d.toFixed(1)} m at s ${st.corridorGap.s1.toFixed(0)}/${st.corridorGap.s2.toFixed(0)}`);

// ---------- where things are along the road ----------
const n = track.raceEnd + 1;
const near = (x: number, z: number) => track.nearestGlobal(x, z);
const sOf = (x: number, z: number) => near(x, z) * track.ds;
for (const g of track.gates) {
  console.log(`  gate: kick ${(g.kickFrom * track.ds).toFixed(0)} lip ${(g.launch * track.ds).toFixed(0)} land ${(g.land * track.ds).toFixed(0)} side ${g.side} span ${g.span.toFixed(0)} apex ${g.apex.toFixed(1)} lip y ${g.start[1].toFixed(1)} target y ${g.target[1].toFixed(1)}`);
}

// ---------- tight corners (local minima of the centre-line radius under 60 m) ----------
{
  const rad = (i: number) => 1 / Math.max(1e-6, Math.abs(track.curv[i]));
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const r = rad(i);
    if (r >= 60) continue;
    let isMin = true;
    for (let k = -12; k <= 12; k++) if (k && rad(track.idx(i + k)) < r) { isMin = false; break; }
    if (isMin) out.push(`s ${(i * track.ds).toFixed(0)}: r ${r.toFixed(1)} (line ${(1 / Math.max(1e-6, Math.abs(track.lineCurv[i]))).toFixed(1)}) ${track.curv[i] > 0 ? 'right' : 'left'}, ${(track.speed[i] * 3.6).toFixed(0)} km/h`);
  }
  console.log('tight corners: ' + out.join('; '));
  // grades over 9 %
  const steep: string[] = [];
  let inS = -1;
  for (let i = 0; i < n; i++) {
    const st = Math.abs(track.grade[i]) > 0.09;
    if (st && inS < 0) inS = i;
    if (!st && inS >= 0) { let mx = 0; for (let k = inS; k < i; k++) mx = Math.max(mx, Math.abs(track.grade[k])); steep.push(`${(inS * track.ds).toFixed(0)}-${(i * track.ds).toFixed(0)} m (max ${(mx * 100).toFixed(1)}%)`); inS = -1; }
  }
  console.log('grades over 9%: ' + (steep.join(', ') || 'none'));
}

// ---------- landmark clearances ----------
const corridor = (i: number) => track.halfW[i] + track.shoulder;
console.log('\nlandmark clearances (m from the drivable corridor edge; overhead ones: clearance under them)');
for (const lm of LANDMARKS) {
  let best = Infinity, at = 0;
  for (let i = 0; i < n; i++) {
    const d = footprintDist(lm, track.x[i], track.z[i]) - corridor(i);
    if (d < best) { best = d; at = i; }
  }
  let extra = '';
  if (lm.overhead) {
    // the road samples under it
    let minGap = Infinity, under = 0;
    for (let i = 0; i < n; i++) if (footprintDist(lm, track.x[i], track.z[i]) < 0) { under++; minGap = Math.min(minGap, lm.overhead.underside - track.y[i]); }
    extra = under ? ` overhead: ${under} samples under it, min headroom ${minGap.toFixed(1)} m` : ' overhead: road not under it';
  }
  // and the glide line
  let glide = Infinity;
  for (const g of track.gates) for (let k = 0; k <= 100; k++) {
    const tt = k / 100;
    const x = g.start[0] + (g.target[0] - g.start[0]) * tt, z = g.start[2] + (g.target[2] - g.start[2]) * tt;
    glide = Math.min(glide, footprintDist(lm, x, z));
  }
  const flag = !lm.overhead && best < 4 ? '  <-- TOO CLOSE' : '';
  console.log(`  ${lm.name.padEnd(30)} ${best.toFixed(1).padStart(7)} m at s ${(at * track.ds).toFixed(0).padStart(5)}  glide line ${glide.toFixed(1).padStart(6)} m${extra}${flag}`);
}

// ---------- terrain under and beside the road ----------
let maxCover = -Infinity, coverAt = 0;
const tunnels: string[] = [];
let inT = -1;
for (let i = 0; i < n; i++) {
  const cover = naturalHeight(track.x[i], track.z[i]) - track.y[i];
  if (cover > maxCover) { maxCover = cover; coverAt = i; }
  const deep = cover > 9;
  if (deep && inT < 0) inT = i;
  if (!deep && inT >= 0) { tunnels.push(`${(inT * track.ds).toFixed(0)}-${(i * track.ds).toFixed(0)} m`); inT = -1; }
}
console.log(`\nground over the road: max ${maxCover.toFixed(1)} m at s ${(coverAt * track.ds).toFixed(0)}; stretches with >9 m of ground over the road (tunnel): ${tunnels.join(', ') || 'none'}`);
// water beside the road: distance from the corridor edge to the river
const quay: string[] = [];
for (let i = 0; i < n; i += 5) {
  let wd = Infinity, side = 0;
  for (const sd of [1, -1]) for (let l = 0; l < 40; l += 0.5) {
    const x = track.x[i] + track.rx[i] * l * sd, z = track.z[i] + track.rz[i] * l * sd;
    if (track.terrainHeight(x, z, i) < 0) { if (l < wd) { wd = l; side = sd; } break; }
  }
  if (wd < 30) quay.push(`s ${(i * track.ds).toFixed(0)}: water ${(wd - corridor(i)).toFixed(1)} m past the ${side > 0 ? 'right' : 'left'} edge (road y ${track.y[i].toFixed(1)})`);
}
console.log(`water beside the road (${quay.length} spots):\n  ` + quay.filter((_, k) => k % 3 === 0).join('\n  '));
// ground below the water level anywhere but the river (sampled within 900 m of the road)
let dry = 0, wet = 0;
for (let x = -1400; x <= 1600; x += 12) for (let z = -900; z <= 1700; z += 12) {
  const h = naturalHeight(x, z);
  if (h < 0 && !inRiver(x, z)) wet++; else dry++;
}
console.log(`ground under y = 0 outside the Tiber: ${wet} of ${wet + dry} samples`);
console.log(`road heights: min ${Math.min(...Array.from(track.y.slice(0, n))).toFixed(1)} max ${Math.max(...Array.from(track.y.slice(0, n))).toFixed(1)}`);

// ---------- key spots ----------
const spot = (name: string, x: number, z: number) => {
  const i = near(x, z);
  console.log(`  ${name.padEnd(28)} s ${(i * track.ds).toFixed(0).padStart(5)}  (${track.x[i].toFixed(0)}, ${track.z[i].toFixed(0)}) y ${track.y[i].toFixed(1)} grade ${(track.grade[i] * 100).toFixed(1)}% radius ${(1 / Math.max(1e-6, Math.abs(track.curv[i]))).toFixed(0)} heading ${((Math.atan2(track.tx[i], -track.tz[i]) * 180 / Math.PI + 360) % 360).toFixed(0)} deg`);
};
console.log('\nspots along the road');
for (const lm of LANDMARKS) if (lm.spot) spot(lm.name, lm.x, lm.z);

// ---------- map ----------
let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
for (let i = 0; i < track.n; i++) {
  minx = Math.min(minx, track.x[i]); maxx = Math.max(maxx, track.x[i]);
  minz = Math.min(minz, track.z[i]); maxz = Math.max(maxz, track.z[i]);
}
const pad = Number(process.argv[4] ?? 160);
minx -= pad; minz -= pad; maxx += pad; maxz += pad;
const W = Math.ceil((maxx - minx) / scale), H = Math.ceil((maxz - minz) / scale);
const img = new Uint8Array(W * H * 3);
for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
  const x = minx + px * scale, z = minz + py * scale;
  const h = track.terrainHeight(x, z);
  let r, g, b;
  if (h < 0) { r = 30; g = 90; b = 140; }
  else {
    const tt = Math.min(1, h / 45);
    r = 120 + 110 * tt; g = 130 + 90 * tt; b = 90 + 60 * tt;
    if (Math.floor(h / 5) !== Math.floor(track.terrainHeight(x + scale, z) / 5) || Math.floor(h / 5) !== Math.floor(track.terrainHeight(x, z + scale) / 5)) { r *= 0.75; g *= 0.75; b *= 0.75; }
  }
  const o = (py * W + px) * 3; img[o] = r; img[o + 1] = g; img[o + 2] = b;
}
const plot = (x: number, z: number, c: number[], rad = 0) => {
  const px = Math.round((x - minx) / scale), py = Math.round((z - minz) / scale);
  for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
    const X = px + dx, Y = py + dy;
    if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    const o = (Y * W + X) * 3; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2];
  }
};
// landmarks
const lmColour = (lm: Landmark) => (lm.overhead ? [150, 60, 200] : lm.h > 25 ? [230, 40, 40] : [250, 140, 40]);
for (const lm of LANDMARKS) {
  const R = Math.max(lm.rx ?? lm.r ?? 5, lm.rz ?? lm.r ?? 5) + 4;
  for (let x = lm.x - R; x <= lm.x + R; x += scale * 0.7) for (let z = lm.z - R; z <= lm.z + R; z += scale * 0.7) {
    const d = footprintDist(lm, x, z);
    if (d <= 0 && d > -scale * 1.2) plot(x, z, lmColour(lm));
    else if (d <= 0 && lm.h > 25 && ((Math.round(x / scale) + Math.round(z / scale)) % 4 === 0)) plot(x, z, lmColour(lm));
  }
}
for (let i = 0; i < track.n; i++) {
  for (let l = -track.halfW[i]; l <= track.halfW[i]; l += scale * 0.8) {
    const p = track.pointAt(i, l);
    const cover = naturalHeight(p.x, p.z) - track.y[i];
    plot(p.x, p.z, cover > 9 ? [110, 110, 120] : track.bridge[i] ? [200, 120, 220] : [40, 40, 44]);
  }
  const p = track.pointAt(i, track.lineOff[i]);
  plot(p.x, p.z, [255, 200, 0]);
}
for (const w of track.walls) for (let tt = 0; tt <= 1; tt += 0.34) plot(w.x1 + (w.x2 - w.x1) * tt, w.z1 + (w.z2 - w.z1) * tt, w.gate !== undefined ? [255, 60, 200] : [255, 255, 255]);
for (const c of track.checkpoints) for (let l = -10; l <= 10; l += 1) { const p = track.pointAt(c, l); plot(p.x, p.z, [0, 220, 255]); }
for (const g of track.gates) {
  for (let s = 0; s <= track.forward(g.kickFrom, g.launch); s++) for (let l = g.latIn; l <= g.latOut; l += 1) { const p = track.pointAt(g.kickFrom + s, l * g.side); plot(p.x, p.z, [0, 255, 120]); }
  for (let tt = 0; tt <= 1; tt += 0.004) plot(g.start[0] + (g.target[0] - g.start[0]) * tt, g.start[2] + (g.target[2] - g.start[2]) * tt, [255, 120, 0], 1);
  plot(g.target[0], g.target[2], [255, 40, 40], 3);
}
// ramps (cyan: the kicker's 22 m and the lip-to-landing line) and rings (magenta)
for (const r of ROME_RAMPS[id] ?? []) {
  const iL = track.nearestGlobal(r.at[0], r.at[1]), iT = track.nearestGlobal(r.land[0], r.land[1]);
  for (let k = 0; k <= 11; k++) for (let l = -7; l <= 7; l += 1) { const p = track.pointAt(track.idx(iL - k), l); plot(p.x, p.z, [0, 255, 255]); }
  for (let tt = 0; tt <= 1; tt += 0.004) plot(track.x[iL] + (track.x[iT] - track.x[iL]) * tt, track.z[iL] + (track.z[iT] - track.z[iL]) * tt, [0, 200, 255], 1);
}
for (const rg of ROME_RINGS[id] ?? []) plot(rg.at[0], rg.at[2], [255, 0, 255], 5);
for (const p of def.points) plot(p.x, p.z, [0, 120, 255], 1);
// every 100 m along the road a tick
for (let s = 0; s < track.length; s += 100) { const p = track.pointAt(Math.round(s / track.ds), 0); plot(p.x, p.z, [255, 255, 255], 2); }
const sp = track.pointAt(track.startIndex); plot(sp.x, sp.z, [0, 255, 0], 4);
void TIBER;

function png(w: number, h: number, rgb: Uint8Array) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; Buffer.from(rgb.buffer, y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1); }
  const crcTable = new Int32Array(256).map((_, nn) => { let c = nn; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = (buf: Buffer) => { let c = -1; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (type: string, data: Buffer) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
writeFileSync(`${OUT}/map-${id}.png`, png(W, H, img));
console.log(`\nmap ${OUT}/map-${id}.png ${W}x${H} px, ${scale} m/px, x ${minx.toFixed(0)}..${maxx.toFixed(0)}, z ${minz.toFixed(0)}..${maxz.toFixed(0)}`);
